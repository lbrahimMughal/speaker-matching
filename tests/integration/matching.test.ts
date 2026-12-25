import { beforeEach, describe, expect, it } from "vitest";
import { isDemoMode, services } from "@/services";
import { resetState } from "@/services/mock/store";
import { ServiceError } from "@/types/common";
import type { AudioRecording } from "@/types";

function uploadRecording(overrides: Partial<AudioRecording> = {}): AudioRecording {
  return {
    recordingId: "rec_upload_01",
    speakerId: null,
    speakerLabel: "Uploaded file",
    originalFilename: "my-recording.wav",
    format: "wav",
    formatLabel: "WAV (PCM)",
    sampleRate: 44100,
    channels: 2,
    durationSec: 8.4,
    fileSizeBytes: 1_452_000,
    source: "upload",
    designation: "query",
    createdAt: new Date().toISOString(),
    quality: {
      usableSpeechSec: 4.2,
      speechPercent: 50,
      clipping: { detected: false, peakDbfs: -4 },
      noise: { detected: false, snrDb: 20 },
      status: "unknown",
      rejectionReasons: [],
      basis: "not_measured",
    },
    playable: true,
    ...overrides,
  };
}

async function expectServiceError(run: () => Promise<unknown>, code: string) {
  await expect(run()).rejects.toMatchObject({ code, name: "ServiceError" });
}

beforeEach(() => {
  resetState();
});

describe("demo mode wiring", () => {
  it("runs the deterministic mock services", () => {
    expect(isDemoMode()).toBe(true);
  });
});

describe("verification scenarios", () => {
  it("SC-01 returns a match above the default threshold", async () => {
    const result = await services.matching.verifySpeakers({
      referenceRecordingId: "rec_alex_ref_01",
      queryRecordingId: "rec_alex_qry_01",
    });

    expect(result.similarity).toBeCloseTo(0.912, 3);
    expect(result.threshold).toBe(0.75);
    expect(result.decision).toBe("match");
    expect(result.qualityGatePassed).toBe(true);
    expect(result.status).toBe("succeeded");
    expect(result.scenarioId).toBe("SC-01");
    expect(result.explanation).toContain("not a probability");
  });

  it("SC-02 returns a non-match for different speakers", async () => {
    const result = await services.matching.verifySpeakers({
      referenceRecordingId: "rec_alex_ref_01",
      queryRecordingId: "rec_jordan_qry_01",
    });

    expect(result.similarity).toBeCloseTo(0.271, 3);
    expect(result.decision).toBe("non_match");
    expect(result.scenarioId).toBe("SC-02");
  });

  it("SC-04 lets the quality gate override a score above the threshold", async () => {
    const result = await services.matching.verifySpeakers({
      referenceRecordingId: "rec_alex_ref_01",
      queryRecordingId: "rec_alex_qry_short",
    });

    expect(result.similarity).toBeCloseTo(0.804, 3);
    expect(result.similarity!).toBeGreaterThanOrEqual(result.threshold);
    expect(result.qualityGatePassed).toBe(false);
    expect(result.decision).toBe("inconclusive");
    expect(result.explanation).toContain("inconclusive regardless of the score");
  });

  it("SC-05 fails the quality gate for a noisy, clipped query", async () => {
    const result = await services.matching.verifySpeakers({
      referenceRecordingId: "rec_alex_ref_01",
      queryRecordingId: "rec_alex_qry_noisy",
    });

    expect(result.similarity).toBeCloseTo(0.791, 3);
    expect(result.qualityGatePassed).toBe(false);
    expect(result.decision).toBe("inconclusive");
  });

  it("SC-06 rejects an unsupported container as a controlled failure", async () => {
    const result = await services.matching.verifySpeakers({
      referenceRecordingId: "rec_alex_ref_01",
      queryRecordingId: "rec_legacy_wma",
    });

    expect(result.status).toBe("failed");
    expect(result.decision).toBe("inconclusive");
    expect(result.similarity).toBeNull();
    expect(result.qualityGatePassed).toBe(false);
    expect(result.explanation).toContain("unsupported container format");
  });

  it("rejects arbitrary uploads with a controlled DEMO_ONLY error", async () => {
    await services.recordings.registerUpload(uploadRecording());
    await expectServiceError(
      () =>
        services.matching.verifySpeakers({
          referenceRecordingId: "rec_alex_ref_01",
          queryRecordingId: "rec_upload_01",
        }),
      "DEMO_ONLY",
    );
  });

  it("records every completed comparison in history", async () => {
    const before = await services.history.listHistory({});
    const result = await services.matching.verifySpeakers({
      referenceRecordingId: "rec_alex_ref_01",
      queryRecordingId: "rec_alex_qry_01",
    });
    const after = await services.history.listHistory({});

    expect(after).toHaveLength(before.length + 1);
    expect(after[0].resultId).toBe(result.comparisonId);
    expect(after[0].type).toBe("verification");
    expect(after[0].decision).toBe("match");
  });

  it("applies a raised verification threshold to new comparisons", async () => {
    await services.settings.updateSettings({ thresholds: { verificationMatch: 0.95 } });
    const result = await services.matching.verifySpeakers({
      referenceRecordingId: "rec_alex_ref_01",
      queryRecordingId: "rec_alex_qry_01",
    });

    expect(result.threshold).toBe(0.95);
    expect(result.similarity).toBeCloseTo(0.912, 3);
    expect(result.decision).toBe("non_match");
  });
});

describe("identification scenarios", () => {
  it("SC-03 ranks every enrolled speaker below the acceptance threshold", async () => {
    const result = await services.matching.identifySpeaker({
      queryRecordingId: "rec_casey_qry_01",
    });

    expect(result.decision).toBe("no_acceptable_match");
    expect(result.acceptedSpeakerId).toBeNull();
    expect(result.qualityGatePassed).toBe(true);
    expect(result.candidates.map((candidate) => candidate.speakerId)).toEqual([
      "spk_alex",
      "spk_taylor",
      "spk_jordan",
    ]);
    expect(result.candidates.map((candidate) => candidate.similarity)).toEqual([
      0.481, 0.467, 0.442,
    ]);
    expect(result.candidates.every((candidate) => !candidate.accepted)).toBe(true);
    expect(result.scenarioId).toBe("SC-03");
  });

  it("identifies an enrolled speaker when the score clears the threshold", async () => {
    const result = await services.matching.identifySpeaker({
      queryRecordingId: "rec_alex_qry_01",
    });

    expect(result.decision).toBe("identified");
    expect(result.acceptedSpeakerId).toBe("spk_alex");
    expect(result.candidates[0].similarity).toBeCloseTo(0.912, 3);
  });

  it("returns an inconclusive identification when the query fails the quality gate", async () => {
    const result = await services.matching.identifySpeaker({
      queryRecordingId: "rec_alex_qry_short",
    });

    expect(result.qualityGatePassed).toBe(false);
    expect(result.decision).toBe("inconclusive");
    expect(result.acceptedSpeakerId).toBeNull();
    expect(result.candidates.every((candidate) => !candidate.accepted)).toBe(true);
  });

  it("rejects uploads with a controlled DEMO_ONLY error", async () => {
    await services.recordings.registerUpload(uploadRecording({ recordingId: "rec_upload_02" }));
    await expectServiceError(
      () => services.matching.identifySpeaker({ queryRecordingId: "rec_upload_02" }),
      "DEMO_ONLY",
    );
  });
});

describe("results retrieval", () => {
  it("returns stored results by id and reports missing ones", async () => {
    const result = await services.matching.verifySpeakers({
      referenceRecordingId: "rec_alex_ref_01",
      queryRecordingId: "rec_alex_qry_01",
    });

    const loaded = await services.matching.getVerificationResult(result.comparisonId);
    expect(loaded.comparisonId).toBe(result.comparisonId);

    await expectServiceError(
      () => services.matching.getVerificationResult("cmp_does_not_exist"),
      "NOT_FOUND",
    );
  });

  it("throws a NOT_FOUND ServiceError rather than a generic Error", async () => {
    await expect(
      services.matching.verifySpeakers({
        referenceRecordingId: "rec_missing",
        queryRecordingId: "rec_alex_qry_01",
      }),
    ).rejects.toBeInstanceOf(ServiceError);
  });
});

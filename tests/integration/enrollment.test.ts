import { beforeEach, describe, expect, it } from "vitest";
import { services } from "@/services";
import { resetState } from "@/services/mock/store";

beforeEach(() => {
  resetState();
});

async function expectServiceError(run: () => Promise<unknown>, code: string) {
  await expect(run()).rejects.toMatchObject({ code, name: "ServiceError" });
}

describe("speaker enrollment", () => {
  it("creates a profile without consent and keeps it pending", async () => {
    const speaker = await services.enrollment.createSpeaker({
      displayName: "Casey Diaz",
      pseudonym: "Speaker D",
      notes: "Walkthrough speaker",
    });

    expect(speaker.enrollmentStatus).toBe("pending_consent");
    expect(speaker.consent.status).toBe("not_requested");
    expect(speaker.referenceRecordingIds).toEqual([]);
    expect(speaker.source).toBe("user");
  });

  it("marks a profile as enrolled when a consent reference is supplied", async () => {
    const speaker = await services.enrollment.createSpeaker({
      displayName: "Casey Diaz",
      consentReference: "DEMO-CONSENT-0004",
    });

    expect(speaker.enrollmentStatus).toBe("enrolled");
    expect(speaker.consent.status).toBe("granted");
    expect(speaker.consent.reference).toBe("DEMO-CONSENT-0004");
    expect(speaker.enrolledAt).not.toBeNull();
  });

  it("rejects display names that are too short", async () => {
    await expectServiceError(
      () => services.enrollment.createSpeaker({ displayName: " " }),
      "VALIDATION",
    );
  });

  it("blocks reference recordings until consent is granted", async () => {
    const speaker = await services.enrollment.createSpeaker({ displayName: "Riley Novak" });

    await expectServiceError(
      () =>
        services.enrollment.addReferenceRecording(speaker.speakerId, {
          originalFilename: "riley_reference_01.wav",
          format: "wav",
          formatLabel: "WAV (PCM)",
          sampleRate: 16000,
          channels: 1,
          durationSec: 20,
          fileSizeBytes: 640_000,
        }),
      "CONSENT_REQUIRED",
    );
  });

  it("allows reference recordings once consent is recorded, then blocks again after revocation", async () => {
    const speaker = await services.enrollment.createSpeaker({ displayName: "Riley Novak" });
    await services.enrollment.grantConsent(speaker.speakerId, "DEMO-CONSENT-0007");

    const updated = await services.enrollment.addReferenceRecording(speaker.speakerId, {
      originalFilename: "riley_reference_01.wav",
      format: "wav",
      formatLabel: "WAV (PCM)",
      sampleRate: 16000,
      channels: 1,
      durationSec: 20,
      fileSizeBytes: 640_000,
    });

    expect(updated.referenceRecordingIds).toHaveLength(1);
    const recordingId = updated.referenceRecordingIds[0];
    const recordings = await services.recordings.listRecordings({ speakerId: speaker.speakerId });
    expect(recordings.map((recording) => recording.recordingId)).toContain(recordingId);
    expect(recordings[0].quality.basis).toBe("not_measured");
    expect(recordings[0].designation).toBe("reference");

    await services.enrollment.revokeConsent(speaker.speakerId);
    await expectServiceError(
      () =>
        services.enrollment.addReferenceRecording(speaker.speakerId, {
          originalFilename: "riley_reference_02.wav",
          format: "wav",
          formatLabel: "WAV (PCM)",
          sampleRate: 16000,
          channels: 1,
          durationSec: 12,
          fileSizeBytes: 384_000,
        }),
      "CONSENT_REQUIRED",
    );
  });

  it("supports multiple enrollment sessions per speaker", async () => {
    const speaker = await services.enrollment.createSpeaker({ displayName: "Riley Novak" });
    const session = await services.enrollment.openSession(speaker.speakerId, "Second session");
    const stored = await services.enrollment.getSpeaker(speaker.speakerId);

    expect(session.label).toBe("Second session");
    expect(stored.sessions.map((item) => item.sessionId)).toContain(session.sessionId);
  });

  it("updates only non-biometric metadata", async () => {
    const speaker = await services.enrollment.createSpeaker({ displayName: "Riley Novak" });
    const updated = await services.enrollment.updateSpeaker(speaker.speakerId, {
      displayName: "Riley N.",
      pseudonym: "Speaker R",
      notes: "Renamed during walkthrough",
    });

    expect(updated.displayName).toBe("Riley N.");
    expect(updated.pseudonym).toBe("Speaker R");
    expect(updated.notes).toBe("Renamed during walkthrough");
    expect(updated.speakerId).toBe(speaker.speakerId);
  });
});

describe("deletion policy", () => {
  it("removes the profile, its recordings and dependent history", async () => {
    const historyBefore = await services.history.listHistory({});
    expect(historyBefore).toHaveLength(4);

    await services.enrollment.deleteSpeaker("spk_alex");

    const speakers = await services.enrollment.listSpeakers();
    expect(speakers.map((speaker) => speaker.speakerId)).toEqual(["spk_jordan", "spk_taylor"]);

    const recordings = await services.recordings.listRecordings();
    expect(recordings.some((recording) => recording.speakerId === "spk_alex")).toBe(false);

    const history = await services.history.listHistory({});
    expect(history).toHaveLength(1);
    expect(history[0].type).toBe("identification");
    expect(history[0].queryRecordingId).toBe("rec_casey_qry_01");
  });

  it("re-ranks identification results that referenced the removed speaker", async () => {
    const before = await services.matching.identifySpeaker({
      queryRecordingId: "rec_casey_qry_01",
    });
    expect(before.candidates.map((candidate) => candidate.speakerId)).toEqual([
      "spk_alex",
      "spk_taylor",
      "spk_jordan",
    ]);

    await services.enrollment.deleteSpeaker("spk_taylor");

    const after = await services.matching.getIdentificationResult(before.identificationId);
    expect(after.candidates.map((candidate) => candidate.speakerId)).toEqual([
      "spk_alex",
      "spk_jordan",
    ]);
    expect(after.candidates.map((candidate) => candidate.rank)).toEqual([1, 2]);
    expect(after.acceptedSpeakerId).toBeNull();
    expect(after.decision).toBe("no_acceptable_match");
  });

  it("writes an audit event for the deletion", async () => {
    await services.enrollment.deleteSpeaker("spk_taylor");
    const audit = await services.history.listAudit();
    expect(audit[0].action).toBe("speaker.deleted");
    expect(audit[0].entity).toBe("spk_taylor");
  });
});

import { describe, expect, it } from "vitest";
import {
  computeIdentificationScores,
  computeSimilarity,
  decideVerification,
  evaluateQualityGate,
  rankCandidates,
} from "@/services/mock/scoring";
import { FIXTURE_SPEAKERS } from "@/mocks";
import type { AudioQuality, QualityStatus } from "@/types";

function quality(status: QualityStatus, rejectionReasons: string[] = []): AudioQuality {
  return {
    usableSpeechSec: 12,
    speechPercent: 78,
    clipping: { detected: false, peakDbfs: -6 },
    noise: { detected: false, snrDb: 28 },
    status,
    rejectionReasons,
    basis: "fixture_metadata",
  };
}

const passedGate = evaluateQualityGate([quality("good"), quality("excellent")]);

describe("evaluateQualityGate", () => {
  it("passes when every input is usable", () => {
    expect(passedGate.passed).toBe(true);
    expect(passedGate.reasons).toEqual([]);
  });

  it("blocks insufficient speech, poor quality and unsupported formats", () => {
    expect(evaluateQualityGate([quality("insufficient_speech")]).passed).toBe(false);
    expect(evaluateQualityGate([quality("poor", ["Clipping detected"])]).passed).toBe(false);
    expect(evaluateQualityGate([quality("unsupported")]).passed).toBe(false);
  });

  it("reports rejection reasons so they can be surfaced to the user", () => {
    const gate = evaluateQualityGate([quality("poor", ["Clipping detected", "High noise floor"])]);
    expect(gate.reasons).toEqual(["Clipping detected", "High noise floor"]);
  });

  it("treats unmeasured quality as a blocking reason", () => {
    const gate = evaluateQualityGate([quality("unknown")]);
    expect(gate.passed).toBe(false);
    expect(gate.reasons.join(" ")).toContain("not assessed");
  });

  it("blocks when any single input fails", () => {
    const gate = evaluateQualityGate([quality("good"), quality("insufficient_speech")]);
    expect(gate.passed).toBe(false);
  });
});

describe("decideVerification", () => {
  it("returns match at or above the threshold", () => {
    expect(decideVerification(0.75, passedGate, 0.75)).toBe("match");
    expect(decideVerification(0.912, passedGate, 0.75)).toBe("match");
  });

  it("returns non-match below the threshold", () => {
    expect(decideVerification(0.749, passedGate, 0.75)).toBe("non_match");
    expect(decideVerification(0.271, passedGate, 0.75)).toBe("non_match");
  });

  it("lets the quality gate override a high score at any threshold", () => {
    const failingGate = evaluateQualityGate([quality("insufficient_speech")]);
    expect(decideVerification(0.999, failingGate, 0.05)).toBe("inconclusive");
  });
});

describe("computeSimilarity", () => {
  it("uses the fixed pair score for scenario pairs regardless of argument order", () => {
    expect(computeSimilarity("rec_alex_ref_01", "spk_alex", "rec_alex_qry_01", "spk_alex")).toBe(
      0.912,
    );
    expect(computeSimilarity("rec_alex_qry_01", "spk_alex", "rec_alex_ref_01", "spk_alex")).toBe(
      0.912,
    );
    expect(computeSimilarity("rec_alex_ref_01", "spk_alex", "rec_jordan_qry_01", "spk_jordan")).toBe(
      0.271,
    );
  });

  it("stays deterministic across repeated calls", () => {
    const first = computeSimilarity("rec_alex_ref_02", "spk_alex", "rec_alex_qry_02", "spk_alex");
    const second = computeSimilarity("rec_alex_ref_02", "spk_alex", "rec_alex_qry_02", "spk_alex");
    expect(first).toBe(second);
    expect(first).toBeGreaterThanOrEqual(0.78);
    expect(first).toBeLessThanOrEqual(0.93);
  });

  it("keeps unknown speakers inside the uncertain band", () => {
    const score = computeSimilarity("rec_alex_ref_03", "spk_alex", "rec_casey_qry_01", null);
    expect(score).toBeGreaterThanOrEqual(0.35);
    expect(score).toBeLessThanOrEqual(0.55);
  });
});

describe("identification ranking", () => {
  it("ranks the unseen-speaker scores in descending order and rejects them all", () => {
    const scores = computeIdentificationScores("rec_casey_qry_01", null, FIXTURE_SPEAKERS);
    expect(scores.map((score) => score.speakerId)).toEqual(["spk_alex", "spk_jordan", "spk_taylor"]);
    expect(scores.map((score) => score.similarity)).toEqual([0.481, 0.442, 0.467]);

    const candidates = rankCandidates(scores, 0.72, true);
    expect(candidates.map((candidate) => candidate.speakerId)).toEqual([
      "spk_alex",
      "spk_taylor",
      "spk_jordan",
    ]);
    expect(candidates.map((candidate) => candidate.similarity)).toEqual([0.481, 0.467, 0.442]);
    expect(candidates.map((candidate) => candidate.rank)).toEqual([1, 2, 3]);
    expect(candidates.every((candidate) => !candidate.accepted)).toBe(true);
  });

  it("accepts only the top candidate at or above the acceptance threshold", () => {
    const scores = computeIdentificationScores("rec_alex_qry_01", "spk_alex", FIXTURE_SPEAKERS);
    const candidates = rankCandidates(scores, 0.72, true);
    expect(candidates[0].speakerId).toBe("spk_alex");
    expect(candidates[0].similarity).toBeCloseTo(0.912, 3);
    expect(candidates[0].accepted).toBe(true);
    expect(candidates.slice(1).every((candidate) => !candidate.accepted)).toBe(true);
  });

  it("never accepts a candidate when the quality gate fails", () => {
    const scores = computeIdentificationScores("rec_alex_qry_01", "spk_alex", FIXTURE_SPEAKERS);
    const candidates = rankCandidates(scores, 0.5, false);
    expect(candidates.every((candidate) => !candidate.accepted)).toBe(true);
  });

  it("drops candidates for speakers that were removed from the collection", () => {
    const scores = computeIdentificationScores(
      "rec_casey_qry_01",
      null,
      FIXTURE_SPEAKERS.filter((speaker) => speaker.speakerId !== "spk_taylor"),
    );
    expect(scores.map((score) => score.speakerId)).toEqual(["spk_alex", "spk_jordan"]);
  });
});

import { fixedIdentificationScore, fixedPairScore } from "@/mocks";
import { round, seededInRange } from "@/lib/random";
import type {
  AudioQuality,
  IdentificationCandidate,
  SpeakerProfile,
  VerificationDecision,
} from "@/types";

export interface QualityGateResult {
  passed: boolean;
  reasons: string[];
}

const BLOCKING_STATUS: AudioQuality["status"][] = ["insufficient_speech", "poor", "unsupported"];

export function evaluateQualityGate(qualities: AudioQuality[]): QualityGateResult {
  const reasons: string[] = [];
  for (const quality of qualities) {
    if (BLOCKING_STATUS.includes(quality.status)) {
      reasons.push(...quality.rejectionReasons);
      if (quality.rejectionReasons.length === 0) {
        reasons.push(`Audio quality status is "${quality.status}".`);
      }
    }
    if (quality.status === "unknown") {
      reasons.push("Quality was not assessed for this recording in Demo Mode.");
    }
  }
  return { passed: reasons.length === 0, reasons };
}

export function decideVerification(
  similarity: number,
  gate: QualityGateResult,
  threshold: number,
): VerificationDecision {
  if (!gate.passed) return "inconclusive";
  return similarity >= threshold ? "match" : "non_match";
}

function sameSpeaker(a: string | null, b: string | null): boolean {
  return a !== null && b !== null && a === b;
}

export function computeSimilarity(
  referenceId: string,
  referenceSpeakerId: string | null,
  queryId: string,
  querySpeakerId: string | null,
): number {
  const fixed = fixedPairScore(referenceId, queryId);
  if (fixed !== undefined) return fixed;
  const seed = [referenceId, queryId].sort().join("~");
  if (referenceSpeakerId === null || querySpeakerId === null) {
    return seededInRange(seed, 0.35, 0.55);
  }
  if (sameSpeaker(referenceSpeakerId, querySpeakerId)) {
    return seededInRange(seed, 0.78, 0.93);
  }
  return seededInRange(seed, 0.16, 0.44);
}

export function computeIdentificationScores(
  queryRecordingId: string,
  querySpeakerId: string | null,
  speakers: SpeakerProfile[],
): { speakerId: string; displayName: string; similarity: number; referenceRecordingIds: string[]; topReferenceRecordingId: string | null }[] {
  return speakers.map((speaker) => {
    const fixed = fixedIdentificationScore(queryRecordingId, speaker.speakerId);
    let similarity: number;
    if (fixed !== undefined) {
      similarity = fixed;
    } else if (querySpeakerId !== null && querySpeakerId === speaker.speakerId) {
      similarity = seededInRange(`${queryRecordingId}~${speaker.speakerId}`, 0.8, 0.94);
    } else if (querySpeakerId === null) {
      similarity = seededInRange(`${queryRecordingId}~${speaker.speakerId}`, 0.35, 0.55);
    } else {
      similarity = seededInRange(`${queryRecordingId}~${speaker.speakerId}`, 0.2, 0.45);
    }
    return {
      speakerId: speaker.speakerId,
      displayName: speaker.displayName,
      similarity: round(similarity),
      referenceRecordingIds: speaker.referenceRecordingIds,
      topReferenceRecordingId: speaker.referenceRecordingIds[0] ?? null,
    };
  });
}

export function rankCandidates(
  scores: ReturnType<typeof computeIdentificationScores>,
  acceptedThreshold: number,
  gatePassed: boolean,
): IdentificationCandidate[] {
  return [...scores]
    .sort((a, b) => b.similarity - a.similarity)
    .map((score, index) => ({
      rank: index + 1,
      speakerId: score.speakerId,
      displayName: score.displayName,
      similarity: score.similarity,
      accepted: gatePassed && index === 0 && score.similarity >= acceptedThreshold,
      referenceRecordingIds: score.referenceRecordingIds,
      topReferenceRecordingId: score.topReferenceRecordingId,
    }));
}

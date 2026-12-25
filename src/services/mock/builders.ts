import { SCENARIO_BY_QUERY } from "@/mocks";
import type {
  IdentificationResult,
  VerificationResult,
} from "@/services/contracts";
import type {
  AppSettings,
  AudioQuality,
  AudioRecording,
  HistoryEntry,
  IdentificationCandidate,
  SpeakerProfile,
} from "@/types";
import {
  computeIdentificationScores,
  computeSimilarity,
  decideVerification,
  evaluateQualityGate,
  rankCandidates,
} from "./scoring";
import { newId } from "@/lib/random";

export function collectionVersion(speakerCount: number): string {
  return `collection-v1 (${speakerCount} enrolled speakers)`;
}

export function findScenarioId(referenceId: string | undefined, queryId: string): string | undefined {
  const scenario = SCENARIO_BY_QUERY[queryId];
  if (!scenario) return undefined;
  if (referenceId === undefined) {
    return scenario.kind === "identification" ? scenario.scenarioId : undefined;
  }
  if (scenario.referenceRecordingId === referenceId) return scenario.scenarioId;
  return undefined;
}

export function isSupported(recording: AudioRecording, settings: AppSettings): boolean {
  return settings.audio.accepted.includes(recording.format);
}

export function unsupportedExplanation(settings: AppSettings): string {
  return (
    "Processing was rejected during input validation because at least one input uses an unsupported container format. " +
    `Accepted formats: ${settings.audio.accepted.join(", ")}.`
  );
}

export function buildVerificationExplanation(args: {
  similarity: number;
  decision: VerificationResult["decision"];
  gate: ReturnType<typeof evaluateQualityGate>;
  threshold: number;
  reference: AudioRecording;
  query: AudioRecording;
}): string {
  const { similarity, decision, gate, threshold, reference, query } = args;
  const parts: string[] = [
    "Simulated cosine similarity between the two demonstration embedding references is " +
      `${similarity.toFixed(3)} against a demonstration match threshold of ${threshold.toFixed(3)}.`,
  ];
  if (!gate.passed) {
    parts.push(
      `The quality gate failed, so the outcome is inconclusive regardless of the score: ${gate.reasons.join(" ")}`,
    );
  } else if (decision === "match") {
    parts.push(
      "The score is at or above the threshold, so the outcome is a simulated match. " +
        "This is a demonstration score, not a probability that the two recordings belong to the same person.",
    );
  } else {
    parts.push(
      "The score is below the threshold, so the outcome is a simulated non-match. " +
        "This is a demonstration score, not a probability that the two recordings belong to the same person.",
    );
  }
  parts.push(
    `Reference ${reference.originalFilename} and query ${query.originalFilename} are fixture recordings; no biometric model was executed.`,
  );
  return parts.join(" ");
}

export function buildIdentificationExplanation(args: {
  decision: IdentificationResult["decision"];
  gate: ReturnType<typeof evaluateQualityGate>;
  candidates: IdentificationCandidate[];
  acceptanceThreshold: number;
  speakerCount: number;
  query: AudioRecording;
}): string {
  const { decision, gate, candidates, acceptanceThreshold, speakerCount, query } = args;
  const top = candidates[0];
  const parts: string[] = [
    `The query was scored against ${speakerCount} enrolled demonstration speaker(s) using simulated cosine similarity.`,
  ];
  if (!gate.passed) {
    parts.push(
      `The query failed the quality gate, so no identity can be accepted: ${gate.reasons.join(" ")}`,
    );
  } else if (decision === "identified" && top) {
    parts.push(
      `The top candidate ${top.displayName} scored ${top.similarity.toFixed(3)}, at or above the acceptance threshold of ${acceptanceThreshold.toFixed(3)}, so the simulated identification is accepted.`,
    );
  } else if (top) {
    parts.push(
      `The top candidate ${top.displayName} scored ${top.similarity.toFixed(3)}, below the acceptance threshold of ${acceptanceThreshold.toFixed(3)}, so the outcome is No Acceptable Match. The highest-ranked speaker is never forced.`,
    );
  } else {
    parts.push("No enrolled speaker candidates were available.");
  }
  parts.push(
    `Query ${query.originalFilename} is a fixture recording; this result is simulated and is not a verified biometric identification.`,
  );
  return parts.join(" ");
}

export function buildVerificationResult(args: {
  reference: AudioRecording;
  query: AudioRecording;
  settings: AppSettings;
  jobId: string;
  timestamp: string;
}): VerificationResult {
  const { reference, query, settings, jobId, timestamp } = args;
  const base = {
    referenceRecordingId: reference.recordingId,
    queryRecordingId: query.recordingId,
    threshold: settings.thresholds.verificationMatch,
    quality: { reference: reference.quality, query: query.quality },
    model: settings.model.name,
    modelVersion: settings.model.version,
    timestamp,
    scenarioId: findScenarioId(reference.recordingId, query.recordingId),
    simulated: true as const,
  };

  if (!isSupported(reference, settings) || !isSupported(query, settings)) {
    return {
      ...base,
      comparisonId: newId("cmp", jobId),
      similarity: null,
      decision: "inconclusive",
      qualityGatePassed: false,
      explanation: unsupportedExplanation(settings),
      status: "failed",
    };
  }

  const similarity = computeSimilarity(
    reference.recordingId,
    reference.speakerId,
    query.recordingId,
    query.speakerId,
  );
  const gate = evaluateQualityGate([reference.quality, query.quality]);
  const decision = decideVerification(similarity, gate, settings.thresholds.verificationMatch);

  return {
    ...base,
    comparisonId: newId("cmp", jobId),
    similarity,
    decision,
    qualityGatePassed: gate.passed,
    explanation: buildVerificationExplanation({
      similarity,
      decision,
      gate,
      threshold: settings.thresholds.verificationMatch,
      reference,
      query,
    }),
    status: "succeeded",
  };
}

export function buildIdentificationResult(args: {
  query: AudioRecording;
  speakers: SpeakerProfile[];
  settings: AppSettings;
  jobId: string;
  timestamp: string;
}): IdentificationResult {
  const { query, speakers, settings, jobId, timestamp } = args;
  const base = {
    queryRecordingId: query.recordingId,
    collectionVersion: collectionVersion(speakers.length),
    acceptanceThreshold: settings.thresholds.identificationAccept,
    quality: query.quality,
    model: settings.model.name,
    modelVersion: settings.model.version,
    timestamp,
    scenarioId: findScenarioId(undefined, query.recordingId),
    simulated: true as const,
  };

  if (!isSupported(query, settings)) {
    return {
      ...base,
      identificationId: newId("idf", jobId),
      candidates: [],
      decision: "inconclusive",
      acceptedSpeakerId: null,
      explanation: unsupportedExplanation(settings),
      qualityGatePassed: false,
      status: "failed",
    };
  }

  const gate = evaluateQualityGate([query.quality]);
  const scores = computeIdentificationScores(query.recordingId, query.speakerId, speakers);
  const candidates = rankCandidates(scores, settings.thresholds.identificationAccept, gate.passed);
  const accepted = candidates.find((candidate) => candidate.accepted) ?? null;
  const decision: IdentificationResult["decision"] = !gate.passed
    ? "inconclusive"
    : accepted
      ? "identified"
      : "no_acceptable_match";

  return {
    ...base,
    identificationId: newId("idf", jobId),
    candidates,
    decision,
    acceptedSpeakerId: accepted ? accepted.speakerId : null,
    qualityGatePassed: gate.passed,
    explanation: buildIdentificationExplanation({
      decision,
      gate,
      candidates,
      acceptanceThreshold: settings.thresholds.identificationAccept,
      speakerCount: speakers.length,
      query,
    }),
    status: "succeeded",
  };
}

export function verificationHistoryEntry(
  result: VerificationResult,
  jobId: string,
): HistoryEntry {
  return {
    entryId: newId("hst", jobId),
    jobId,
    type: "verification",
    title: `${result.referenceRecordingId} vs ${result.queryRecordingId}`,
    timestamp: result.timestamp,
    status: result.status,
    referenceRecordingId: result.referenceRecordingId,
    queryRecordingId: result.queryRecordingId,
    similarity: result.similarity,
    decision: result.status === "failed" ? "error" : result.decision,
    modelVersion: result.modelVersion,
    scenarioId: result.scenarioId,
    resultId: result.comparisonId,
    simulated: true,
  };
}

export function identificationHistoryEntry(
  result: IdentificationResult,
  jobId: string,
): HistoryEntry {
  return {
    entryId: newId("hst", jobId),
    jobId,
    type: "identification",
    title: `Identification ${result.queryRecordingId}`,
    timestamp: result.timestamp,
    status: result.status,
    referenceRecordingId: null,
    queryRecordingId: result.queryRecordingId,
    similarity: result.candidates[0]?.similarity ?? null,
    decision: result.status === "failed" ? "error" : result.decision,
    modelVersion: result.modelVersion,
    scenarioId: result.scenarioId,
    resultId: result.identificationId,
    simulated: true,
  };
}

export function qualityLabel(quality: AudioQuality): string {
  return quality.status;
}

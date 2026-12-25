import type { EntityId, ISODateString, JobStatus } from "./common";
import type { AudioQuality } from "./recording";

export type VerificationDecision = "match" | "non_match" | "inconclusive";

export interface VerificationInput {
  referenceRecordingId: EntityId;
  queryRecordingId: EntityId;
  requestId?: string;
}

export interface VerificationResult {
  comparisonId: EntityId;
  referenceRecordingId: EntityId;
  queryRecordingId: EntityId;
  similarity: number | null;
  threshold: number;
  decision: VerificationDecision;
  quality: {
    reference: AudioQuality;
    query: AudioQuality;
  };
  qualityGatePassed: boolean;
  explanation: string;
  status: JobStatus;
  model: string;
  modelVersion: string;
  timestamp: ISODateString;
  scenarioId?: string;
  simulated: true;
}

export type IdentificationDecision =
  | "identified"
  | "no_acceptable_match"
  | "inconclusive";

export interface IdentificationCandidate {
  rank: number;
  speakerId: EntityId;
  displayName: string;
  similarity: number;
  accepted: boolean;
  referenceRecordingIds: EntityId[];
  topReferenceRecordingId: EntityId | null;
}

export interface IdentificationInput {
  queryRecordingId: EntityId;
  requestId?: string;
}

export interface IdentificationResult {
  identificationId: EntityId;
  queryRecordingId: EntityId;
  collectionVersion: string;
  candidates: IdentificationCandidate[];
  acceptanceThreshold: number;
  decision: IdentificationDecision;
  acceptedSpeakerId: EntityId | null;
  explanation: string;
  quality: AudioQuality;
  qualityGatePassed: boolean;
  status: JobStatus;
  model: string;
  modelVersion: string;
  timestamp: ISODateString;
  scenarioId?: string;
  simulated: true;
}

export type AnalysisJobType = "verification" | "identification";

export type PipelineStageStatus = "pending" | "running" | "done" | "failed" | "skipped";

export interface PipelineStage {
  key: string;
  label: string;
  status: PipelineStageStatus;
  detail: string;
  durationMs: number;
}

export interface AnalysisJob {
  jobId: EntityId;
  type: AnalysisJobType;
  status: JobStatus;
  stages: PipelineStage[];
  progress: number;
  startedAt: ISODateString;
  finishedAt: ISODateString | null;
  error: { code: string; message: string } | null;
  resultId: EntityId | null;
  input: {
    referenceRecordingId?: EntityId;
    queryRecordingId: EntityId;
  };
  scenarioId?: string;
}

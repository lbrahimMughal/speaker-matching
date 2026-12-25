import type { EntityId, ISODateString } from "./common";

export type ExtractionStatus =
  | "not_requested"
  | "pending"
  | "extracted"
  | "failed"
  | "skipped";

export interface SpeakerEmbedding {
  embeddingId: EntityId;
  speakerId: EntityId | null;
  recordingId: EntityId;
  model: string;
  modelVersion: string;
  extractionStatus: ExtractionStatus;
  extractedAt: ISODateString | null;
  vector: number[] | null;
  note: string;
}

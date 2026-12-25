import type { SpeakerEmbedding } from "@/types";
import { FIXTURE_RECORDINGS } from "./recordings";

export const EMBEDDING_MODEL = "ecapa-tdnn-demo";
export const EMBEDDING_MODEL_VERSION = "0.0.0-simulated";

export const FIXTURE_EMBEDDINGS: SpeakerEmbedding[] = FIXTURE_RECORDINGS.filter(
  (rec) => rec.format !== "wma",
).map((rec) => ({
  embeddingId: `emb_${rec.recordingId}`,
  speakerId: rec.speakerId,
  recordingId: rec.recordingId,
  model: EMBEDDING_MODEL,
  modelVersion: EMBEDDING_MODEL_VERSION,
  extractionStatus: "extracted",
  extractedAt: rec.createdAt,
  vector: null,
  note: "Simulated embedding reference. No vector materialized or persisted in Demo Mode.",
}));

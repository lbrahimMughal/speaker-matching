import { ServiceError } from "@/types/common";
import type { AudioQuality, AudioRecording, SpeakerEmbedding } from "@/types";
import type {
  AudioPreprocessingService,
  AudioQualityService,
  EmbeddingService,
} from "@/services/contracts";
import { loadState } from "./store";
import { getUpload, listUploads } from "./store";

function resolve(recordingId: string): AudioRecording {
  const upload = getUpload(recordingId);
  if (upload) return upload;
  const found = loadState().recordings.find((item) => item.recordingId === recordingId);
  if (!found) {
    throw new ServiceError("NOT_FOUND", `Recording ${recordingId} was not found.`);
  }
  return found;
}

const UNKNOWN_QUALITY: AudioQuality = {
  usableSpeechSec: 0,
  speechPercent: 0,
  clipping: { detected: false, peakDbfs: null },
  noise: { detected: false, snrDb: null },
  status: "unknown",
  rejectionReasons: [],
  basis: "not_measured",
};

export const mockPreprocessingService: AudioPreprocessingService = {
  async validateInputs({ referenceRecordingId, queryRecordingId }) {
    const query = resolve(queryRecordingId);
    const reference = referenceRecordingId ? resolve(referenceRecordingId) : null;
    const settings = loadState().settings;
    const targets = [query, reference].filter((item): item is AudioRecording => item !== null);
    const unsupported = targets.find(
      (item) => !settings.audio.accepted.includes(item.format),
    );
    if (unsupported) {
      return {
        valid: false,
        code: "UNSUPPORTED_FORMAT",
        message: `File format "${unsupported.formatLabel}" (${unsupported.format}) is not supported. Accepted formats: ${settings.audio.accepted.join(", ")}.`,
        normalizedSampleRate: settings.audio.targetSampleRate,
        normalizedChannels: settings.audio.targetChannels,
      };
    }
    return {
      valid: true,
      message: "Both inputs resolved to known demonstration fixtures.",
      normalizedSampleRate: settings.processing.normalizeSampleRate,
      normalizedChannels: settings.processing.normalizeChannels,
    };
  },

  describeNormalization(recording) {
    const settings = loadState().settings;
    return {
      fromSampleRate: recording.sampleRate,
      toSampleRate: settings.processing.normalizeSampleRate,
      fromChannels: recording.channels,
      toChannels: settings.processing.normalizeChannels,
    };
  },
};

export const mockQualityService: AudioQualityService = {
  async assess(recordingId) {
    return resolve(recordingId).quality;
  },

  async assessUpload(recordingId) {
    const upload = listUploads().find((item) => item.recordingId === recordingId);
    if (!upload) {
      return UNKNOWN_QUALITY;
    }
    if (upload.quality.status === "unsupported") return upload.quality;
    return UNKNOWN_QUALITY;
  },
};

export const mockEmbeddingService: EmbeddingService = {
  async getEmbedding(recordingId) {
    const embedding = loadState().embeddings.find(
      (item) => item.recordingId === recordingId,
    );
    return embedding ?? null;
  },

  async listEmbeddings(speakerId) {
    return loadState().embeddings.filter((item) => item.speakerId === speakerId);
  },
};

export function resolveRecording(recordingId: string): AudioRecording {
  return resolve(recordingId);
}

export type { SpeakerEmbedding };

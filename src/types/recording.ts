import type { EntityId, ISODateString } from "./common";

export type AudioFormat =
  | "wav"
  | "mp3"
  | "flac"
  | "ogg"
  | "m4a"
  | "webm"
  | "wma"
  | "unknown";

export type RecordingSource = "fixture" | "upload" | "generated";

export type RecordingDesignation = "reference" | "query" | "either";

export type QualityStatus =
  | "excellent"
  | "good"
  | "fair"
  | "poor"
  | "insufficient_speech"
  | "unsupported"
  | "unknown";

export type QualityBasis =
  | "fixture_metadata"
  | "browser_measurement"
  | "not_measured";

export interface ClippingInfo {
  detected: boolean;
  peakDbfs: number | null;
}

export interface NoiseInfo {
  detected: boolean;
  snrDb: number | null;
}

export interface AudioQuality {
  usableSpeechSec: number;
  speechPercent: number;
  clipping: ClippingInfo;
  noise: NoiseInfo;
  status: QualityStatus;
  rejectionReasons: string[];
  basis: QualityBasis;
}

export interface AudioRecording {
  recordingId: EntityId;
  speakerId: EntityId | null;
  speakerLabel: string;
  originalFilename: string;
  format: AudioFormat;
  formatLabel: string;
  sampleRate: number;
  channels: number;
  durationSec: number;
  fileSizeBytes: number;
  source: RecordingSource;
  designation: RecordingDesignation;
  createdAt: ISODateString;
  quality: AudioQuality;
  scenarioId?: string;
  playable: boolean;
  notes?: string;
}

export interface RecordingUploadMeta {
  recordingId: EntityId;
  originalFilename: string;
  format: AudioFormat;
  formatLabel: string;
  sampleRate: number;
  channels: number;
  durationSec: number;
  fileSizeBytes: number;
  createdAt: ISODateString;
  source: "upload";
  designation: "query";
  speakerId: null;
  speakerLabel: string;
  quality: AudioQuality;
  playable: boolean;
}

export interface AudioMeasurement {
  durationSec: number;
  sampleRate: number;
  channels: number;
  peaks: number[];
}

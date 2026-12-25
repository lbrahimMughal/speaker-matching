export interface ModelDescriptor {
  name: string;
  version: string;
  framework: string;
  note: string;
}

export interface ThresholdConfig {
  verificationMatch: number;
  identificationAccept: number;
}

export interface ProcessingConfig {
  stageDelayMs: number;
  normalizeSampleRate: number;
  normalizeChannels: number;
  vadMinSpeechSec: number;
}

export interface AudioFormatConfig {
  accepted: string[];
  targetSampleRate: number;
  targetChannels: number;
}

export interface RetentionConfig {
  localStorageKeys: string[];
  storesBiometricAudio: false;
  storesEmbeddings: false;
  notes: string;
}

export interface AppSettings {
  demoMode: boolean;
  model: ModelDescriptor;
  thresholds: ThresholdConfig;
  processing: ProcessingConfig;
  audio: AudioFormatConfig;
  retention: RetentionConfig;
  updatedAt: string;
}

export interface SettingsPatch {
  thresholds?: Partial<ThresholdConfig>;
  processing?: Partial<ProcessingConfig>;
}

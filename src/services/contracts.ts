import type {
  AnalysisJob,
  AppSettings,
  AudioQuality,
  AudioRecording,
  AuditEvent,
  EnrollmentSession,
  HistoryEntry,
  IdentificationInput,
  IdentificationResult,
  ReportKind,
  ReportRecord,
  SettingsPatch,
  SpeakerEmbedding,
  SpeakerProfile,
  SpeakerProfileInput,
  SpeakerProfilePatch,
  VerificationInput,
  VerificationResult,
} from "@/types";

export type {
  AnalysisJob,
  AppSettings,
  AudioQuality,
  AudioRecording,
  AuditEvent,
  EnrollmentSession,
  HistoryEntry,
  IdentificationInput,
  IdentificationResult,
  ReportKind,
  ReportRecord,
  SettingsPatch,
  SpeakerEmbedding,
  SpeakerProfile,
  SpeakerProfileInput,
  SpeakerProfilePatch,
  VerificationInput,
  VerificationResult,
} from "@/types";

export interface ValidationReport {
  valid: boolean;
  code?: string;
  message: string;
  normalizedSampleRate: number;
  normalizedChannels: number;
}

export interface SpeakerEnrollmentService {
  listSpeakers(): Promise<SpeakerProfile[]>;
  getSpeaker(speakerId: string): Promise<SpeakerProfile>;
  createSpeaker(input: SpeakerProfileInput): Promise<SpeakerProfile>;
  updateSpeaker(speakerId: string, patch: SpeakerProfilePatch): Promise<SpeakerProfile>;
  deleteSpeaker(speakerId: string): Promise<void>;
  grantConsent(speakerId: string, consentReference: string): Promise<SpeakerProfile>;
  revokeConsent(speakerId: string): Promise<SpeakerProfile>;
  openSession(speakerId: string, label: string): Promise<EnrollmentSession>;
  addReferenceRecording(
    speakerId: string,
    input: ReferenceRecordingInput,
  ): Promise<SpeakerProfile>;
  removeReferenceRecording(speakerId: string, recordingId: string): Promise<SpeakerProfile>;
}

export interface ReferenceRecordingInput {
  originalFilename: string;
  format: AudioRecording["format"];
  formatLabel: string;
  sampleRate: number;
  channels: number;
  durationSec: number;
  fileSizeBytes: number;
  sessionId?: string;
}

export interface RecordingFilter {
  designation?: AudioRecording["designation"];
  speakerId?: string | null;
  source?: AudioRecording["source"];
}

export interface RecordingService {
  listRecordings(filter?: RecordingFilter): Promise<AudioRecording[]>;
  getRecording(recordingId: string): Promise<AudioRecording>;
  registerUpload(recording: AudioRecording): Promise<AudioRecording>;
  releaseUpload(recordingId: string): Promise<void>;
  listUploads(): Promise<AudioRecording[]>;
}

export interface AudioPreprocessingService {
  validateInputs(input: {
    referenceRecordingId?: string;
    queryRecordingId: string;
  }): Promise<ValidationReport>;
  describeNormalization(recording: AudioRecording): {
    fromSampleRate: number;
    toSampleRate: number;
    fromChannels: number;
    toChannels: number;
  };
}

export interface AudioQualityService {
  assess(recordingId: string): Promise<AudioQuality>;
  assessUpload(recordingId: string): Promise<AudioQuality>;
}

export interface EmbeddingService {
  getEmbedding(recordingId: string): Promise<SpeakerEmbedding | null>;
  listEmbeddings(speakerId: string): Promise<SpeakerEmbedding[]>;
}

export interface SpeakerMatchingService {
  verifySpeakers(input: VerificationInput): Promise<VerificationResult>;
  identifySpeaker(input: IdentificationInput): Promise<IdentificationResult>;
  getVerificationResult(id: string): Promise<VerificationResult>;
  getIdentificationResult(id: string): Promise<IdentificationResult>;
}

export interface HistoryFilter {
  query?: string;
  type?: "verification" | "identification" | "all";
  decision?: string;
  status?: string;
  sort?: "timestamp_desc" | "timestamp_asc" | "similarity_desc" | "similarity_asc";
}

export interface HistoryService {
  listHistory(filter?: HistoryFilter): Promise<HistoryEntry[]>;
  getHistoryEntry(entryId: string): Promise<HistoryEntry>;
  resetDemoData(): Promise<void>;
  listAudit(): Promise<AuditEvent[]>;
}

export interface ReportService {
  listReports(): Promise<ReportRecord[]>;
  buildReport(kind: ReportKind, subjectId: string): Promise<ReportRecord>;
  renderReport(reportId: string): Promise<string>;
  deleteReport(reportId: string): Promise<void>;
}

export interface SettingsService {
  getSettings(): Promise<AppSettings>;
  updateSettings(patch: SettingsPatch): Promise<AppSettings>;
  resetSettings(): Promise<AppSettings>;
}

export interface JobService {
  createJob(job: AnalysisJob): Promise<AnalysisJob>;
  getJob(jobId: string): Promise<AnalysisJob | null>;
  listJobs(): Promise<AnalysisJob[]>;
}

export interface SpeakerMatchingBundle {
  enrollment: SpeakerEnrollmentService;
  recordings: RecordingService;
  preprocessing: AudioPreprocessingService;
  quality: AudioQualityService;
  embeddings: EmbeddingService;
  matching: SpeakerMatchingService;
  history: HistoryService;
  reports: ReportService;
  settings: SettingsService;
  jobs: JobService;
}

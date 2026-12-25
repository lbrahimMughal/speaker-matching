import { ServiceError } from "@/types/common";
import type {
  AudioPreprocessingService,
  AudioQualityService,
  EmbeddingService,
  HistoryFilter,
  HistoryService,
  JobService,
  RecordingFilter,
  RecordingService,
  ReferenceRecordingInput,
  ReportService,
  SettingsService,
  SpeakerEnrollmentService,
  SpeakerMatchingBundle,
  SpeakerMatchingService,
} from "@/services/contracts";
import type {
  AnalysisJob,
  AppSettings,
  AudioQuality,
  AudioRecording,
  EnrollmentSession,
  HistoryEntry,
  IdentificationInput,
  ReportKind,
  ReportRecord,
  SettingsPatch,
  SpeakerEmbedding,
  SpeakerProfile,
  SpeakerProfileInput,
  SpeakerProfilePatch,
  VerificationInput,
} from "@/types";

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";

export const API_ENDPOINTS = {
  verify: "/api/v1/verification",
  verificationResult: (id: string) => `/api/v1/verification/${id}`,
  identify: "/api/v1/identification",
  identificationResult: (id: string) => `/api/v1/identification/${id}`,
  speakers: "/api/v1/speakers",
  speaker: (id: string) => `/api/v1/speakers/${id}`,
  speakerConsent: (id: string) => `/api/v1/speakers/${id}/consent`,
  speakerRecordings: (id: string) => `/api/v1/speakers/${id}/recordings`,
  speakerRecording: (id: string, rec: string) => `/api/v1/speakers/${id}/recordings/${rec}`,
  speakerSessions: (id: string) => `/api/v1/speakers/${id}/sessions`,
  recordings: "/api/v1/recordings",
  recording: (id: string) => `/api/v1/recordings/${id}`,
  validate: "/api/v1/preprocessing/validate",
  quality: (id: string) => `/api/v1/quality/${id}`,
  embeddings: (id: string) => `/api/v1/embeddings/${id}`,
  history: "/api/v1/history",
  historyEntry: (id: string) => `/api/v1/history/${id}`,
  reset: "/api/v1/admin/reset",
  audit: "/api/v1/audit",
  reports: "/api/v1/reports",
  report: (id: string) => `/api/v1/reports/${id}`,
  settings: "/api/v1/settings",
  jobs: "/api/v1/jobs",
  job: (id: string) => `/api/v1/jobs/${id}`,
} as const;

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  if (!API_BASE_URL) {
    throw new ServiceError(
      "BACKEND_NOT_CONFIGURED",
      "The FastAPI inference backend is not configured. Set NEXT_PUBLIC_API_BASE_URL and disable Demo Mode to use real speaker recognition.",
      { path },
    );
  }
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as {
      detail?: { code?: string; message?: string };
    };
    throw new ServiceError(
      (payload.detail?.code as never) ?? "VALIDATION",
      payload.detail?.message ?? `Request to ${path} failed with status ${response.status}.`,
    );
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

function query(params: Record<string, string | undefined>): string {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "" && value !== "all") search.set(key, value);
  });
  const encoded = search.toString();
  return encoded ? `?${encoded}` : "";
}

const enrollment: SpeakerEnrollmentService = {
  listSpeakers: () => call("GET", API_ENDPOINTS.speakers),
  getSpeaker: (id) => call("GET", API_ENDPOINTS.speaker(id)),
  createSpeaker: (input: SpeakerProfileInput) => call("POST", API_ENDPOINTS.speakers, input),
  updateSpeaker: (id, patch: SpeakerProfilePatch) =>
    call("PATCH", API_ENDPOINTS.speaker(id), patch),
  deleteSpeaker: async (id) => {
    await call("DELETE", API_ENDPOINTS.speaker(id));
  },
  grantConsent: (id, consentReference) =>
    call("PUT", API_ENDPOINTS.speakerConsent(id), { status: "granted", consentReference }),
  revokeConsent: (id) => call("PUT", API_ENDPOINTS.speakerConsent(id), { status: "revoked" }),
  openSession: (id, label) =>
    call<EnrollmentSession>("POST", API_ENDPOINTS.speakerSessions(id), { label }),
  addReferenceRecording: (id, input: ReferenceRecordingInput) =>
    call<SpeakerProfile>("POST", API_ENDPOINTS.speakerRecordings(id), input),
  removeReferenceRecording: (id, recordingId) =>
    call<SpeakerProfile>("DELETE", API_ENDPOINTS.speakerRecording(id, recordingId)),
};

const recordings: RecordingService = {
  listRecordings: (filter: RecordingFilter = {}) =>
    call(
      "GET",
      API_ENDPOINTS.recordings +
        query({
          designation: filter.designation,
          speakerId: filter.speakerId ?? undefined,
          source: filter.source,
        }),
    ),
  getRecording: (id) => call("GET", API_ENDPOINTS.recording(id)),
  registerUpload: (recording: AudioRecording) =>
    call("POST", API_ENDPOINTS.recordings, recording),
  releaseUpload: async (id) => {
    await call("DELETE", API_ENDPOINTS.recording(id));
  },
  listUploads: () => call("GET", API_ENDPOINTS.recordings + query({ source: "upload" })),
};

const preprocessing: AudioPreprocessingService = {
  validateInputs: (input) => call("POST", API_ENDPOINTS.validate, input),
  describeNormalization: (recording) => ({
    fromSampleRate: recording.sampleRate,
    toSampleRate: 16000,
    fromChannels: recording.channels,
    toChannels: 1,
  }),
};

const quality: AudioQualityService = {
  assess: (id) => call<AudioQuality>("GET", API_ENDPOINTS.quality(id)),
  assessUpload: (id) => call("GET", API_ENDPOINTS.quality(id)),
};

const embeddings: EmbeddingService = {
  getEmbedding: (id) => call<SpeakerEmbedding | null>("GET", API_ENDPOINTS.embeddings(id)),
  listEmbeddings: (speakerId) => call("GET", API_ENDPOINTS.embeddings(speakerId)),
};

const matching: SpeakerMatchingService = {
  verifySpeakers: (input: VerificationInput) => call("POST", API_ENDPOINTS.verify, input),
  getVerificationResult: (id) => call("GET", API_ENDPOINTS.verificationResult(id)),
  identifySpeaker: (input: IdentificationInput) =>
    call("POST", API_ENDPOINTS.identify, input),
  getIdentificationResult: (id) => call("GET", API_ENDPOINTS.identificationResult(id)),
};

const history: HistoryService = {
  listHistory: (filter: HistoryFilter = {}) =>
    call<HistoryEntry[]>("GET", API_ENDPOINTS.history + query({ ...filter })),
  getHistoryEntry: (id) => call("GET", API_ENDPOINTS.historyEntry(id)),
  resetDemoData: async () => {
    await call("POST", API_ENDPOINTS.reset);
  },
  listAudit: () => call("GET", API_ENDPOINTS.audit),
};

const reports: ReportService = {
  listReports: () => call<ReportRecord[]>("GET", API_ENDPOINTS.reports),
  buildReport: (kind: ReportKind, subjectId) =>
    call("POST", API_ENDPOINTS.reports, { kind, subjectId }),
  renderReport: (id) =>
    call<{ html: string }>("GET", API_ENDPOINTS.report(id)).then((payload) => payload.html),
  deleteReport: async (id) => {
    await call("DELETE", API_ENDPOINTS.report(id));
  },
};

const settings: SettingsService = {
  getSettings: () => call<AppSettings>("GET", API_ENDPOINTS.settings),
  updateSettings: (patch: SettingsPatch) => call("PATCH", API_ENDPOINTS.settings, patch),
  resetSettings: () => call("POST", `${API_ENDPOINTS.settings}/reset`),
};

const jobs: JobService = {
  createJob: (job: AnalysisJob) => call("POST", API_ENDPOINTS.jobs, job),
  getJob: (id) => call<AnalysisJob | null>("GET", API_ENDPOINTS.job(id)),
  listJobs: () => call("GET", API_ENDPOINTS.jobs),
};

export const fastApiServices: SpeakerMatchingBundle = {
  enrollment,
  recordings,
  preprocessing,
  quality,
  embeddings,
  matching,
  history,
  reports,
  settings,
  jobs,
};

export type { SpeakerProfile };

import { DEFAULT_SETTINGS } from "@/config/demo";
import {
  FIXTURE_EMBEDDINGS,
  FIXTURE_RECORDINGS,
  FIXTURE_SPEAKERS,
} from "@/mocks";
import type {
  AnalysisJob,
  AppSettings,
  AudioRecording,
  AuditEvent,
  HistoryEntry,
  IdentificationResult,
  ReportRecord,
  SpeakerEmbedding,
  SpeakerProfile,
  VerificationResult,
} from "@/types";
import { createSeedResults } from "./seed";

export const STORAGE_KEY = "sm:v1:state";
export const STORAGE_VERSION = 1;

export interface DemoState {
  version: number;
  speakers: SpeakerProfile[];
  recordings: AudioRecording[];
  embeddings: SpeakerEmbedding[];
  verifications: VerificationResult[];
  identifications: IdentificationResult[];
  history: HistoryEntry[];
  reports: ReportRecord[];
  audit: AuditEvent[];
  settings: AppSettings;
  jobs: AnalysisJob[];
}

const sessionUploads = new Map<string, AudioRecording>();
const sessionJobs = new Map<string, AnalysisJob>();
const listeners = new Set<() => void>();

export function createInitialState(): DemoState {
  const seed = createSeedResults();
  return {
    version: STORAGE_VERSION,
    speakers: structuredCloneSafe(FIXTURE_SPEAKERS),
    recordings: structuredCloneSafe(FIXTURE_RECORDINGS),
    embeddings: structuredCloneSafe(FIXTURE_EMBEDDINGS),
    verifications: structuredCloneSafe(seed.verifications),
    identifications: structuredCloneSafe(seed.identifications),
    history: structuredCloneSafe(seed.history),
    reports: [],
    audit: [],
    settings: {
      ...structuredCloneSafe(DEFAULT_SETTINGS),
      updatedAt: new Date(0).toISOString(),
    },
    jobs: [],
  };
}

function structuredCloneSafe<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

let memoryState: DemoState | null = null;

function readPersisted(): DemoState | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DemoState;
    if (!parsed || parsed.version !== STORAGE_VERSION) return null;
    if (!Array.isArray(parsed.speakers) || !Array.isArray(parsed.recordings)) return null;
    parsed.recordings = parsed.recordings.map((rec) =>
      rec.source === "upload" ? { ...rec, playable: false } : rec,
    );
    return parsed;
  } catch {
    return null;
  }
}

export function loadState(): DemoState {
  if (memoryState) return memoryState;
  memoryState = readPersisted() ?? createInitialState();
  return memoryState;
}

export function saveState(state: DemoState): void {
  memoryState = state;
  if (isBrowser()) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage unavailable — keep in-memory state only */
    }
  }
  listeners.forEach((listener) => listener());
}

export function mutateState(mutator: (draft: DemoState) => void): DemoState {
  const next = structuredCloneSafe(loadState());
  mutator(next);
  saveState(next);
  return next;
}

export function resetState(): DemoState {
  if (isBrowser()) {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }
  sessionUploads.clear();
  memoryState = createInitialState();
  listeners.forEach((listener) => listener());
  return memoryState;
}

export function subscribeState(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function registerUpload(recording: AudioRecording): void {
  sessionUploads.set(recording.recordingId, recording);
}

export function releaseUpload(recordingId: string): void {
  sessionUploads.delete(recordingId);
}

export function getUpload(recordingId: string): AudioRecording | undefined {
  return sessionUploads.get(recordingId);
}

export function listUploads(): AudioRecording[] {
  return Array.from(sessionUploads.values());
}

export function registerJob(job: AnalysisJob): void {
  sessionJobs.set(job.jobId, job);
}

export function updateJob(job: AnalysisJob): void {
  sessionJobs.set(job.jobId, job);
}

export function getJob(jobId: string): AnalysisJob | undefined {
  return sessionJobs.get(jobId);
}

export function listJobs(): AnalysisJob[] {
  return Array.from(sessionJobs.values());
}

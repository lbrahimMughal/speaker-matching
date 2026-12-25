import type { EntityId, ISODateString, JobStatus } from "./common";
import type {
  AnalysisJobType,
  IdentificationDecision,
  VerificationDecision,
} from "./verification";

export interface HistoryEntry {
  entryId: EntityId;
  jobId: EntityId;
  type: AnalysisJobType;
  title: string;
  timestamp: ISODateString;
  status: JobStatus;
  referenceRecordingId: EntityId | null;
  queryRecordingId: EntityId;
  similarity: number | null;
  decision: VerificationDecision | IdentificationDecision | "error" | "cancelled";
  modelVersion: string;
  scenarioId?: string;
  resultId: EntityId;
  simulated: true;
}

export type ReportKind = "verification" | "identification";

export interface ReportRecord {
  reportId: EntityId;
  kind: ReportKind;
  subjectId: EntityId;
  generatedAt: ISODateString;
  filename: string;
  modelVersion: string;
  title: string;
}

export type AuditAction =
  | "speaker.created"
  | "speaker.updated"
  | "speaker.deleted"
  | "consent.granted"
  | "consent.revoked"
  | "recording.added"
  | "recording.removed"
  | "history.reset"
  | "settings.updated"
  | "report.generated"
  | "job.cancelled"
  | "upload.analyzed";

export interface AuditEvent {
  eventId: EntityId;
  action: AuditAction;
  entity: string;
  at: ISODateString;
  detail: string;
}

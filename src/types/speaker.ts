import type { EntityId, ISODateString } from "./common";

export type EnrollmentStatus =
  | "draft"
  | "pending_consent"
  | "enrolled"
  | "suspended";

export type ConsentStatus = "not_requested" | "granted" | "revoked";

export interface ConsentRecord {
  status: ConsentStatus;
  reference: string;
  grantedAt: ISODateString | null;
  scope: "demo_enrollment" | "future_biometric_enrollment";
  notes?: string;
}

export interface EnrollmentSession {
  sessionId: EntityId;
  speakerId: EntityId;
  label: string;
  startedAt: ISODateString;
  completedAt: ISODateString | null;
  status: "open" | "completed" | "aborted";
  recordingIds: EntityId[];
}

export interface SpeakerProfile {
  speakerId: EntityId;
  displayName: string;
  pseudonym: string;
  enrollmentStatus: EnrollmentStatus;
  consent: ConsentRecord;
  enrolledAt: ISODateString | null;
  referenceRecordingIds: EntityId[];
  sessions: EnrollmentSession[];
  notes: string;
  createdAt: ISODateString;
  updatedAt: ISODateString;
  source: "fixture" | "user";
}

export interface SpeakerProfileInput {
  displayName: string;
  pseudonym?: string;
  notes?: string;
  consentReference?: string;
}

export interface SpeakerProfilePatch {
  displayName?: string;
  pseudonym?: string;
  notes?: string;
}

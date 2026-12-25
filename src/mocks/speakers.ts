import type { SpeakerProfile, EnrollmentSession } from "@/types";

const t = (iso: string) => iso;

function session(
  sessionId: string,
  speakerId: string,
  label: string,
  startedAt: string,
  completedAt: string | null,
  recordingIds: string[],
  status: EnrollmentSession["status"],
): EnrollmentSession {
  return {
    sessionId,
    speakerId,
    label,
    startedAt,
    completedAt,
    status,
    recordingIds,
  };
}

export const FIXTURE_SPEAKERS: SpeakerProfile[] = [
  {
    speakerId: "spk_alex",
    displayName: "Alex Morgan",
    pseudonym: "Speaker A",
    enrollmentStatus: "enrolled",
    consent: {
      status: "granted",
      reference: "DEMO-CONSENT-0001",
      grantedAt: t("2026-06-12T09:15:00.000Z"),
      scope: "demo_enrollment",
      notes: "Fictional fixture identity for demonstration only.",
    },
    enrolledAt: t("2026-06-12T09:40:00.000Z"),
    referenceRecordingIds: ["rec_alex_ref_01", "rec_alex_ref_02", "rec_alex_ref_03"],
    sessions: [
      session("ses_alex_01", "spk_alex", "Baseline enrollment", t("2026-06-12T09:15:00.000Z"), t("2026-06-12T09:40:00.000Z"), ["rec_alex_ref_01", "rec_alex_ref_02"], "completed"),
      session("ses_alex_02", "spk_alex", "Follow-up session", t("2026-07-30T14:05:00.000Z"), t("2026-07-30T14:22:00.000Z"), ["rec_alex_ref_03"], "completed"),
    ],
    notes: "Fictional enrolled speaker used by same-speaker and quality scenarios.",
    createdAt: t("2026-06-12T09:15:00.000Z"),
    updatedAt: t("2026-07-30T14:22:00.000Z"),
    source: "fixture",
  },
  {
    speakerId: "spk_jordan",
    displayName: "Jordan Lee",
    pseudonym: "Speaker B",
    enrollmentStatus: "enrolled",
    consent: {
      status: "granted",
      reference: "DEMO-CONSENT-0002",
      grantedAt: t("2026-07-03T11:02:00.000Z"),
      scope: "demo_enrollment",
      notes: "Fictional fixture identity for demonstration only.",
    },
    enrolledAt: t("2026-07-03T11:30:00.000Z"),
    referenceRecordingIds: ["rec_jordan_ref_01", "rec_jordan_ref_02", "rec_jordan_ref_03"],
    sessions: [
      session("ses_jordan_01", "spk_jordan", "Baseline enrollment", t("2026-07-03T11:02:00.000Z"), t("2026-07-03T11:30:00.000Z"), ["rec_jordan_ref_01", "rec_jordan_ref_02", "rec_jordan_ref_03"], "completed"),
    ],
    notes: "Fictional enrolled speaker used by the different-speaker scenario.",
    createdAt: t("2026-07-03T11:02:00.000Z"),
    updatedAt: t("2026-07-03T11:30:00.000Z"),
    source: "fixture",
  },
  {
    speakerId: "spk_taylor",
    displayName: "Taylor Reed",
    pseudonym: "Speaker C",
    enrollmentStatus: "enrolled",
    consent: {
      status: "granted",
      reference: "DEMO-CONSENT-0003",
      grantedAt: t("2026-08-21T16:44:00.000Z"),
      scope: "demo_enrollment",
      notes: "Fictional fixture identity for demonstration only.",
    },
    enrolledAt: t("2026-08-21T17:05:00.000Z"),
    referenceRecordingIds: ["rec_taylor_ref_01", "rec_taylor_ref_02"],
    sessions: [
      session("ses_taylor_01", "spk_taylor", "Baseline enrollment", t("2026-08-21T16:44:00.000Z"), t("2026-08-21T17:05:00.000Z"), ["rec_taylor_ref_01", "rec_taylor_ref_02"], "completed"),
    ],
    notes: "Fictional enrolled speaker completing the demonstration collection.",
    createdAt: t("2026-08-21T16:44:00.000Z"),
    updatedAt: t("2026-08-21T17:05:00.000Z"),
    source: "fixture",
  },
];

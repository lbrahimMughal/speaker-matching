import { ServiceError } from "@/types/common";
import type {
  EnrollmentSession,
  SpeakerProfile,
  SpeakerProfileInput,
  SpeakerProfilePatch,
} from "@/types";
import type { ReferenceRecordingInput, SpeakerEnrollmentService } from "@/services/contracts";
import {
  loadState,
  mutateState,
} from "./store";
import { newId } from "@/lib/random";

function nowIso(): string {
  return new Date().toISOString();
}

function requireSpeaker(speakers: SpeakerProfile[], speakerId: string): SpeakerProfile {
  const speaker = speakers.find((item) => item.speakerId === speakerId);
  if (!speaker) {
    throw new ServiceError("NOT_FOUND", `Speaker ${speakerId} was not found.`);
  }
  return speaker;
}

function requireConsent(speaker: SpeakerProfile): void {
  if (speaker.consent.status !== "granted") {
    throw new ServiceError(
      "CONSENT_REQUIRED",
      "Explicit consent must be recorded before reference recordings can be added.",
      { speakerId: speaker.speakerId, consentStatus: speaker.consent.status },
    );
  }
}

function audit(state: ReturnType<typeof loadState>, action: string, entity: string, detail: string) {
  state.audit.unshift({
    eventId: newId("aud", `${action}${entity}${Date.now()}`),
    action: action as never,
    entity,
    at: nowIso(),
    detail,
  });
  state.audit = state.audit.slice(0, 200);
}

export const mockEnrollmentService: SpeakerEnrollmentService = {
  async listSpeakers() {
    return loadState().speakers;
  },

  async getSpeaker(speakerId) {
    return requireSpeaker(loadState().speakers, speakerId);
  },

  async createSpeaker(input: SpeakerProfileInput) {
    const displayName = input.displayName.trim();
    if (displayName.length < 2) {
      throw new ServiceError("VALIDATION", "Display name must contain at least 2 characters.");
    }
    const timestamp = nowIso();
    const consentGranted = Boolean(input.consentReference?.trim());
    const speaker: SpeakerProfile = {
      speakerId: newId("spk", displayName),
      displayName,
      pseudonym: (input.pseudonym ?? "").trim() || displayName,
      enrollmentStatus: consentGranted ? "enrolled" : "pending_consent",
      consent: {
        status: consentGranted ? "granted" : "not_requested",
        reference: consentGranted ? input.consentReference?.trim() ?? "" : "",
        grantedAt: consentGranted ? timestamp : null,
        scope: "demo_enrollment",
        notes: "Recorded through the demonstration enrollment form.",
      },
      enrolledAt: consentGranted ? timestamp : null,
      referenceRecordingIds: [],
      sessions: [],
      notes: (input.notes ?? "").trim(),
      createdAt: timestamp,
      updatedAt: timestamp,
      source: "user",
    };
    mutateState((draft) => {
      draft.speakers.push(speaker);
      audit(draft, "speaker.created", speaker.speakerId, `Created speaker "${displayName}".`);
    });
    return speaker;
  },

  async updateSpeaker(speakerId, patch: SpeakerProfilePatch) {
    mutateState((draft) => {
      const speaker = requireSpeaker(draft.speakers, speakerId);
      if (patch.displayName !== undefined) {
        const displayName = patch.displayName.trim();
        if (displayName.length < 2) {
          throw new ServiceError("VALIDATION", "Display name must contain at least 2 characters.");
        }
        speaker.displayName = displayName;
      }
      if (patch.pseudonym !== undefined) speaker.pseudonym = patch.pseudonym.trim();
      if (patch.notes !== undefined) speaker.notes = patch.notes.trim();
      speaker.updatedAt = nowIso();
      audit(draft, "speaker.updated", speaker.speakerId, "Updated non-biometric profile metadata.");
    });
    return requireSpeaker(loadState().speakers, speakerId);
  },

  async deleteSpeaker(speakerId) {
    mutateState((draft) => {
      const speaker = requireSpeaker(draft.speakers, speakerId);
      const removedRecordingIds = new Set(
        draft.recordings
          .filter((recording) => recording.speakerId === speakerId)
          .map((recording) => recording.recordingId),
      );
      speaker.referenceRecordingIds.forEach((id) => removedRecordingIds.add(id));
      draft.recordings = draft.recordings.filter(
        (recording) => !removedRecordingIds.has(recording.recordingId),
      );
      draft.embeddings = draft.embeddings.filter(
        (embedding) => !removedRecordingIds.has(embedding.recordingId),
      );
      draft.verifications = draft.verifications.filter(
        (result) =>
          !removedRecordingIds.has(result.referenceRecordingId) &&
          !removedRecordingIds.has(result.queryRecordingId),
      );
      draft.identifications = draft.identifications
        .filter((result) => !removedRecordingIds.has(result.queryRecordingId))
        .map((result) => {
          const candidates = result.candidates
            .filter((candidate) => candidate.speakerId !== speakerId)
            .map((candidate, index) => ({ ...candidate, rank: index + 1 }));
          const canAccept =
            result.qualityGatePassed && result.status === "succeeded" && result.decision !== "inconclusive";
          candidates.forEach((candidate, index) => {
            candidate.accepted =
              Boolean(canAccept && index === 0 && candidate.similarity >= result.acceptanceThreshold);
          });
          const accepted = candidates.find((candidate) => candidate.accepted);
          let decision: typeof result.decision = result.decision;
          if (!canAccept) decision = "inconclusive";
          else if (accepted) decision = "identified";
          else decision = "no_acceptable_match";
          return {
            ...result,
            candidates,
            acceptedSpeakerId: accepted ? accepted.speakerId : null,
            decision,
          };
        });
      const keptResultIds = new Set([
        ...draft.verifications.map((item) => item.comparisonId),
        ...draft.identifications.map((item) => item.identificationId),
      ]);
      draft.history = draft.history.filter((entry) => keptResultIds.has(entry.resultId));
      draft.reports = draft.reports.filter((report) => keptResultIds.has(report.subjectId));
      draft.speakers = draft.speakers.filter((item) => item.speakerId !== speakerId);
      audit(
        draft,
        "speaker.deleted",
        speakerId,
        `Deleted speaker "${speaker.displayName}" with ${speaker.referenceRecordingIds.length} reference recording(s) and derived mock references.`,
      );
    });
  },

  async grantConsent(speakerId, consentReference) {
    if (!consentReference.trim()) {
      throw new ServiceError("VALIDATION", "A consent reference is required.");
    }
    mutateState((draft) => {
      const speaker = requireSpeaker(draft.speakers, speakerId);
      const timestamp = nowIso();
      speaker.consent = {
        status: "granted",
        reference: consentReference.trim(),
        grantedAt: timestamp,
        scope: "demo_enrollment",
        notes: speaker.consent.notes,
      };
      speaker.enrollmentStatus = "enrolled";
      speaker.enrolledAt = speaker.enrolledAt ?? timestamp;
      speaker.updatedAt = timestamp;
      audit(draft, "consent.granted", speakerId, `Consent ${consentReference.trim()} recorded.`);
    });
    return requireSpeaker(loadState().speakers, speakerId);
  },

  async revokeConsent(speakerId) {
    mutateState((draft) => {
      const speaker = requireSpeaker(draft.speakers, speakerId);
      speaker.consent = {
        ...speaker.consent,
        status: "revoked",
        grantedAt: null,
      };
      speaker.enrollmentStatus = "suspended";
      speaker.updatedAt = nowIso();
      audit(draft, "consent.revoked", speakerId, "Consent revoked; profile suspended.");
    });
    return requireSpeaker(loadState().speakers, speakerId);
  },

  async openSession(speakerId, label) {
    const session: EnrollmentSession = {
      sessionId: newId("ses", `${speakerId}${label}`),
      speakerId,
      label: label.trim() || "Enrollment session",
      startedAt: nowIso(),
      completedAt: null,
      status: "open",
      recordingIds: [],
    };
    mutateState((draft) => {
      const speaker = requireSpeaker(draft.speakers, speakerId);
      speaker.sessions.push(session);
      speaker.updatedAt = nowIso();
    });
    return session;
  },

  async addReferenceRecording(speakerId, input: ReferenceRecordingInput) {
    if (!input.originalFilename.trim()) {
      throw new ServiceError("VALIDATION", "A filename is required for a reference recording.");
    }
    const recordingId = newId("rec", `${speakerId}${input.originalFilename}`);
    mutateState((draft) => {
      const speaker = requireSpeaker(draft.speakers, speakerId);
      requireConsent(speaker);
      const duplicate = draft.recordings.find(
        (recording) =>
          recording.originalFilename === input.originalFilename.trim() &&
          recording.speakerId === speakerId,
      );
      if (duplicate) {
        throw new ServiceError(
          "CONFLICT",
          `A reference recording named ${input.originalFilename} already exists for this speaker.`,
        );
      }
      draft.recordings.push({
        recordingId,
        speakerId,
        speakerLabel: speaker.displayName,
        originalFilename: input.originalFilename.trim(),
        format: input.format,
        formatLabel: input.formatLabel,
        sampleRate: input.sampleRate,
        channels: input.channels,
        durationSec: input.durationSec,
        fileSizeBytes: input.fileSizeBytes,
        source: "upload",
        designation: "reference",
        createdAt: nowIso(),
        playable: false,
        notes: "Metadata-only demonstration record. Uploaded audio bytes are never persisted.",
        quality: {
          usableSpeechSec: 0,
          speechPercent: 0,
          clipping: { detected: false, peakDbfs: null },
          noise: { detected: false, snrDb: null },
          status: "unknown",
          rejectionReasons: [],
          basis: "not_measured",
        },
      });
      draft.embeddings.push({
        embeddingId: `emb_${recordingId}`,
        speakerId,
        recordingId,
        model: draft.settings.model.name,
        modelVersion: draft.settings.model.version,
        extractionStatus: "skipped",
        extractedAt: null,
        vector: null,
        note: "Skipped in Demo Mode. Extraction requires the future inference backend.",
      });
      speaker.referenceRecordingIds.push(recordingId);
      const session =
        (input.sessionId && speaker.sessions.find((item) => item.sessionId === input.sessionId)) ??
        speaker.sessions.find((item) => item.status === "open");
      if (session) {
        session.recordingIds.push(recordingId);
      } else {
        speaker.sessions.push({
          sessionId: newId("ses", `${speakerId}${recordingId}`),
          speakerId,
          label: "Ad-hoc session",
          startedAt: nowIso(),
          completedAt: nowIso(),
          status: "completed",
          recordingIds: [recordingId],
        });
      }
      speaker.enrollmentStatus = "enrolled";
      speaker.enrolledAt = speaker.enrolledAt ?? nowIso();
      speaker.updatedAt = nowIso();
      audit(
        draft,
        "recording.added",
        recordingId,
        `Added reference recording metadata for ${speaker.displayName}.`,
      );
    });
    return requireSpeaker(loadState().speakers, speakerId);
  },

  async removeReferenceRecording(speakerId, recordingId) {
    mutateState((draft) => {
      const speaker = requireSpeaker(draft.speakers, speakerId);
      if (!speaker.referenceRecordingIds.includes(recordingId)) {
        throw new ServiceError(
          "NOT_FOUND",
          `Recording ${recordingId} is not a reference recording of ${speakerId}.`,
        );
      }
      speaker.referenceRecordingIds = speaker.referenceRecordingIds.filter(
        (id) => id !== recordingId,
      );
      speaker.sessions = speaker.sessions.map((session) => ({
        ...session,
        recordingIds: session.recordingIds.filter((id) => id !== recordingId),
      }));
      speaker.updatedAt = nowIso();
      draft.recordings = draft.recordings.filter((recording) => recording.recordingId !== recordingId);
      draft.embeddings = draft.embeddings.filter(
        (embedding) => embedding.recordingId !== recordingId,
      );
      draft.verifications = draft.verifications.filter(
        (result) =>
          result.referenceRecordingId !== recordingId && result.queryRecordingId !== recordingId,
      );
      draft.identifications = draft.identifications.map((result) => ({
        ...result,
        candidates: result.candidates.map((candidate) => ({
          ...candidate,
          referenceRecordingIds: candidate.referenceRecordingIds.filter(
            (id) => id !== recordingId,
          ),
          topReferenceRecordingId:
            candidate.topReferenceRecordingId === recordingId
              ? (candidate.referenceRecordingIds.find((id) => id !== recordingId) ?? null)
              : candidate.topReferenceRecordingId,
        })),
      }));
      const keptResultIds = new Set([
        ...draft.verifications.map((item) => item.comparisonId),
        ...draft.identifications.map((item) => item.identificationId),
      ]);
      draft.history = draft.history.filter((entry) => keptResultIds.has(entry.resultId));
      draft.reports = draft.reports.filter((report) => keptResultIds.has(report.subjectId));
      audit(draft, "recording.removed", recordingId, `Removed from ${speaker.displayName}.`);
    });
    return requireSpeaker(loadState().speakers, speakerId);
  },
};

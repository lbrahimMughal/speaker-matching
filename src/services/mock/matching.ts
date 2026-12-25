import { ServiceError } from "@/types/common";
import type {
  IdentificationInput,
  IdentificationResult,
  SpeakerMatchingService,
  VerificationInput,
  VerificationResult,
} from "@/services/contracts";
import type { AudioRecording, HistoryEntry } from "@/types";
import { loadState, mutateState, getUpload } from "./store";
import {
  buildIdentificationResult,
  buildVerificationResult,
  identificationHistoryEntry,
  verificationHistoryEntry,
} from "./builders";
import { newId } from "@/lib/random";

function resolve(recordingId: string): AudioRecording {
  const upload = getUpload(recordingId);
  if (upload) return upload;
  const found = loadState().recordings.find((item) => item.recordingId === recordingId);
  if (!found) {
    throw new ServiceError("NOT_FOUND", `Recording ${recordingId} was not found.`);
  }
  return found;
}

function assertDemoOnly(recordings: AudioRecording[]): void {
  const upload = recordings.find((item) => item.source === "upload");
  if (upload) {
    throw new ServiceError(
      "DEMO_ONLY",
      "Speaker recognition is not performed for arbitrary uploaded recordings in Demo Mode. " +
        "Real matching requires the future inference backend. Browser-side metadata inspection and playback remain available.",
      { recordingId: upload.recordingId, filename: upload.originalFilename },
    );
  }
}

function pushHistory(entry: HistoryEntry): void {
  mutateState((draft) => {
    draft.history.unshift(entry);
    draft.history = draft.history.slice(0, 300);
  });
}

export const mockMatchingService: SpeakerMatchingService = {
  async verifySpeakers(input: VerificationInput): Promise<VerificationResult> {
    const reference = resolve(input.referenceRecordingId);
    const query = resolve(input.queryRecordingId);
    assertDemoOnly([reference, query]);

    const state = loadState();
    const jobId = input.requestId ?? newId("job", `${reference.recordingId}${query.recordingId}`);
    const result = buildVerificationResult({
      reference,
      query,
      settings: state.settings,
      jobId,
      timestamp: new Date().toISOString(),
    });
    mutateState((draft) => {
      draft.verifications.unshift(result);
    });
    pushHistory(verificationHistoryEntry(result, jobId));
    return result;
  },

  async identifySpeaker(input: IdentificationInput): Promise<IdentificationResult> {
    const query = resolve(input.queryRecordingId);
    assertDemoOnly([query]);

    const state = loadState();
    const jobId = input.requestId ?? newId("job", query.recordingId);
    const result = buildIdentificationResult({
      query,
      speakers: state.speakers,
      settings: state.settings,
      jobId,
      timestamp: new Date().toISOString(),
    });
    mutateState((draft) => {
      draft.identifications.unshift(result);
    });
    pushHistory(identificationHistoryEntry(result, jobId));
    return result;
  },

  async getVerificationResult(id) {
    const found = loadState().verifications.find((item) => item.comparisonId === id);
    if (!found) {
      throw new ServiceError("NOT_FOUND", `Verification result ${id} was not found.`);
    }
    return found;
  },

  async getIdentificationResult(id) {
    const found = loadState().identifications.find((item) => item.identificationId === id);
    if (!found) {
      throw new ServiceError("NOT_FOUND", `Identification result ${id} was not found.`);
    }
    return found;
  },
};

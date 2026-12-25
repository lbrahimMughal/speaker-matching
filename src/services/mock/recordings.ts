import { ServiceError } from "@/types/common";
import type { AudioRecording } from "@/types";
import type { RecordingFilter, RecordingService } from "@/services/contracts";
import { loadState, mutateState, getUpload, listUploads, registerUpload, releaseUpload } from "./store";

function resolve(recordingId: string): AudioRecording {
  const upload = getUpload(recordingId);
  if (upload) return upload;
  const found = loadState().recordings.find((item) => item.recordingId === recordingId);
  if (!found) {
    throw new ServiceError("NOT_FOUND", `Recording ${recordingId} was not found.`);
  }
  return found;
}

export const mockRecordingService: RecordingService = {
  async listRecordings(filter: RecordingFilter = {}) {
    const state = loadState();
    const all = [...state.recordings, ...listUploads()];
    return all.filter((recording) => {
      if (filter.designation && recording.designation !== filter.designation) return false;
      if (filter.source && recording.source !== filter.source) return false;
      if (filter.speakerId !== undefined && recording.speakerId !== filter.speakerId) return false;
      return true;
    });
  },

  async getRecording(recordingId) {
    return resolve(recordingId);
  },

  async registerUpload(recording) {
    registerUpload(recording);
    return recording;
  },

  async releaseUpload(recordingId) {
    releaseUpload(recordingId);
  },

  async listUploads() {
    return listUploads();
  },
};

export function addMetadataRecording(recording: AudioRecording): void {
  mutateState((draft) => {
    draft.recordings.push(recording);
  });
}

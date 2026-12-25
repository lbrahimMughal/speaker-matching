import { DEMO_MODE } from "@/config/demo";
import type { SpeakerMatchingBundle } from "./contracts";
import { fastApiServices } from "./api/fastapi";
import { mockEnrollmentService } from "./mock/enrollment";
import { mockRecordingService } from "./mock/recordings";
import {
  mockEmbeddingService,
  mockPreprocessingService,
  mockQualityService,
} from "./mock/analysis";
import { mockMatchingService } from "./mock/matching";
import { mockHistoryService } from "./mock/history";
import { mockReportService } from "./mock/reports";
import { mockSettingsService } from "./mock/settings";
import { mockJobService } from "./mock/jobs";

export const mockServices: SpeakerMatchingBundle = {
  enrollment: mockEnrollmentService,
  recordings: mockRecordingService,
  preprocessing: mockPreprocessingService,
  quality: mockQualityService,
  embeddings: mockEmbeddingService,
  matching: mockMatchingService,
  history: mockHistoryService,
  reports: mockReportService,
  settings: mockSettingsService,
  jobs: mockJobService,
};

export const services: SpeakerMatchingBundle = DEMO_MODE ? mockServices : fastApiServices;

export function isDemoMode(): boolean {
  return DEMO_MODE;
}

export * from "./contracts";

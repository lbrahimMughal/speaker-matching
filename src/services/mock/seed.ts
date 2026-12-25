import { FIXTURE_RECORDINGS, FIXTURE_SPEAKERS } from "@/mocks";
import { DEFAULT_SETTINGS } from "@/config/demo";
import type { HistoryEntry, IdentificationResult, VerificationResult } from "@/types";
import {
  buildIdentificationResult,
  buildVerificationResult,
  identificationHistoryEntry,
  verificationHistoryEntry,
} from "./builders";

function recording(id: string) {
  const found = FIXTURE_RECORDINGS.find((item) => item.recordingId === id);
  if (!found) throw new Error(`Seed recording ${id} is missing.`);
  return found;
}

export interface SeedResults {
  verifications: VerificationResult[];
  identifications: IdentificationResult[];
  history: HistoryEntry[];
}

export function createSeedResults(): SeedResults {
  const settings = DEFAULT_SETTINGS;

  const seeded = [
    buildVerificationResult({
      reference: recording("rec_alex_ref_01"),
      query: recording("rec_alex_qry_01"),
      settings,
      jobId: "job_seed_sc01",
      timestamp: "2026-10-01T10:12:00.000Z",
    }),
    buildVerificationResult({
      reference: recording("rec_alex_ref_01"),
      query: recording("rec_jordan_qry_01"),
      settings,
      jobId: "job_seed_sc02",
      timestamp: "2026-10-02T14:35:00.000Z",
    }),
    buildVerificationResult({
      reference: recording("rec_alex_ref_01"),
      query: recording("rec_alex_qry_short"),
      settings,
      jobId: "job_seed_sc04",
      timestamp: "2026-10-03T09:05:00.000Z",
    }),
  ];

  const identification = buildIdentificationResult({
    query: recording("rec_casey_qry_01"),
    speakers: FIXTURE_SPEAKERS,
    settings,
    jobId: "job_seed_sc03",
    timestamp: "2026-10-03T16:20:00.000Z",
  });

  const history = [
    identificationHistoryEntry(identification, "job_seed_sc03"),
    ...seeded
      .slice()
      .reverse()
      .map((result) =>
        verificationHistoryEntry(result, `job_seed_${result.scenarioId?.toLowerCase() ?? "x"}`),
      ),
  ].sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  return {
    verifications: seeded,
    identifications: [identification],
    history,
  };
}

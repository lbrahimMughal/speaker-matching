import { beforeEach, describe, expect, it } from "vitest";
import { services } from "@/services";
import { resetState } from "@/services/mock/store";

beforeEach(() => {
  resetState();
});

describe("history", () => {
  it("seeds a small walkthrough history", async () => {
    const entries = await services.history.listHistory({});
    expect(entries).toHaveLength(4);
    expect(entries.map((entry) => entry.type).sort()).toEqual([
      "identification",
      "verification",
      "verification",
      "verification",
    ]);
    expect(entries.every((entry) => entry.simulated)).toBe(true);
  });

  it("filters by type, decision and free text", async () => {
    const verifications = await services.history.listHistory({ type: "verification" });
    expect(verifications).toHaveLength(3);

    const matches = await services.history.listHistory({ decision: "match" });
    expect(matches).toHaveLength(1);
    expect(matches[0].scenarioId).toBe("SC-01");

    const byScenario = await services.history.listHistory({ query: "SC-04" });
    expect(byScenario).toHaveLength(1);
    expect(byScenario[0].scenarioId).toBe("SC-04");
  });

  it("sorts newest first by default and supports similarity ordering", async () => {
    const newest = await services.history.listHistory({});
    const timestamps = newest.map((entry) => entry.timestamp);
    expect([...timestamps].sort((a, b) => b.localeCompare(a))).toEqual(timestamps);

    const ascending = await services.history.listHistory({ sort: "timestamp_asc" });
    expect(ascending[0].scenarioId).toBe("SC-01");

    const bySimilarity = await services.history.listHistory({ sort: "similarity_desc" });
    const similarities = bySimilarity.map((entry) => entry.similarity ?? -1);
    expect([...similarities].sort((a, b) => b - a)).toEqual(similarities);
    expect(bySimilarity[0].similarity).toBeCloseTo(0.912, 3);
  });

  it("resets demonstration data back to the seeded state", async () => {
    await services.matching.verifySpeakers({
      referenceRecordingId: "rec_alex_ref_01",
      queryRecordingId: "rec_alex_qry_02",
    });
    expect((await services.history.listHistory({})).length).toBeGreaterThan(4);

    await services.history.resetDemoData();
    expect(await services.history.listHistory({})).toHaveLength(4);
    expect(await services.enrollment.listSpeakers()).toHaveLength(3);
    expect(await services.reports.listReports()).toHaveLength(0);
  });
});

describe("reports", () => {
  it("builds, renders and deletes a verification report", async () => {
    const result = await services.matching.verifySpeakers({
      referenceRecordingId: "rec_alex_ref_01",
      queryRecordingId: "rec_alex_qry_01",
    });

    const report = await services.reports.buildReport("verification", result.comparisonId);
    expect(report.kind).toBe("verification");
    expect(report.filename).toContain("verification");

    const html = await services.reports.renderReport(report.reportId);
    expect(html).toContain("SIMULATED DEMONSTRATION OUTPUT");
    expect(html).toContain("Speaker Verification Demonstration Report");
    expect(html).toContain("0.912");
    expect(html).toContain("not the probability");

    const listed = await services.reports.listReports();
    expect(listed.map((item) => item.reportId)).toContain(report.reportId);

    await services.reports.deleteReport(report.reportId);
    expect(await services.reports.listReports()).toHaveLength(0);
  });

  it("renders an identification report with the ranked candidates", async () => {
    const result = await services.matching.identifySpeaker({
      queryRecordingId: "rec_casey_qry_01",
    });
    const report = await services.reports.buildReport("identification", result.identificationId);
    const html = await services.reports.renderReport(report.reportId);

    expect(html).toContain("Speaker Identification Demonstration Report");
    expect(html).toContain("No Acceptable Match");
    expect(html).toContain("0.481");
  });

  it("refuses to build a report for an unknown result", async () => {
    await expect(
      services.reports.buildReport("verification", "cmp_missing"),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("settings", () => {
  it("persists threshold changes and restores defaults", async () => {
    const updated = await services.settings.updateSettings({
      thresholds: { verificationMatch: 0.62, identificationAccept: 0.58 },
      processing: { stageDelayMs: 500 },
    });

    expect(updated.thresholds.verificationMatch).toBeCloseTo(0.62, 5);
    expect(updated.thresholds.identificationAccept).toBeCloseTo(0.58, 5);
    expect(updated.processing.stageDelayMs).toBe(500);

    const reset = await services.settings.resetSettings();
    expect(reset.thresholds.verificationMatch).toBe(0.75);
    expect(reset.thresholds.identificationAccept).toBe(0.72);
    expect(reset.processing.stageDelayMs).toBe(360);
  });

  it("clamps out-of-range thresholds", async () => {
    const updated = await services.settings.updateSettings({
      thresholds: { verificationMatch: 42 },
    });
    expect(updated.thresholds.verificationMatch).toBeLessThanOrEqual(0.999);
  });

  it("keeps demo mode enabled regardless of patches", async () => {
    const updated = await services.settings.updateSettings({ thresholds: { verificationMatch: 0.5 } });
    expect(updated.demoMode).toBe(true);
  });
});

describe("preprocessing metadata", () => {
  it("describes normalization for a fixture recording", async () => {
    const recording = await services.recordings.getRecording("rec_alex_ref_01");
    const plan = services.preprocessing.describeNormalization(recording);

    expect(plan.fromSampleRate).toBe(recording.sampleRate);
    expect(plan.toSampleRate).toBe(16000);
    expect(plan.fromChannels).toBe(recording.channels);
    expect(plan.toChannels).toBe(1);
  });

  it("validates that both inputs exist", async () => {
    const report = await services.preprocessing.validateInputs({
      referenceRecordingId: "rec_alex_ref_01",
      queryRecordingId: "rec_alex_qry_01",
    });
    expect(report.valid).toBe(true);
  });
});

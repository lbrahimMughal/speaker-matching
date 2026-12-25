import { describe, expect, it } from "vitest";
import {
  DEMO_SCENARIOS,
  SCENARIO_BY_QUERY,
  fixedIdentificationScore,
  fixedPairScore,
} from "@/mocks/scenarios";
import { DEFAULT_SETTINGS } from "@/config/demo";

describe("demonstration scenarios", () => {
  it("covers the six documented walkthrough scenarios", () => {
    expect(DEMO_SCENARIOS.map((scenario) => scenario.scenarioId)).toEqual([
      "SC-01",
      "SC-02",
      "SC-03",
      "SC-04",
      "SC-05",
      "SC-06",
    ]);
  });

  it("keeps every fixed pair score deterministic", () => {
    expect(fixedPairScore("rec_alex_ref_01", "rec_alex_qry_01")).toBe(0.912);
    expect(fixedPairScore("rec_alex_qry_01", "rec_alex_ref_01")).toBe(0.912);
    expect(fixedPairScore("rec_alex_ref_01", "rec_jordan_qry_01")).toBe(0.271);
    expect(fixedPairScore("rec_alex_ref_01", "rec_alex_qry_short")).toBe(0.804);
    expect(fixedPairScore("rec_alex_ref_01", "rec_alex_qry_noisy")).toBe(0.791);
    expect(fixedPairScore("rec_alex_ref_03", "rec_alex_qry_02")).toBeUndefined();
  });

  it("keeps identification scores deterministic", () => {
    expect(fixedIdentificationScore("rec_casey_qry_01", "spk_alex")).toBe(0.481);
    expect(fixedIdentificationScore("rec_casey_qry_01", "spk_taylor")).toBe(0.467);
    expect(fixedIdentificationScore("rec_casey_qry_01", "spk_jordan")).toBe(0.442);
    expect(fixedIdentificationScore("rec_casey_qry_01", "spk_unknown")).toBeUndefined();
  });

  it("aligns pair and identification scores for the same recordings", () => {
    expect(fixedPairScore("rec_alex_ref_01", "rec_alex_qry_01")).toBe(
      fixedIdentificationScore("rec_alex_qry_01", "spk_alex"),
    );
    expect(fixedPairScore("rec_alex_ref_01", "rec_jordan_qry_01")).toBe(
      fixedIdentificationScore("rec_jordan_qry_01", "spk_alex"),
    );
  });

  it("maps each query recording to its scenario", () => {
    expect(SCENARIO_BY_QUERY["rec_alex_qry_01"]?.scenarioId).toBe("SC-01");
    expect(SCENARIO_BY_QUERY["rec_casey_qry_01"]?.scenarioId).toBe("SC-03");
    expect(SCENARIO_BY_QUERY["rec_legacy_wma"]?.scenarioId).toBe("SC-06");
  });

  it("keeps scenario expectations consistent with the default thresholds", () => {
    const { verificationMatch, identificationAccept } = DEFAULT_SETTINGS.thresholds;
    expect(0.912).toBeGreaterThanOrEqual(verificationMatch);
    expect(0.271).toBeLessThan(verificationMatch);
    expect(fixedIdentificationScore("rec_casey_qry_01", "spk_alex")!).toBeLessThan(
      identificationAccept,
    );
  });
});

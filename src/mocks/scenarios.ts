export type ScenarioKind = "verification" | "identification" | "error";

export interface DemoScenario {
  scenarioId: string;
  kind: ScenarioKind;
  title: string;
  summary: string;
  referenceRecordingId?: string;
  queryRecordingId: string;
  expectedDecision: string;
}

export const DEMO_SCENARIOS: DemoScenario[] = [
  {
    scenarioId: "SC-01",
    kind: "verification",
    title: "Same speaker",
    summary:
      "Two reference-role recordings from Speaker A are compared and score above the configured match threshold.",
    referenceRecordingId: "rec_alex_ref_01",
    queryRecordingId: "rec_alex_qry_01",
    expectedDecision: "match",
  },
  {
    scenarioId: "SC-02",
    kind: "verification",
    title: "Different speakers",
    summary:
      "A reference from Speaker A is compared with a query from Speaker B and scores below the configured match threshold.",
    referenceRecordingId: "rec_alex_ref_01",
    queryRecordingId: "rec_jordan_qry_01",
    expectedDecision: "non_match",
  },
  {
    scenarioId: "SC-03",
    kind: "identification",
    title: "Unseen speaker",
    summary:
      "A query from an unenrolled speaker is compared against the whole enrollment collection and every candidate is rejected.",
    queryRecordingId: "rec_casey_qry_01",
    expectedDecision: "no_acceptable_match",
  },
  {
    scenarioId: "SC-04",
    kind: "verification",
    title: "Insufficient speech",
    summary:
      "A query with only 0.8 s of usable speech fails the quality gate and returns an inconclusive outcome.",
    referenceRecordingId: "rec_alex_ref_01",
    queryRecordingId: "rec_alex_qry_short",
    expectedDecision: "inconclusive",
  },
  {
    scenarioId: "SC-05",
    kind: "verification",
    title: "Poor-quality recording",
    summary:
      "A clipped, noisy query fails the quality gate and returns an inconclusive outcome.",
    referenceRecordingId: "rec_alex_ref_01",
    queryRecordingId: "rec_alex_qry_noisy",
    expectedDecision: "inconclusive",
  },
  {
    scenarioId: "SC-06",
    kind: "error",
    title: "Unsupported format",
    summary:
      "A WMA container is rejected during input validation with a controlled unsupported-format error.",
    referenceRecordingId: "rec_alex_ref_01",
    queryRecordingId: "rec_legacy_wma",
    expectedDecision: "error:UNSUPPORTED_FORMAT",
  },
];

export const SCENARIO_BY_QUERY: Record<string, DemoScenario> = Object.fromEntries(
  DEMO_SCENARIOS.map((s) => [s.queryRecordingId, s]),
);

const PAIR_SCORES: Record<string, number> = {
  "rec_alex_ref_01|rec_alex_qry_01": 0.912,
  "rec_alex_ref_01|rec_alex_qry_short": 0.804,
  "rec_alex_ref_01|rec_alex_qry_noisy": 0.791,
  "rec_alex_ref_01|rec_jordan_qry_01": 0.271,
  "rec_alex_ref_01|rec_alex_qry_02": 0.874,
  "rec_jordan_ref_01|rec_taylor_qry_01": 0.308,
  "rec_taylor_ref_01|rec_casey_qry_01": 0.467,
  "rec_alex_ref_01|rec_casey_qry_01": 0.481,
  "rec_jordan_ref_01|rec_casey_qry_01": 0.442,
};

function pairKey(a: string, b: string): string {
  return [a, b].sort().join("|");
}

const PAIR_LOOKUP: Record<string, number> = Object.fromEntries(
  Object.entries(PAIR_SCORES).flatMap(([key, score]) => {
    const [a, b] = key.split("|");
    return [
      [key, score],
      [pairKey(b, a), score],
    ];
  }),
);

export function fixedPairScore(a: string, b: string): number | undefined {
  return PAIR_LOOKUP[pairKey(a, b)];
}

const IDENTIFICATION_SCORES: Record<string, Record<string, number>> = {
  rec_casey_qry_01: { spk_alex: 0.481, spk_jordan: 0.442, spk_taylor: 0.467 },
  rec_alex_qry_01: { spk_alex: 0.912, spk_jordan: 0.264, spk_taylor: 0.289 },
  rec_alex_qry_02: { spk_alex: 0.874, spk_jordan: 0.301, spk_taylor: 0.276 },
  rec_jordan_qry_01: { spk_alex: 0.271, spk_jordan: 0.903, spk_taylor: 0.318 },
  rec_taylor_qry_01: { spk_alex: 0.296, spk_jordan: 0.334, spk_taylor: 0.887 },
  rec_alex_qry_short: { spk_alex: 0.804, spk_jordan: 0.312, spk_taylor: 0.298 },
  rec_alex_qry_noisy: { spk_alex: 0.791, spk_jordan: 0.402, spk_taylor: 0.387 },
};

export function fixedIdentificationScore(
  queryRecordingId: string,
  speakerId: string,
): number | undefined {
  return IDENTIFICATION_SCORES[queryRecordingId]?.[speakerId];
}

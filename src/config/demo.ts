import type { AppSettings } from "@/types";

export const DEMO_MODE: boolean =
  (process.env.NEXT_PUBLIC_DEMO_MODE ?? "true") !== "false";

export const APP_NAME = "Speaker Matching";

export const DEFAULT_SETTINGS: AppSettings = {
  demoMode: DEMO_MODE,
  model: {
    name: "ecapa-tdnn-demo",
    version: "0.0.0-simulated",
    framework: "simulated (no neural inference)",
    note: "Prototype placeholder. Production uses SpeechBrain ECAPA-TDNN.",
  },
  thresholds: {
    verificationMatch: 0.75,
    identificationAccept: 0.72,
  },
  processing: {
    stageDelayMs: 360,
    normalizeSampleRate: 16000,
    normalizeChannels: 1,
    vadMinSpeechSec: 1.5,
  },
  audio: {
    accepted: ["wav", "mp3", "flac", "ogg", "m4a", "webm"],
    targetSampleRate: 16000,
    targetChannels: 1,
  },
  retention: {
    localStorageKeys: ["sm:v1:state"],
    storesBiometricAudio: false,
    storesEmbeddings: false,
    notes: "Only non-sensitive demonstration records are persisted in the browser.",
  },
  updatedAt: new Date(0).toISOString(),
};

export const PIPELINE_STAGES: { key: string; label: string; detail: string }[] = [
  {
    key: "validate",
    label: "Validating audio inputs",
    detail: "Checking formats, presence of fixtures and consent prerequisites.",
  },
  {
    key: "decode",
    label: "Decoding audio",
    detail: "Simulated decode pass for reference and query inputs.",
  },
  {
    key: "normalize",
    label: "Normalizing sample rate and channels",
    detail: "Resample plan to 16 kHz mono (simulated).",
  },
  {
    key: "vad",
    label: "Detecting speech segments",
    detail: "Silero VAD equivalent — simulated segment detection.",
  },
  {
    key: "quality",
    label: "Evaluating audio quality",
    detail: "Speech coverage, noise floor and clipping inspection.",
  },
  {
    key: "embed",
    label: "Extracting simulated speaker embeddings",
    detail: "ECAPA-TDNN equivalent — simulated vector generation.",
  },
  {
    key: "similarity",
    label: "Calculating simulated cosine similarity",
    detail: "Cosine similarity over simulated embedding vectors.",
  },
  {
    key: "threshold",
    label: "Applying the demonstration threshold",
    detail: "Comparing the score against the configured demonstration threshold.",
  },
  {
    key: "decision",
    label: "Determining the outcome",
    detail: "Quality gate first, then threshold decision rule.",
  },
  {
    key: "report",
    label: "Generating the results",
    detail: "Assembling the simulated result record and report payload.",
  },
];

export const IDENTIFICATION_STAGES: { key: string; label: string; detail: string }[] = [
  {
    key: "select",
    label: "Selecting the query",
    detail: "Resolving the selected query recording fixture.",
  },
  {
    key: "validate",
    label: "Validating demonstration quality information",
    detail: "Checking usable speech, noise and clipping gates.",
  },
  {
    key: "embed",
    label: "Extracting the predefined mock embedding reference",
    detail: "Loading the deterministic simulated embedding for the query.",
  },
  {
    key: "compare",
    label: "Comparing against enrolled demonstration speakers",
    detail: "Scoring the query against every enrolled speaker profile.",
  },
  {
    key: "rank",
    label: "Ranking candidates",
    detail: "Sorting candidates by simulated similarity, descending.",
  },
  {
    key: "accept",
    label: "Applying the configured no-match rule",
    detail: "Accepting the top candidate only at or above the acceptance threshold.",
  },
  {
    key: "result",
    label: "Displaying the identification result",
    detail: "Persisting the simulated identification record.",
  },
];

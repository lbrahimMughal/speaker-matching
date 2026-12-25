# API contracts

The UI never talks to an adapter directly: everything goes through `SpeakerMatchingBundle`
(`src/services/contracts.ts`). Both adapters — `services/mock/*` and `services/api/fastapi.ts` —
implement the same bundle, so the FastAPI backend can replace Demo Mode without touching a single
component.

```ts
export interface SpeakerMatchingBundle {
  enrollment: SpeakerEnrollmentService;
  recordings: RecordingService;
  preprocessing: AudioPreprocessingService;
  quality: AudioQualityService;
  embeddings: EmbeddingService;
  matching: SpeakerMatchingService;
  history: HistoryService;
  reports: ReportService;
  settings: SettingsService;
  jobs: JobService;
}
```

## Service interfaces

### `enrollment: SpeakerEnrollmentService`

| Method | Contract |
| --- | --- |
| `listSpeakers()` | all profiles (fixtures + user-created) |
| `getSpeaker(id)` | profile or `NOT_FOUND` |
| `createSpeaker(input)` | `SpeakerProfileInput`; consent granted only when `consentReference` is non-empty |
| `updateSpeaker(id, patch)` | metadata only (`displayName`, `pseudonym`, `notes`) |
| `deleteSpeaker(id)` | cascades: recordings, embeddings, dependent history/results |
| `grantConsent(id, ref)` / `revokeConsent(id)` | consent transitions, `grantedAt` stamp |
| `openSession(id, label)` | new `EnrollmentSession` |
| `addReferenceRecording(id, input)` / `removeReferenceRecording(id, recordingId)` | reference roster; blocked while consent is not granted (`CONSENT_REQUIRED`) |

### `recordings: RecordingService`

`listRecordings(filter?)`, `getRecording(id)`, `registerUpload(recording)`,
`releaseUpload(id)`, `listUploads()`.

In Demo Mode `registerUpload` throws `DEMO_ONLY`: uploads are registered for display only and are
never analysed. `RecordingFilter` supports `designation`, `source`, `speakerId` and free text.

### `preprocessing: AudioPreprocessingService`

- `validateInputs({ referenceRecordingId?, queryRecordingId })` → `ValidationReport`
  `{ valid, message, code?, normalizedSampleRate, normalizedChannels }`. This is what makes
  SC-06 a *controlled* failure: an unsupported container fails validation with
  `code: "UNSUPPORTED_FORMAT"` before any scoring happens.
- `describeNormalization(recording)` → sample-rate/channel conversion description (pure).

### `quality: AudioQualityService`

`assess(recordingId)`, `assessUpload(recordingId)` → `AudioQuality`
(`status`, `usableSpeechSec`, `speechPercent`, `clipping`, `noise`, `rejectionReasons`, `basis`).

`basis` is the honesty marker: `"fixture_metadata"` for seeded recordings,
`"not_measured"` for uploads in Demo Mode.

### `embeddings: EmbeddingService`

`getEmbedding(recordingId)`, `listEmbeddings(speakerId)` → `SpeakerEmbedding`
(`vector: number[] | null`, `extractionStatus`, `model`, `modelVersion`). The demo stores
illustrative vectors only; there is no inference.

### `matching: SpeakerMatchingService`

| Method | Input | Output |
| --- | --- | --- |
| `verifySpeakers` | `{ referenceRecordingId, queryRecordingId, requestId? }` | `VerificationResult` |
| `identifySpeaker` | `{ queryRecordingId, requestId? }` | `IdentificationResult` |
| `getVerificationResult(id)` | | result or `NOT_FOUND` |
| `getIdentificationResult(id)` | | result or `NOT_FOUND` |

```ts
interface VerificationResult {
  comparisonId, referenceRecordingId, queryRecordingId: string;
  similarity: number | null;      // 0..1 simulated cosine similarity
  threshold: number;              // threshold actually applied
  decision: "match" | "non_match" | "inconclusive";
  quality: { reference: AudioQuality; query: AudioQuality };
  qualityGatePassed: boolean;
  explanation: string;            // human-readable reason for the decision
  status: JobStatus;              // "failed" for controlled failures (SC-06)
  model, modelVersion, timestamp, scenarioId?, simulated: true;
}

interface IdentificationResult {
  identificationId, queryRecordingId, collectionVersion: string;
  candidates: IdentificationCandidate[];   // rank 1..N, sorted descending
  acceptanceThreshold: number;
  decision: "identified" | "no_acceptable_match" | "inconclusive";
  acceptedSpeakerId: string | null;
  explanation: string;
  quality: AudioQuality;
  qualityGatePassed: boolean;
  status: JobStatus;
  model, modelVersion, timestamp, scenarioId?, simulated: true;
}
```

`simulated: true` is part of the payload on purpose: a consumer must be able to detect that the
numbers are demonstration values.

### `history: HistoryService`

`listHistory(filter?)`, `getHistoryEntry(entryId)`, `resetDemoData()`, `listAudit()`.

`HistoryEntry` carries `type`, `status`, `decision`, `similarity`, `resultId`, `scenarioId`,
`simulated: true` — enough to reopen a stored result from the history table.

### `reports: ReportService`

`listReports()`, `buildReport(kind, subjectId)`, `renderReport(reportId) → html`,
`deleteReport(reportId)`. `kind` is `ReportKind` (verification / identification / enrollment).
Rendered HTML always contains `SIMULATED DEMONSTRATION OUTPUT` and the disclaimer that similarity
is not a probability.

### `settings: SettingsService`

`getSettings()`, `updateSettings(patch)`, `resetSettings()`.

`AppSettings` groups `model`, `thresholds { verificationMatch, identificationAccept }`,
`processing { stageDelayMs, normalizeSampleRate, normalizeChannels, vadMinSpeechSec }`,
`audio { accepted, targetSampleRate, targetChannels }`, `retention`, `updatedAt`.
Defaults live in `src/config/demo.ts`.

### `jobs: JobService`

`createJob(job)`, `getJob(jobId)`, `listJobs()`. Analysis jobs are session-only in the demo;
`pipeline.ts` drives `status` through `queued → running → succeeded | failed | cancelled`.

## Error handling

All failures are `ServiceError(code, message, details?)` with `name === "ServiceError"`:

| Code | Meaning |
| --- | --- |
| `VALIDATION` | input failed validation (short names, bad pairs, …) |
| `NOT_FOUND` | unknown id |
| `CONSENT_REQUIRED` | operation blocked until consent is granted |
| `CONFLICT` | state conflict (e.g. duplicate consent) |
| `UNSUPPORTED_FORMAT` | container/format outside `audio.accepted` |
| `INSUFFICIENT_SPEECH`, `POOR_QUALITY` | quality gate failures |
| `DEMO_ONLY` | operation intentionally unavailable in Demo Mode (uploads) |
| `BACKEND_NOT_CONFIGURED` | FastAPI adapter used without `NEXT_PUBLIC_API_BASE_URL` |
| `CANCELLED` | the user cancelled a pipeline |

The FastAPI adapter maps `{ "detail": { "code": ..., "message": ... } }` error bodies onto the same
codes, so UI behaviour does not change when the backend arrives.

## REST mapping (`services/api/fastapi.ts`)

| Service method | HTTP |
| --- | --- |
| `verifySpeakers` / `getVerificationResult` | `POST /api/v1/verification`, `GET /api/v1/verification/{id}` |
| `identifySpeaker` / `getIdentificationResult` | `POST /api/v1/identification`, `GET /api/v1/identification/{id}` |
| speakers CRUD | `GET/POST /api/v1/speakers`, `GET/PATCH/DELETE /api/v1/speakers/{id}` |
| consent | `PUT /api/v1/speakers/{id}/consent` |
| reference recordings | `POST /api/v1/speakers/{id}/recordings`, `DELETE …/recordings/{rec}` |
| enrollment sessions | `POST /api/v1/speakers/{id}/sessions` |
| recordings | `GET/POST /api/v1/recordings`, `GET/DELETE /api/v1/recordings/{id}` |
| preprocessing | `POST /api/v1/preprocessing/validate` |
| quality / embeddings | `GET /api/v1/quality/{id}`, `GET /api/v1/embeddings/{id}` |
| history / audit / reset | `GET /api/v1/history`, `GET /api/v1/history/{id}`, `GET /api/v1/audit`, `POST /api/v1/admin/reset` |
| reports | `GET/POST /api/v1/reports`, `GET/DELETE /api/v1/reports/{id}` |
| settings | `GET/PATCH /api/v1/settings` |
| jobs | `GET /api/v1/jobs`, `GET /api/v1/jobs/{id}` |

## Adding a capability

1. Extend the interface in `src/services/contracts.ts`.
2. Implement it in `src/services/mock/*` (deterministic, no I/O) — this is the reference behaviour.
3. Implement it in `src/services/api/fastapi.ts` with the matching endpoint.
4. Add the domain type to `src/types/` if a new payload is needed.
5. Cover it with an integration test under `tests/integration/`.

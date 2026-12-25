# Implementation roadmap

The prototype is deliberately built so the backend can be introduced without rewriting the UI:
`src/services/contracts.ts` is the seam, `services/api/fastapi.ts` already speaks the REST shape,
and `NEXT_PUBLIC_DEMO_MODE` is the switch.

## Phase 0 — Prototype (done)

| Deliverable | State |
| --- | --- |
| Routes: dashboard, comparison (+result), identification (+result), speakers (+profile), recordings, history, reports, settings | complete |
| Deterministic mock adapter, seeded fixtures, scenario shortcuts SC-01…SC-06 | complete |
| Service contracts + FastAPI adapter skeleton, Demo/Backend switch | complete |
| Staged pipeline UI with progress, cancellation and controlled failures | complete |
| Strict TypeScript, ESLint clean, 63 unit/integration tests, 13 Playwright tests | complete |
| Docs: architecture, contracts, mock data, roadmap, README | complete |

Exit criteria for the prototype: `typecheck`, `lint`, `build`, `test`, `test:e2e` all green.

## Phase 1 — Backend foundation

- FastAPI service skeleton, `/api/v1` routers matching `API_ENDPOINTS` in
  `services/api/fastapi.ts`.
- Pydantic models mirroring `src/types/**`; generate a TypeScript client from OpenAPI so contract
  drift is caught by CI instead of by hand.
- Error envelope `{ "detail": { "code": ServiceErrorCode, "message": string, "details"?: object } }`
  with the same code vocabulary as `ServiceError`.
- Config/validation layer for thresholds and accepted formats; the current `AppSettings` shape is
  the starting point.
- Health/readiness endpoints, structured logging, request ids.

Acceptance: `NEXT_PUBLIC_DEMO_MODE=false` + `NEXT_PUBLIC_API_BASE_URL` drives the existing UI against
the backend with no component changes.

## Phase 2 — Storage and enrollment

- Postgres schema: speakers, consent records, sessions, recordings (metadata), embeddings,
  comparisons, identifications, history, reports, audit events, settings.
- Object storage for audio (originals + normalized copies); never expose raw audio to the browser
  outside an authenticated, consented stream.
- Consent as a first-class, enforced state machine: `grant` / `revoke` / cascading `delete`,
  `CONSENT_REQUIRED` errors exactly as the contract declares.
- Migrations, seed scripts equivalent to `services/mock/seed.ts` for staging.

## Phase 3 — Inference pipeline

- Audio intake: format validation (reject unsupported containers with `UNSUPPORTED_FORMAT`),
  normalization to 16 kHz mono, VAD, quality metrics (usable speech, clipping, SNR) → replace
  `basis: "fixture_metadata"` with real measurements.
- Embedding extraction (e.g. ECAPA-TDNN or Resemblyzer), model versioning exposed through
  `AppSettings.model`.
- Similarity: cosine over embeddings; candidate search via vector index (pgvector or a dedicated
  store) for 1:N identification.
- Decision engine ported from `services/mock/scoring.ts`: **gate first, threshold second**, top
  candidate never forced, `explanation` strings preserved so the UI text stays honest.
- Async jobs with per-stage progress mirroring `PIPELINE_STAGES` / `IDENTIFICATION_STAGES`,
  cancellation that guarantees no partial result is persisted.

## Phase 4 — Front-end integration

- Replace mock adapters one bundle entry at a time (settings → enrollment → recordings →
  matching → history → reports), running `npm test` against a contract-test suite at each step.
- Streaming or polling progress (SSE/WebSocket or `GET /jobs/{id}`), reusing `AnalysisJob`.
- Remove `simulated: true` and the Demo Mode copy only when real inference is behind every path;
  until then the notices stay.

## Phase 5 — Security, privacy and compliance

Biometric data is special-category data. Before anything real is processed:

- Authentication/authorization (RBAC: viewer, operator, admin), audit log for every access.
- Encryption in transit and at rest for audio, embeddings and results; strict key management.
- Retention/deletion policy implemented as code (the `retention` block in `AppSettings` is the
  placeholder), including right-to-erasure that removes embeddings and derived results.
- Threat model and DPIA; document the lawful basis and consent wording.
- Rate limiting, input validation, upload scanning, sandboxed media conversion (ffmpeg args
  constrained, no shell interpolation).

## Phase 6 — Evaluation and quality

- Datasets and protocols (VoxCeleb-style trials, own internal corpus), metrics: EER, minDCF,
  false-accept/false-reject at operating points.
- Calibrate `verificationMatch` and `identificationAccept` from measured data instead of demo
  defaults; record the calibration in the report output.
- Regression suite: keep the deterministic scenario tests, add golden trials against the backend.
- Monitoring: score distributions, gate-failure rates, latency, model drift, alerting.

## Phase 7 — Operations

- Containerize backend + front end; CI pipeline running `typecheck`, `lint`, `test`, `test:e2e`
  against a seeded backend.
- Observability (traces per job stage), backups, staging environment with anonymized data.
- Load and soak tests for identification over a large enrollment collection.

## Suggested order of first backend slices

1. `settings` + `jobs` (smallest surface, unblocks progress UI).
2. `enrollment` + `recordings` (state machine + storage).
3. `quality` + `preprocessing` (real measurements, keeps the gate honest).
4. `embeddings` + `matching` (the actual product value).
5. `history` + `reports` (derived data, easiest once 1–4 are stable).

Each slice ships with: contract tests, an integration test in `tests/integration/`, and a decision on
which UI notices (Demo Mode, `simulated: true`) may be retired for that flow.

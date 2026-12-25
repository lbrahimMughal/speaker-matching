# Architecture

## Layers

```
src/app/            routes only. Thin wrappers: await params, render a feature page.
src/features/       one folder per product flow (page-level composition + logic).
src/components/     reusable UI: ui/ primitives, layout/, audio/, charts/, shared/.
src/hooks/          react-query hooks, useAnalysisRunner, useMounted, useTheme.
src/services/       the backend boundary: contracts → adapters.
src/mocks/          static fixture data used by the mock adapter and by tests.
src/types/          domain model shared by UI, services and tests.
src/lib/            pure helpers: formatting, audio, report HTML, download.
src/config/demo.ts  demo constants: default settings, pipeline stage definitions.
```

Dependency rule: `app → features → (components | hooks | services) → (types | lib | config)`.
Nothing under `services/` imports React, and nothing under `features/` reaches into another
feature's internals except shared views (for example `IdentificationResultView`).

## The service boundary

`src/services/contracts.ts` declares `SpeakerMatchingBundle`, a group of ten service interfaces
(`enrollment`, `recordings`, `preprocessing`, `quality`, `embeddings`, `matching`, `history`,
`reports`, `settings`, `jobs`). Two implementations satisfy the same bundle:

- `src/services/mock/*` — deterministic in-browser adapter, persisted to `localStorage`.
- `src/services/api/fastapi.ts` — thin `fetch` wrapper against the REST contract.

`src/services/index.ts` picks one from `NEXT_PUBLIC_DEMO_MODE` and exposes the singleton `services`.
Every consumer (hooks, pages, tests) imports `services`, never an adapter directly, so switching to
the real backend is a single environment variable.

Errors always cross the boundary as `ServiceError` with a `code` from `ServiceErrorCode`
(`VALIDATION`, `NOT_FOUND`, `DEMO_ONLY`, `BACKEND_NOT_CONFIGURED`, …), so the UI never parses
message strings to decide what happened.

## State

| Kind | Where | Lifetime |
| --- | --- | --- |
| Server/domain state | `@tanstack/react-query` via `src/hooks/useQueries.ts` | cache; mock writes invalidate + refetch |
| Demo domain state | `localStorage["sm:v1:state"]` (`src/services/mock/store.ts`) | survives reload; `resetDemoData()` clears |
| Uploaded recordings, analysis jobs | in-memory Maps in the mock store | session only, never persisted |
| UI state | local component state (`useState`) | component lifetime |
| Theme | `localStorage["sm:v1:theme"]` + `useSyncExternalStore` | permanent per browser |

`mutateState()` is the single write path for the mock store: it applies a draft mutation, saves to
`localStorage` and notifies React Query subscribers, which is what makes every list on screen update
without manual cache surgery.

## Analysis flow

```
page (handleCompare / handleRun)
  └─ useAnalysisRunner.run(input)                 creates an AnalysisJob, setJob()
       ├─ settings.getSettings()                  stage pacing comes from user settings
       └─ pipeline.runVerificationPipeline|runIdentificationPipeline
            ├─ runStages(): 10 (verification) or 7 (identification) steps
            │    ├─ per-stage onTick → ProcessingPanel progress
            │    ├─ validate stage can fail → job.error + remaining stages "skipped"
            │    └─ isCancelled() → PipelineCancelled (no result is written)
            └─ services.matching.verifySpeakers|identifySpeaker
                 ├─ quality gate → decision rules → result persisted + history entry
                 └─ job.status = succeeded|failed, job.resultId set
  └─ page navigates to /comparison/[id] or renders the result inline
```

Cancellation guarantee: when the user cancels, the pipeline returns before the matching service is
called, so a cancelled job never creates a result or a history entry.

## Decision logic

Implemented once in `src/services/mock/scoring.ts`:

1. **Quality gate** — `evaluateQualityGate` blocks on `insufficient_speech`, `poor`, `unsupported`.
   Any blocking status yields `inconclusive` regardless of similarity (SC-04, SC-05).
2. **Threshold** — `verificationMatch` (default 0.75) for 1:1, `identificationAccept`
   (default 0.72) for 1:N. Identification accepts the top ranked candidate only when it clears the
   threshold, otherwise `no_acceptable_match` (SC-03).
3. **Failures** — unsupported container returns `status: "failed"` with an explanation
   (SC-06); the pipeline records `job.error.code` so the UI can show a controlled failure.

`computeIdentificationScores` returns candidates in fixture order; only `rankCandidates` sorts and
assigns ranks. This keeps ranking policy visible and testable.

## Front-end conventions

- Next.js 16 App Router: `params` is a `Promise` and is awaited in `page.tsx`.
- Server components render the shell; every interactive surface is `"use client"`.
- React 19 + `@tanstack/react-query` v5 (`isLoading`/`isError` naming).
- ESLint enforces the React hooks rules, including `react-hooks/set-state-in-effect` (error):
  effects never set state. `useMounted` and `useTheme` therefore use `useSyncExternalStore`,
  `Dialog` gates rendering on a subscription-backed mounted flag, `AudioPlayer` adjusts progress
  during render, and `SettingsPage` uses nullable override state instead of a synchronising effect.
- Tailwind v4 tokens in `src/app/globals.css` (`@theme inline`, `dark` variant); components use
  semantic tokens (`bg-muted`, `text-destructive`) so the dark theme works everywhere.
- Stable `data-testid` hooks exist for every critical control and are used by the Playwright suite.

## Honesty constraints

These are product rules, not polish: they are enforced in code and covered by tests.

- `registerUpload` throws `ServiceError("DEMO_ONLY")`; uploads are never analysed in Demo Mode.
- Upload quality is `unknown` / `basis: "not_measured"`; fixture quality is
  `basis: "fixture_metadata"`.
- Scores are labelled simulated, never probabilities (`lib/reportHtml.ts` renders
  `SIMULATED DEMONSTRATION OUTPUT` and the phrase "not the probability").
- No audio bytes ship with the app; recordings are metadata, waveforms are seeded fixtures.

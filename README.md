# Speaker Matching

An interactive web prototype for a **Speaker Matching System**. It shows how a product could
verify that two recordings come from the same speaker (1:1), identify an unknown speaker against an
enrolled collection (1:N), enroll speakers with consent, check audio quality, and keep history and
reports.

> **Demo Mode:** everything in this prototype is simulated. Scores are deterministic demonstration
> values. No audio is processed and no voice model runs in the browser. The UI sits in front of a
> future FastAPI backend; the switch is one environment variable.

![Dashboard](docs/screenshots/dashboard.png)

## What you can do

- **Speaker verification (1:1):** compare a query recording with a speaker's reference recordings.
- **Speaker identification (1:N):** search a query recording against the whole enrolled collection
  and get ranked candidates.
- **Enrollment:** create speaker profiles, record consent, open sessions and manage reference
  recordings.
- **Quality gate:** block short, noisy or unsupported audio before any score counts.
- **History and reports:** search past analyses, generate and download demonstration reports.
- **Settings:** change decision thresholds and processing speed in the browser.

| Verification result | Identification result | Speakers |
| --- | --- | --- |
| ![Verification](docs/screenshots/verification-result.png) | ![Identification](docs/screenshots/identification-result.png) | ![Speakers](docs/screenshots/speakers.png) |

## Quick start

Requirements: Node.js 20+ and npm.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open <http://localhost:3000>.

`.env.local` contains:

```bash
NEXT_PUBLIC_DEMO_MODE=true                          # use the built-in mock adapter (default)
# NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000    # future FastAPI backend
```

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / server |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check, strict mode |
| `npm test` | Unit and integration tests (Vitest) |
| `npm run test:e2e` | End-to-end tests (Playwright, builds and serves the app) |

## Demo scenarios

The comparison and identification pages have shortcut buttons for fixed scenarios:

| Scenario | Type | Expected outcome |
| --- | --- | --- |
| SC-01 Same speaker | verification | `match` (0.912 ≥ 0.75) |
| SC-02 Different speakers | verification | `non_match` (0.271) |
| SC-03 Unseen speaker | identification | `no_acceptable_match` (top 0.481 < 0.72) |
| SC-04 Insufficient speech | verification | `inconclusive` — quality gate blocks |
| SC-05 Poor-quality recording | verification | `inconclusive` — quality gate blocks |
| SC-06 Unsupported container | verification | controlled failure `UNSUPPORTED_FORMAT` |

Decision rule: **quality gate first, threshold second**. A blocked recording gives `inconclusive`
no matter the score. Identification never forces a top candidate.

## How it is built

```
src/app         routes (Next.js App Router)
src/features    page-level UI, one folder per flow
src/components  UI kit, layout, audio, charts, shared parts
src/hooks       react-query hooks, analysis runner, theme
src/services    contracts → mock adapter | FastAPI adapter
src/mocks       fixture data (speakers, recordings, scenarios)
src/types       shared domain types
src/lib         formatting, audio helpers, report HTML, download
```

Stack: Next.js 16, React 19, TypeScript (strict), Tailwind CSS v4, TanStack Query v5, Recharts,
Vitest, Playwright.

The UI never talks to an adapter directly. It uses `SpeakerMatchingBundle` in
`src/services/contracts.ts`, and `NEXT_PUBLIC_DEMO_MODE` picks the mock adapter or the FastAPI
adapter.

## Honesty rules in the prototype

These are product rules, enforced in code and covered by tests:

- Uploads are accepted in the UI but never analysed. Demo Mode reports `DEMO_ONLY`.
- Uploaded recordings get `quality.status: "unknown"` and `basis: "not_measured"`.
- Fixture quality values carry `basis: "fixture_metadata"`.
- A score is labelled as a simulated score, never as a probability.
- No audio bytes are in this repository. Recordings are metadata only.

## Documentation

- [Architecture](docs/ARCHITECTURE.md) — layers, state, data flow, design rules
- [API contracts](docs/API_CONTRACTS.md) — service interfaces, error codes, REST mapping
- [Mock data](docs/MOCK_DATA.md) — fixtures and scenarios
- [Implementation roadmap](docs/IMPLEMENTATION_ROADMAP.md) — path from prototype to backend
- [Contributing](CONTRIBUTING.md) — how to set up, report issues and send pull requests
- [Code of conduct](CODE_OF_CONDUCT.md)
- [Security policy](SECURITY.md)

## Contributing

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first. Small fixes and
documentation changes can go straight to a pull request. For larger changes, open an issue first so
we can agree on the direction.

## License

Apache License 2.0. See [LICENSE](LICENSE).

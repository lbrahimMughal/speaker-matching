# Mock data

All demonstration data lives in `src/mocks/` (static fixtures) and is loaded into the mock store by
`src/services/mock/seed.ts`. Nothing in here is real audio: recordings are metadata records with
seeded quality figures, and waveforms are generated peaks.

## Speakers (3 fixtures)

| id | Display name | Pseudonym | References | Consent |
| --- | --- | --- | --- | --- |
| `spk_alex` | Alex Morgan | Speaker A | `rec_alex_ref_01..03` | granted |
| `spk_jordan` | Jordan Lee | Speaker B | `rec_jordan_ref_01..03` | granted |
| `spk_taylor` | Taylor Reed | Speaker C | `rec_taylor_ref_01..02` | granted |

`speakerId` on a recording is `null` for unenrolled material (`rec_casey_qry_01`,
`rec_legacy_wma`), which is what makes SC-03 an *unseen speaker* case.

## Recordings (16 fixtures)

| Recording | Role | Duration | Quality status |
| --- | --- | --- | --- |
| `rec_alex_ref_01/02/03` | reference (Speaker A) | 42.6 / 38.2 / 51.4 s | excellent / good / fair |
| `rec_alex_qry_01` | query (Speaker A) | 12.4 s | good |
| `rec_alex_qry_02` | query (Speaker A) | 18.9 s | good |
| `rec_alex_qry_short` | query (Speaker A) | 6.0 s | **insufficient_speech** (0.8 s usable, 13 %) |
| `rec_alex_qry_noisy` | query (Speaker A) | 15.2 s | **poor** (clipped + noisy) |
| `rec_jordan_ref_01/02/03` | reference (Speaker B) | 44.8 / 36.5 / 47.3 s | excellent / good / good |
| `rec_jordan_qry_01` | query (Speaker B) | 14.7 s | good |
| `rec_taylor_ref_01/02` | reference (Speaker C) | 39.9 / 41.2 s | excellent / good |
| `rec_taylor_qry_01` | query (Speaker C) | 11.8 s | good |
| `rec_casey_qry_01` (`unknown_speaker_clip.wav`) | query, unenrolled | 13.5 s | good |
| `rec_legacy_wma` (`legacy_recording.wma`) | query, WMA container | 31.5 s | **unsupported** |

All fixtures except `rec_legacy_wma` are WAV 16 kHz mono (`rec_legacy_wma` is WMA 22.05 kHz mono,
which is the point of SC-06). Every fixture is `source: "fixture"`, `playable: false` (no audio bytes
ship with the repository) and carries `quality.basis: "fixture_metadata"`.

## Scenarios

`DEMO_SCENARIOS` in `src/mocks/scenarios.ts` drives the shortcut buttons and labels results with
`scenarioId` so a demo run is reproducible and verifiable.

| id | Kind | Reference → Query | Expected |
| --- | --- | --- | --- |
| SC-01 Same speaker | verification | `rec_alex_ref_01` → `rec_alex_qry_01` | `match`, 0.912 |
| SC-02 Different speakers | verification | `rec_alex_ref_01` → `rec_jordan_qry_01` | `non_match`, 0.271 |
| SC-03 Unseen speaker | identification | `rec_casey_qry_01` → all speakers | `no_acceptable_match`, top 0.481 |
| SC-04 Insufficient speech | verification | `rec_alex_ref_01` → `rec_alex_qry_short` | `inconclusive` (gate), score 0.804 |
| SC-05 Poor-quality recording | verification | `rec_alex_ref_01` → `rec_alex_qry_noisy` | `inconclusive` (gate), score 0.791 |
| SC-06 Unsupported format | error | `rec_alex_ref_01` → `rec_legacy_wma` | failed, `UNSUPPORTED_FORMAT` |

## Scores

Two layers, both deterministic:

1. **Fixed pairs** — `PAIR_SCORES` pins the values the walkthrough must show:
   `0.912`, `0.874`, `0.804`, `0.791`, `0.271`, `0.308`, `0.481`, `0.467`, `0.442`.
   `fixedPairScore(a, b)` is symmetric (the key is sorted).
2. **Everything else** — `seededInRange(key, min, max)` derives a stable value from the sorted
   recording ids, inside speaker-aware bands:
   - same speaker: `0.78–0.93`
   - different speakers: `0.16–0.44`
   - unknown/unenrolled speaker: `0.35–0.55`

Identification uses `IDENTIFICATION_SCORES` for known queries, for example:

| Query | `spk_alex` | `spk_jordan` | `spk_taylor` | Top |
| --- | --- | --- | --- | --- |
| `rec_casey_qry_01` | 0.481 | 0.442 | 0.467 | Alex (0.481 < 0.72 → reject all) |
| `rec_alex_qry_01` | 0.912 | 0.264 | 0.289 | Alex → `identified` |
| `rec_alex_qry_02` | 0.874 | 0.301 | 0.276 | Alex → `identified` |
| `rec_jordan_qry_01` | 0.271 | 0.903 | 0.318 | Jordan → `identified` |
| `rec_taylor_qry_01` | 0.296 | 0.334 | 0.887 | Taylor → `identified` |

`computeIdentificationScores` returns candidates in speaker (fixture) order;
`rankCandidates` sorts descending and assigns `rank`. Ranks are therefore data, not insertion order.

## Seeded history (4 entries)

Built once from the fixtures above with fixed ISO timestamps, so the history table, dashboard
"recent activity" and report subjects are populated on first load:

| Timestamp | Type | Scenario | Decision |
| --- | --- | --- | --- |
| 2026-10-01T10:12:00Z | verification | SC-01 | match |
| 2026-10-02T14:35:00Z | verification | SC-02 | non_match |
| 2026-10-03T09:05:00Z | verification | SC-04 | inconclusive |
| 2026-10-03T16:20:00Z | identification | SC-03 | no_acceptable_match |

Each seeded history entry points at a stored result (`cmp_*` / `ident_*`), so "open" works
immediately. Reports are **not** seeded: the user generates them on `/reports`.

## Settings defaults

`DEFAULT_SETTINGS` (`src/config/demo.ts`):

- `model`: `ecapa-tdnn-demo` / `0.0.0-simulated` (explicitly a placeholder name)
- `thresholds`: `verificationMatch 0.75`, `identificationAccept 0.72`
- `processing`: `stageDelayMs 360`, `normalizeSampleRate 16000`, `vadMinSpeechSec` per config
- `audio`: accepted formats list, `targetSampleRate 16000`, mono target
- `retention`: `storesBiometricAudio: false`, `storesEmbeddings: false`, plus the localStorage keys
  the demo actually uses

## Persistence

| Key / store | Contents | Lifetime |
| --- | --- | --- |
| `localStorage["sm:v1:state"]` | speakers, recordings, results, history, reports, settings | permanent per browser |
| `localStorage["sm:v1:theme"]` | `light` / `dark` | permanent per browser |
| upload registry | session-only uploads (Map) | tab session |
| job registry | analysis jobs (Map) | tab session |

`resetDemoData()` (`Reset demo data` in the shell) removes `sm:v1:state`, so the next load re-seeds
fixtures, history and defaults.

## What is deliberately absent

- No audio files, no real embeddings, no ML runtime, no network calls in Demo Mode.
- Uploads cannot be analysed (`ServiceError("DEMO_ONLY")`).
- Upload quality is `unknown` / `"not_measured"` — the demo never invents measurements it did not
  make.

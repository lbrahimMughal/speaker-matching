# Contributing

Thank you for your interest in Speaker Matching. This guide tells you how to set up the project,
report issues and send pull requests.

## Code of conduct

All contributors must follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Set up the project

Requirements: Node.js 20+ and npm.

```bash
git clone https://github.com/lbrahimMughal/speaker-matching.git
cd speaker-matching
npm install
cp .env.example .env.local
npm run dev
```

Open <http://localhost:3000>.

Before you push, run the checks:

```bash
npm run typecheck
npm run lint
npm test
npm run test:e2e   # optional for small changes, needs browsers: npx playwright install chromium
```

All checks must pass. CI runs the same commands.

## Report a bug

Open an issue and include:

- What you did, step by step.
- What you expected to happen.
- What happened instead.
- Your browser and operating system.
- Screenshots, if you can.

## Ask for a feature

Open an issue and describe the problem you want to solve, not only the solution. Tell us which
part of the product it touches: verification, identification, enrollment, quality, history,
reports, settings or docs.

## Send a change

1. Fork the repository and create a branch from `main`:
   `git checkout -b fix/short-name` or `git checkout -b feat/short-name`.
2. Make the change. Keep it small and focused.
3. Add or update tests when you change logic.
4. Run `npm run typecheck`, `npm run lint` and `npm test`.
5. Write a clear commit message, for example `fix: block poor quality audio in identification`.
6. Open a pull request. Describe what changed and why. Link the issue if there is one.

## Project rules

These rules keep the prototype honest and easy to extend:

- **Go through the service boundary.** UI and hooks import `services` from
  `src/services/index.ts`, never a mock or API adapter directly.
- **Keep both adapters in step.** If you change a contract in `src/services/contracts.ts`, update
  `src/services/mock/*` and `src/services/api/fastapi.ts`, and the docs in
  [docs/API_CONTRACTS.md](docs/API_CONTRACTS.md).
- **Errors use error codes.** Throw `ServiceError` with a `ServiceErrorCode`. Do not parse message
  strings.
- **Quality gate first, threshold second.** Keep this order in any matching logic.
- **Do not fake real inference.** Demo Mode must stay clearly labelled. Never describe a simulated
  score as a probability.
- **No audio files in the repository.** Fixtures are metadata only.
- **Style:** strict TypeScript, no `any`, ESLint clean with zero warnings. Follow the conventions
  in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
- **Next.js 16:** read the guides in `node_modules/next/dist/docs/` before you use a Next.js API.
  Some APIs differ from older versions (for example `params` is a `Promise`).
- **Docs:** if you change behaviour, update the README or the related file in `docs/`.

## Good first tasks

- Improve the copy and accessibility of a page.
- Add a unit test for a scoring or quality gate edge case.
- Improve the report HTML layout in `src/lib/reportHtml.ts`.
- Pick a task from [docs/IMPLEMENTATION_ROADMAP.md](docs/IMPLEMENTATION_ROADMAP.md).

## Licence

By sending a pull request you agree that your work is released under the Apache License 2.0.

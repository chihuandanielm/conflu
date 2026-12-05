# Conflu's own checks

Run these before reading any code: a red check is already a finding, and a green one tells you what you don't need to
re-derive by hand. `scripts/gates.sh` runs them and writes `summary.tsv`. Times are from a run on 2026-12-05.

| Check | Command | Time | Fails the run? | Guards |
|---|---|---|---|---|
| Data | `npm run validate` | about 1 s | exit 1 | ids, refs, vocab enums, https urls, campuses only on Rutgers resources, `paths` real, goal windows and prereq cycles, 3–6 steps, guides, tracks, majors `offeredAt`, requirements |
| Engine tests | `npm test` | about 2 min | exit 1 | the 17 `test/*.test.ts` files listed in `package.json` (a file not listed never runs) |
| One engine test | `node --experimental-strip-types --test test/<name>.test.ts` | seconds | exit 1 | use this while working |
| Types | `npm run typecheck` | about 1 s | exit 1 | `tsc -p tsconfig.json` |
| Simulation | `npm run simulate` | about 7 s | exit 1 on any issue | 808 seeded students (4 per major at every school), rules R1–R34 in `scripts/simulate.ts` |
| Timing text | `npm run audit:timing` | about 2 min | **no**: read the counts | T1–T6 (`scripts/timing-rules.ts`); `test/timing.test.ts` already fails on any hit |
| Skill scan | `node .claude/skills/conflu-audit/scripts/scan.mjs` | about 1 s | no: candidates only | S1–S9 (see `rules.md`) |
| UI tests | `npm run test:ui` | about 5 min | exit 1 | vitest under `src/app`, including `contrast.test.ts` (palette, contrast, fonts, 15px floor, no shadows) |
| One UI test | `npx vitest run src/app/<path>` | seconds | exit 1 | run `npm run fonts` first if `public/fonts/*.ttf` is missing (gitignored) |
| Browser | `npm run e2e -- --trace off` | about 2 min | exit 1 | `e2e/roadmap.spec.ts`: intake to plan, mark done, Courses and Map tabs, PDF download, Newark on a phone at 360px with the Resources tab, landing and How it works, frame budget at 4x CPU. The flows (not the frame test) fail on any CSP violation or off-site request. It builds `dist/` and serves on port 4321, reusing a server already there |
| Lead time | `npm run audit:lead-time` | 40 min to 2 h | **no**: read L1–L8 counts | 798,720 plans; run in the background |
| Links | `npm run check-links` | long, needs internet | exit 1 on broken | writes `verification` into `data/resources`; don't run it in an audit unless asked, it edits data |

## Looking at the site yourself

Use your own build folder and port so you never collide with e2e:
`npx vite build --outDir <audit>/dist --emptyOutDir`, then `npx vite preview --outDir <audit>/dist --port 4400 --strictPort`
(run it in the background), and drive `http://localhost:4400/` with Playwright. Playwright's Chromium is at
`/opt/pw-browsers` (`PLAYWRIGHT_BROWSERS_PATH` is set); don't install another. Screenshots go in the audit folder.

## CI

- `.github/workflows/ci.yml`, every push and PR: validate, test, simulate, test:ui, build, then e2e.
- `pages.yml`, push to main: validate, test, build, deploy. It does not wait for `ci.yml`.
- `check-links.yml`, Mondays, every push touching `data/**` or the checker, and by hand: runs the link check and
  commits the results as "Update link check results". Expect these commits on your branch: merge them, re-run the
  gates, and don't force-push over them.

## Environment

- `src/app/pdf/pdf.test.tsx` needs `pdftotext` (poppler-utils); without it the test passes without checking.
- GitHub: only `gh api` (REST) works here; `gh pr` and other porcelain commands fail. Open a PR with
  `gh api repos/{owner}/{repo}/pulls -f title=... -f head=... -f base=main -F body=@file`.
- Probe scripts and screenshots go in the session scratchpad, never in the repo.

## The stored plans (baseline)

`test/campus.test.ts` compares 780 New Brunswick plans with `test/fixtures/nb-plans-baseline.json`, with every link
pinned to checked, and requires the fixture's `engineVersion` to equal `ENGINE_VERSION`. So:
- any `ENGINE_VERSION` bump needs a re-record, even when no plan changes;
- when planning changes on purpose, compare first, report how many plans change and why, then re-record with
  `node --experimental-strip-types scripts/nb-baseline.ts`.
Never re-record just to turn a red test green without that explanation.

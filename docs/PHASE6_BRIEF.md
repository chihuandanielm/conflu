# Phase 6 brief: fixes and QA after phase 5

Written at the end of phase 5 (PR 56, engine 0.18.0, data 2026.12.04-1). Work through items 1–5 in order on one branch, one PR.
Item 6 is only done if the owner asks. Follow CLAUDE.md throughout (test first for engine or data changes, ALGORITHM.md,
version bumps, `npm run validate` and `npm test` before each commit).

## How to work (token budget)

- Read only the files an item names. Don't re-read whole data files; use `grep` or a short script.
- While working, run single test files (`node --experimental-strip-types --test test/<file>.test.ts`). Run the full set once
  at the end, slow ones in the background: `npm run validate`, `npm test`, `npm run typecheck`, `npm run test:ui` (about 5 min),
  `npm run simulate`, `npm run audit:timing`, `npm run audit:lead-time` (about 40 min), `npm run e2e -- --trace off`.
- Subagents only for web work (items 4 and 5), with a search cap each; a cheaper model is fine for link checks. Items 1–3
  are done directly.
- If an item looks like it needs much more than its estimate, stop and report instead of continuing.
- Plan changes: compare with the stored baseline before re-recording it (`node --experimental-strip-types scripts/nb-baseline.ts`).
  Report how many of the 780 plans change and why.

## Items

### 1. Identity boost ignores the student's major (engine)

`identityMatch` in `src/engine/engine.ts` (near `availableAt` and `usable`) raises a step when any resource on it matches the
student's identity (first-generation, women, ...) and is at their campus. It doesn't check the major or `paths`, so a
first-generation engineering student gets `n-info-interviews` raised by `sas-first-together-mentorship`, which is for SAS
majors and never shows on that student's card list. Count only resources the student would actually see on that step:
the same major / `paths` / crossover rules `rankResources` uses.

Done when: a test that fails today passes (for example: first-generation, low-income, aerospace-engineering, year 3, at NB
doesn't get a step raised only by an SAS or RBS program); ALGORITHM.md describes the rule; `ENGINE_VERSION` is 0.18.1;
plan changes reviewed and the baseline re-recorded.

### 2. Lead-time audit (`npm run audit:lead-time`)

Last run (data 2026.12.04-1):
- L4, groundwork with or after what it prepares for: `n-career-fair-first` in 2S, 47 plans.
- L5, runs past graduation: `a-personal-statement`, `a-grad-list`, `a-letters`, `f-mock-interview`, `f-elevator-pitch`,
  `f-resume-v1`, all in G1/G2 terms (58,186 plans). These may be intended for students who chose the after-graduation
  horizon; check before changing anything.

Done when: each of the 7 is fixed, or written down in ALGORITHM.md (or the audit's allow list) as intended, with the reason.

### 3. Timing audit (`npm run audit:timing`)

7 findings, all text, not resources:
- T3 (tells a student to do now what belongs to a later year): a notice saying "junior year" shown in years 1–2 (476
  students) and "in junior year" (70); `e-internship-explore` queue reason "sophomore year" in year 1 (94);
  `ap-internship-early` queue title "sophomore year" in year 1 (68 and 26).
- T5 (a month that belongs to a later term): a notice naming "August" in fall terms (96); `e-food-product-competition`
  step 5 "in July" (40). CLAUDE.md: no month names in step, note or why text.

Done when: the audit shows 0, or each remaining one is listed as intended with the reason.

### 4. Links that block automated checks

About 50 resource URLs are marked `blocked` by the link check (`scripts/check-links.mjs`, results stored on each resource).
Open each with a browser-like check or search. Fix the URL, mark the card ended, or confirm it works.

Done when: every blocked link is confirmed, fixed, or marked; the count before and after is in the PR.

### 5. Cards to recheck

- `rutgers-newark-journalism-internship`: a Rutgers–Newark page says the journalism program isn't taking new students.
  Decide: keep with the status note, or mark ended.
- `cientifico-latino-gsmi`: its own page never showed in search; still `unverified`.
- The Rutgers–Newark environmental science research card (in `data/resources/rutgers-newark.json`): its rule (6 credits,
  9–12 hours a week, a Research Day poster) was seen on sister degree pages, not on the page it links to.
- `bain-consulting-kickstart`: third-party trackers say it was canceled for the class of 2029; Bain's page still describes
  it. Check Bain's own page again.

Done when: each is confirmed, fixed, marked ended, or removed (removal also takes it off `data/goals.json`).

### 6. Optional: opportunity steps with 3+ cards (owner decides)

82.4% now, target 90% (`scripts/targets.ts`). The gap is informational interviews, faculty relationships, clubs and early
programs for Camden arts and sciences and some Newark majors. Phase 5 found that most of what is left isn't published
online. Only with the owner's go-ahead.

## Report

End with a table: one row per item, done / partly / not done, and the evidence (test name, audit output, counts).

# Bugs this site has had, and where their cousins hide

Each class below happened at least once (commit ids are from `git log`). A guard exists for the instance that was
found; look for the same root cause somewhere the guard doesn't reach.

| Class | Seen in | Guard now | Where to look for variants |
|---|---|---|---|
| Stored-plans test broken by the nightly link check (verified links rank higher, so cards changed) | c9adea6, ac9c293, a245dcb, 79f226a | `test/campus.test.ts` pins link states | any other test that compares engine output with stored output |
| Time words that don't fit the term (a month passed, "sophomore year" shown in year 1, "junior year" notices) | 3be5082, d729e07, e9a9f2e, 4b2b092 | `test/timing.test.ts` (T1–T6) | text added since: new goals, resource `summary` and `typicalDeadline`, notices, UI strings in `src/app` |
| Lead time: a step placed too late to pay off, groundwork with or after its target, applying while a round is closed | 74b4873, 04195b8, 1055f49, c50bcef, 417d4d2, 4b2b092 | leadtime, rounds and fit tests; simulate R22, R27–R31 | new goals' `window`, `prereqs`, `minTermsLeft`; run `audit:lead-time` |
| Upper-year students shown first-year goals | c88ef98 | engine tests; simulate R1–R3, R13, R17 | experience trimming, transfer students, year 4 summer |
| Current-term calendar crash (year 4 in summer) | 1460a0b | engine test for every day of the year | any date math: term boundaries, `today` near New Year |
| Ranking bonus for blocked or broken links | 9827f4b | engine test | anything that scores resources by `verification` |
| Identity boost from programs the student can't see | 4b2b092 (engine 0.18.1) | `test/engine.test.ts` | any other score that reads resources without the student's major, path and campus filter |
| Validator checked data before loading it, so a check passed vacuously | dec1445 | resource-paths test | any check whose list it iterates could be empty; a check that never fails is suspect |
| Campus or other-school leaks (a New Brunswick office shown at Newark) | 1043df5, ffb33b1 | campus, coverage, tailor tests; simulate R6, R12 | new Rutgers resources' `campuses`; UI lists that don't go through the engine filter |
| Broken or moved links | a353df4, e12687f, 8f10bb6, aeacb2e | weekly link check | `blocked` links (sites that refuse robots) need a person or a search |
| Phone layout: overflow at 360px, 13–14px text, story windows cut off, a check measured before fonts loaded | 1ad9c3c, 5351c2b, 821adc9 | e2e phone tests, ProgressBar and map tests | new components; long Newark/Camden names; 320px width |
| A two-question intake screen with no title crashed | c50bcef | intake model test | intake screens built from data (`data/ui/intake.json`) |
| A test file that never runs (not in the `npm test` list) | 3df2603 | scan S2 | — |

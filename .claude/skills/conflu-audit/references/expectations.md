# Expectation audit: grade what a student sees against what their answers mean

Written 2026-12-09 after a student who answered "Man" was shown the Association for Women in Science under
"Start here". Every check was green and every earlier audit passed it, because the behaviour was intended: engine
0.19.0's principle "identity only adds" kept other groups' programs, labelled "check eligibility". The audits graded
the code against the docs, and the docs held the wrong rule. This method grades the output against the student.

Sources it borrows from (2026-12): the `claude-api` skill's `harness-audit` (a catalog of named patterns, one
question asked of every component, a confidence per finding, each change a hypothesis to measure, read-only until
asked); Anthropic's "Demystifying evals for AI agents" (code graders for deterministic systems, grade the outcome not
the path, tests from real failures, balanced cases, a 0% pass rate usually means a broken test, don't trust a score
until someone reads the details); Claude Code Review (parallel hunters, a separate verification pass to drop false
positives, ranked by severity).

## The one question

Ask it of every item on every screen, for every answer the student gave:

> **Given what this student told us, would they look at this item, in this place, and think the site got them wrong?**

"The docs say it's intended" is not an answer to that question. A rule that fails it is a finding that needs a
decision from the owner (see "Rules that fail the question" below), never a "do not report".

## 1. The answer-meaning catalog

For each intake answer, what it **excludes** (must never show), what it **demotes** (may show, never in a top
slot), and what it must **include**. Build the catalog from `data/intake.json` and the intake help text
(`src/app/intake/copy.ts`), then read every resource field that encodes an audience (`identity`, `majors`, `paths`,
`years`, `campuses`, `scope`, `status`, `verification`, dates in `summary` / `statusNote`).

| Answer | Excludes | Demotes | Includes |
|---|---|---|---|
| Gender: woman / man / non-binary (one answer, so definitive) | programs only for another gender | — | its own gender's programs, marked "for students like you" |
| Gender: another way / prefer not to say | — | gendered programs (never in Start here) | — |
| Citizenship stated | citizen-only (or PR-only) programs it rules out | — | its own (international office, DACA aid) |
| Location outside NJ / outside US | NJ-resident aid | — | — |
| School: another school | Rutgers-only resources | — | national and `findOnCampus` pointers |
| Campus | other campuses' offices | — | its own campus's offices |
| Year and semester | resources for years the student isn't in yet as "now"; first-year-only items for seniors | — | — |
| Path | other paths' steps and resources | — | path resources |
| Major | other majors' resources (unless on the path's own steps) | — | — |
| Multi-select identity box unticked (first-gen, Black, veteran ...) | — (unticked is not "no") | that group's programs (never in Start here, always "check eligibility") | — |
| Experience / credentials ticked | goals already done as new to-dos | — | — |
| Any answer | ended programs, deadlines already past, broken links | — | — |

**Top slots** are held to the strictest rule: Start here, the first card of each type, the first resource on a plan
goal, the PDF's first page. Nothing that is excluded *or* demoted goes there.

## 2. Where to look (every surface that shows a recommendation)

Plan tab cards, the goal drawer, Resources tab (This semester and Whole plan, every filter row), Start here, the
Courses tab, the Map, the PDF, a shared link opened fresh (answers that never go in the link, like gender, must
not leak back in), the Explore page.

## 3. How to run it

1. **Catalog as code.** Turn each row of the table into a code grader over the real data: a function
   `(input, surfaceItems) => violations[]`. Graders check the outcome (what is listed, where), not the engine's path.
2. **Sweep the answer space.** Every single-choice answer fully (gender × citizenship × location × school × year ×
   semester), a seeded sample of paths, majors and multi-select boxes, plus the hardest cases seen in real reports.
   Run every case twice and compare (deterministic, so any difference is a bug: unstable sort, tie-break, date).
3. **Balanced cases.** For every exclusion, a matching case where the item *should* show (a woman sees AWIS). A grader
   that never fires on either side is broken, not passing.
4. **Data consistency.** The engine only knows what the fields say. Read each resource's name and summary for an
   audience the fields don't encode ("Women", "Hispanic", "Veterans", "first-generation", "sophomores", "NJ
   residents", "U.S. citizens", a past deadline). Each hit is a candidate.
5. **Hunters, then verifiers.** One hunter per row group (identity and legal, place and school, time and year, path
   and major, done-already, link health), each writing candidates in `references/verify.md`'s format with the repro
   as a script on real data. Fresh verifiers try to refute each one. Only CONFIRMED findings are fixed.
6. **Fix test-first, as one hypothesis each.** The grader that found it becomes a permanent test
   (`test/answer-meaning.test.ts`), failing first. Measure the sweep before and after; a fix that moves other numbers
   gets those moves explained.

## Rules that fail the question

When a finding is behaviour the docs call intended, quote the rule, show the student-facing result, and put it under
"Needs a decision" with the options. If the owner has already decided (as with gender, 2026-12-09), fix it and
rewrite the rule in docs/ALGORITHM.md so the docs stop defending the old behaviour.

## Do not report

- An unticked multi-select box treated as "maybe": unticked is not "no". Demote, don't exclude.
- A program whose own page says it welcomes everyone, when the resource's fields already say so.
- Anything only a staged, not-yet-merged data file contains.

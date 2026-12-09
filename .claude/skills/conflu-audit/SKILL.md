---
name: conflu-audit
description: Full bug and audit pass on the Conflu career pathway mapper (engine, data, UI, privacy, text, docs, CI), with every finding reproduced and checked by an independent agent before it counts, and test-first fixes when asked. Use this whenever the user asks to audit, bug-hunt, QA, health-check, "find what's broken", review the whole site or a part of it (Newark plans, the drawer, the PDF, resources, links) before a release or after a big phase, or to fix the findings of such an audit, even if they don't say "audit".
---

# Conflu audit

A report the owner can act on beats a long one. Every finding in it has been reproduced and survived an agent whose
job was to refute it; anything else is labelled as unproven. Zero findings is a fine result if you say what you checked.

The repo has strong checks already (references/checks.md). The audit's value is in what they don't reach: the gaps in
references/rules.md, variants of past bugs (references/bug-classes.md), and what a person sees in the browser.

## Modes

- **Audit** (default): find, verify, report. Read-only for the repo.
- **Audit and fix**: only when the user asks for fixes. Fix only CONFIRMED findings, test first, one PR.
- **Scoped**: the user names an area ("the PDF", "Newark", "the drawer"); run steps 1, 2 and 5 for that area only.

Ask nothing if the request is clear; state the defaults you took (mode, scope, base branch `origin/main`).

## Workflow

Copy this checklist into your task list and tick it off.

1. **Set up.** Note `git rev-parse --short HEAD` and the base. Make an audit folder in the session scratchpad
   (`<scratchpad>/audit-<date>/`). Everything the audit writes goes there, never in the repo.
2. **Run the gates.** `bash .claude/skills/conflu-audit/scripts/gates.sh <audit>/gates fast`. Read `summary.tsv`.
   A non-zero exit is a finding (confidence confirmed, source `gates`); read the log tail for the cause. `timing` and
   `scan` exit 0: read their output. Start `full` mode in the background now if the scope includes the UI or a
   release; it takes 40 minutes to 2 hours because of the lead-time audit, and its e2e step uses `dist/` and port
   4321, so nothing else may use them while it runs.
3. **Turn scan output into candidates.** Each `scan.mjs` hit (S1–S9) becomes a candidate with the rule quoted from
   references/rules.md. Drop the ones the "Do not report" list in references/verify.md covers, and say how many you
   dropped and why.
4. **Hunt.** Spawn read-only hunters in parallel, one per area, each with a cap (about 40 tool calls) and told to
   write candidates in the format in references/verify.md, with the "Do not report" list copied in:
   - **engine and data**: invariants in docs/ALGORITHM.md that no test states; variants of the bug classes; data
     that validates but is wrong for students (a Rutgers resource listing a campus it isn't at, a year range that
     can't use it, a goal window that can't be met).
   - **UI and accessibility**: build into the audit folder and serve on port 4400 (commands in references/checks.md,
     "Looking at the site yourself"), then drive it with Playwright at 360, 768 and 1280px, reduced motion on and off:
     keyboard order, visible focus, 48px targets, labels, overflow, on-screen text under 15px (including inline
     styles), what leaves the page on every tab. Screenshots go in the audit folder.
   - **privacy, text and docs**: what leaves the page on every tab and the PDF (not only the e2e pages); inputs asking
     for personal details; banned words and time words in new text; counts in README and ALGORITHM.md against the code.
   - **promises against behaviour** (always, whatever the scope): list what the site tells students it does (intake
     help and `why` text in `src/app/intake/copy.ts` and `data/intake.json`, the Privacy section, footers, the
     principles at the top of docs/ALGORITHM.md) and test each one against the code with a short script on the real
     data. "Answers only add programs" is a claim you can check: compare a plan with and without the answer. A promise
     the code breaks is a finding even when every check is green; scans and tests can't see it.
   - **what the data says about itself**: fields the app ignores, such as a resource with `verification.state`
     `broken` still shown as a normal card, or a dated fact that has passed.
   - **what each answer means** (always): the expectation audit in references/expectations.md. Grade what the
     student sees against what their answers mean, not against the docs: a man shown a women-only program, an
     out-of-state student shown New Jersey aid, a nurse shown the MCAT. Sweep the answer space with its catalog
     (`test/answer-meaning.test.ts`) and add a row for every new answer or tag.
   Small scope: do the hunt yourself instead of spawning.
5. **Verify.** If you can't spawn agents (you are a subagent yourself), do the verifier's steps yourself in a separate
   pass, label every finding "checked by one agent", and say so in the summary. Otherwise hand every candidate to fresh verifier agents (prompt in references/verify.md); batch findings of
   one kind, up to about 10 per agent. They see the findings, not your reasoning. Keep CONFIRMED; move UNSURE to "Needs verification";
   drop REJECTED and count them in the report. If more than half of one hunter's findings are rejected, re-read that
   hunter's area yourself: it may have missed real ones too.
6. **Variants.** For each confirmed finding, grep the repo for the same root cause once. New hits go through step 5.
7. **Fix** (audit-and-fix mode only). For each confirmed finding, most severe first:
   - write a test that fails for the stated reason (run it and see the failure),
   - make the smallest change that turns it green,
   - engine-math or `data/` change (CLAUDE.md): update docs/ALGORITHM.md and bump `ENGINE_VERSION` (and the
     string in `test/draft.test.ts`, then re-record the stored plans, which any version bump requires) or
     `data/version.json`; if plans change, compare first and say how many and why (references/checks.md),
   - after 3 failed attempts on one finding, stop and list it under "Needs a decision".
   A finding needs a design decision (a rule conflicts with another, or the fix changes what students are told) →
   don't fix; ask in the report.
8. **Check the fixes.** A fresh agent with the fix-checker prompt (references/verify.md). Then run the gates again
   (`fast`, plus `test:ui` and `e2e` if UI files changed). `npm run validate` and `npm test` must pass before each
   commit (CLAUDE.md). Merge any "Update link check results" commit the branch picks up; don't force-push.
9. **Report** (template below). Put the full report in the PR body when there is a PR (open it with `gh api`;
   `gh pr` fails here, see references/checks.md), and the summary in chat.

## Report template

```
# Conflu audit, <date>, <head> (base <base>), <mode>, <scope>

## Summary
<2–3 sentences: how many confirmed, how severe, fixed or not.>

## Confirmed findings
| ID | Sev | Where | What is wrong | Rule | Status |
(Status: fixed in <commit> with <test name> / not fixed: why)

## Needs verification
| ID | Where | Claim | What would settle it |

## Needs a decision
| ID | Question for the owner | Options |

## Coverage
- Gates: <each check, exit, time>
- Scan: <hits, dropped and why>
- Hunters: <areas, candidates, confirmed / rejected / unsure>
- Not covered: <what this run didn't reach, e.g. lead-time audit not run, PDF not opened, links that block robots>

→ Next: <one line>
```

## Things that have gone wrong before

- A summary of a past session called "no month names in step text" a CLAUDE.md rule; it isn't in CLAUDE.md. Quote
  rules from the files, not from memory or briefs.
- A pushed commit that skipped `npm test` turned main red: a merged link-check commit had changed a link state.
  Re-run the gates after merging anything into the branch.
- The skill's own first draft cited a focus-ring rule that DESIGN.md contradicts, and its scanner missed JSX text on
  its own line. A cross-check by a fresh agent found both. Treat this skill's tables the same way: if a source file
  says otherwise, the source wins; fix the table.
- A check that iterates over a list can pass because the list is empty. When a check is green, make sure it ran on
  something.
- In this skill's first eval, a run without the skill found a broken promise the skill's run missed: answering any
  identity question hides every non-matching group program, while the intake text and ALGORITHM.md principle 5 say
  identity answers only add. The scan had nothing to say about it. Hunt for meaning, not only for patterns.
- A student who said "man" was shown the Association for Women in Science in Start here. Every check was green and
  the docs called it intended (principle 5, "identity only adds"), and this skill said not to report what the docs
  call intended. Behaviour can follow the docs and still be wrong for the student: ask the question in
  references/expectations.md of every surface, and send a rule that fails it to "Needs a decision".
- Agents reported "done" for work that wasn't done. The diff and the re-run output are the evidence.

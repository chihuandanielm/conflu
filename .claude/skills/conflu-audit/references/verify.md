# Finding format, verifier and fix-checker prompts

## A candidate finding

Write each candidate to `findings.json` in the audit folder as one object:

```json
{
  "id": "F07",
  "area": "data | engine | ui | privacy | text | docs | ci",
  "title": "Short, specific: what is wrong, where",
  "file": "src/app/requirements/DegreeAudit.tsx", "line": 4,
  "evidence": "the exact line(s), quoted",
  "rule": "the rule, quoted, with its source file (references/rules.md), or the wrong behaviour if it is a plain bug",
  "repro": "a command, test or Playwright step that shows it, and what it prints",
  "impact": "what a student sees or loses",
  "severity": "high | medium | low",
  "confidence": "confirmed | likely | needs-verification",
  "source": "gates | scan S5 | hunter-ui | ..."
}
```

Severity: **high** = a student gets a wrong or harmful plan, a crash, a dead end, private data leaves the page, or a
CLAUDE.md rule is broken in what ships. **medium** = misleading text, a wrong card, an accessibility failure on a
main path, a broken link on a main step. **low** = style rules, docs, hygiene.

## Do not report

- Anything a check already reports as passing, unless you show the check is wrong (and how).
- Pre-existing behaviour the docs call intended (ALGORITHM.md "intended", the lead-time audit's allow lists),
  unless it fails the student question in references/expectations.md (a student would look at it and think the site
  got them wrong). Then it is not dropped: it goes under "Needs a decision", quoting the rule that allows it.
- Style preferences that no rule in `rules.md` states.
- Proper names, product names, course titles and quotes from official pages (e.g. a conference called "HR-X Live!",
  a Rutgers course titled "Career Journey", the UX term "journey map", Qualtrics' "Platform Essentials journey").
- The PDF's point sizes (the 15px floor is for the screen), and the window bars' lowercase mono labels (DESIGN.md §7).
- Test files, scripts and fixtures, unless they make a check pass when it shouldn't.
- Speculation. If you can't show it, it is `needs-verification`, with the one thing that would settle it.

## Verifier prompt (fresh agents; findings of one kind batched, up to about 10 per agent)

Give it only the finding objects, not your reasoning. Tools: Read, Grep, Glob, Bash (read-only commands).

> You are checking another agent's audit findings for the Conflu repo at <path>. Your job is to refute them. Assume
> each finding is wrong until you have seen the evidence yourself.
> For each finding: (1) restate the claim in one sentence: what is wrong, where, and what a student would see;
> (2) open the file at the line and quote what is really there; (3) open the cited rule's source file and quote it,
> or say it isn't there; (4) run the repro yourself and quote the output; (5) look for the reason it might be fine:
> a guard upstream, a filter that removes it, a doc that says it is intended (that only moves it to "Needs a decision" if a student would still
> think the site got them wrong), a proper name.
> Verdict: CONFIRMED (you reproduced it and the rule says so), REJECTED (say which step failed), or UNSURE (say
> what would settle it). Never upgrade a finding's severity. Write {id, verdict, quote, rule_quote, repro_output,
> reason} for each to <path>/verdicts.json. Do not edit anything else.

Only CONFIRMED findings are fixed. UNSURE ones go in the report under "Needs verification", with what would settle them.

## Fix-checker prompt (after the fixes, one fresh agent)

> Check fixes made in the Conflu repo at <path>. Read `git diff <base>` and <path>/findings.json. For each fixed
> finding: (1) the test that was added fails on <base> and passes now (run it both ways: `git stash` is not allowed;
> use `git worktree add <tmp> <base>` for the old run); (2) the diff changes only what the finding needs; (3) the
> original repro now shows the problem gone; (4) nothing else in the diff breaks a rule in references/rules.md
> (engine changes: ALGORITHM.md updated and ENGINE_VERSION bumped; data changes: data/version.json bumped).
> Report {id, fixed: yes/no, evidence} to <path>/fixcheck.json. Do not edit the repo.

Don't accept an agent's own "done": the diff and the re-run output are the evidence.

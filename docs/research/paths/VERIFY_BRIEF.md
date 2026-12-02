# Brief for path verifiers

You check work you did not write. Researchers proposed career paths for Conflu, a free planning site for Rutgers students. Their files are in `paths/*.json` (schema in `BRIEF.md`). Your batch is listed in `shortlist-draft.json` under `batches[N]`. Each kept path has `sources`: "file:id" entries. Where there are several, the lead merged them into one path, so verify the combined path.

## For each path, check

1. **Evidence:** open each cited URL (WebFetch). Does it say what the `supports` field claims? Mark each one `ok`, `partial`, `wrong`, or `unreachable`. If unreachable, try one search to confirm the same fact elsewhere.
2. **Two independent sources:** do at least 2 independent, reachable sources show that graduates of the listed majors go into this path? Independent means different organizations. A source that only describes a Rutgers program does not count as evidence of where graduates go.
3. **Facts that will appear on the site:** the entry route, exams, licenses, hours, timing, BLS median pay and growth (year), and recruiter priorities. Confirm or correct each, with a URL.
   - **BLS facts:** bls.gov may refuse automated fetches. O*NET (www.onetonline.org) shows the same BLS wage and outlook figures, so use it.
   - **Rules that have changed:** confirm the current one. Examples: NJ dropped Praxis Core for teachers in 2025; the DPD and dietetic internship now require a master's degree; the PA application uses CASPA.
4. **Majors:** are the typical and crossover majors plausible, and are the bridge skills right?
5. **Overlap:** does the path duplicate an existing path (see `lists.md`) closely enough that it should merge?

Search sparingly. The web-search budget is shared, so prefer fetching the URLs you were given, and use at most about 3 searches per path.

## Output

Write `verify/batch-N.json`, an array of entries like this:

```
{"id": "...", "verdict": "confirm" | "confirm-with-corrections" | "merge-into:<path id>" | "reject",
 "sourceChecks": [{"url": "...", "result": "ok|partial|wrong|unreachable", "note": "..."}],
 "independentSources": <number that hold up>,
 "corrections": [{"field": "...", "was": "...", "now": "...", "url": "..."}],
 "payCheck": "BLS/O*NET figure you confirmed, with year and URL, or 'not confirmed'",
 "notes": "..."}
```

Then write `verify/batch-N.md`, a short table of the same. Be strict: when in doubt, use `confirm-with-corrections` or `reject`, never a soft pass. Do not edit anything in /home/user/conflu.

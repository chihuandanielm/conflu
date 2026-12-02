# Brief for path researchers (Conflu career pathway mapper)

Conflu is a free website for Rutgers students (New Brunswick, Newark, Camden). A student picks their major, year, and a career path ("Where do you want to end up?"), and gets a semester-by-semester plan of concrete steps (goals) with real resources (programs, orgs, events, tools). Read `lists.md` next to this file for the 27 current paths, the 22 current majors, and the 49 majors being added.

## Your job

Find the career paths that graduates of your assigned majors actually go into, and propose the ones the site doesn't cover yet. The owner wants about 60-70 paths in total (27 exist), so across four researchers we need about 35-45 new ones. Propose 10-16 candidates for your area, ranked by how many students they would serve.

A path is one distinct way into a field: its own entry route (degree, license, exam, portfolio, hours) and its own hiring process. Don't propose one path per job title (not "structural engineer" and "transportation engineer" separately: "civil and infrastructure engineering"). Don't propose something an existing path already covers well; if an existing path should be broadened or split instead, say so in `notesForLead`.

Majors don't define students. For every path, also name majors from the WHOLE list (current + new) that can realistically get there with bridge skills (e.g. a psychology student into data analytics with Python, SQL, and a portfolio), and what those bridge skills are.

## Evidence rules (strict)

- Every factual claim needs a source URL you actually opened or saw in search results. Never invent a program, statistic, exam, or URL. If you are not sure, say so in `confidence` and `gaps`.
- Each path needs at least 2 independent sources showing graduates of these majors go there (e.g. BLS Occupational Outlook Handbook "How to become one" page + the NY Fed "Labor Market for Recent College Graduates" by-major table, Census/ACS field-of-degree data, a professional body (ASCE, SOA, AVMA, AND/CDR, NAEA...), Rutgers department "careers" pages, Rutgers/NACE first-destination outcomes, College Scorecard, O*NET).
- LinkedIn and Glassdoor: use only their public pages or published reports (LinkedIn Economic Graph / Career Explorer, Glassdoor salary pages, LinkedIn "Jobs on the Rise"). Do not scrape. Mark them as such.
- Pay and outlook: prefer BLS OOH median pay and projected growth (state the year).
- Recruiter priorities: what hiring managers or admissions committees weigh, from employer surveys, professional bodies, or admissions pages, not blogs, where possible.

## Output (write both files; the lead reads only these)

1. `paths/<area>.json`: an array of objects:
```
{
  "id": "kebab-case-id",
  "name": "Short plain name (like the existing ones)",
  "area": "<your area>",
  "outcome": "job" | "grad-school" | "license",
  "roles": ["entry roles it leads to"],
  "entryRoute": "degree/license/exam/portfolio/hours needed, plainly",
  "collegeMilestones": ["concrete things a student does during college for this path, with timing, e.g. 'pass SOA Exam P by junior year'"],
  "recruiterFocus": "one or two plain sentences: what recruiters/admissions weigh",
  "typicalMajors": ["major names or ids from lists.md"],
  "crossoverMajors": [{"major": "...", "bridge": "skills/steps needed"}],
  "pay": "BLS median, year, and growth outlook, with source",
  "evidence": [{"url": "...", "supports": "what this source shows", "kind": "BLS|NYFed|Census|professional-body|Rutgers|LinkedIn-public|Glassdoor-public|other"}],
  "resourceLeads": ["real programs/orgs/competitions/networks for this path you came across, name + url, for the resource phase"],
  "overlapsWith": ["existing path ids it touches"],
  "confidence": "high|medium|low",
  "gaps": "what you could not confirm"
}
```
2. `paths/<area>.md`: a short plain-English summary table (path, roles, majors, sources count, confidence), then `notesForLead`: suggested changes to existing paths, majors with no good path, anything surprising.

Plain voice, no marketing language. Quality over quantity: a path with weak evidence should be marked low confidence, not padded.

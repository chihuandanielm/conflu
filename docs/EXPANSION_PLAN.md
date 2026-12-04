# Expansion plan: majors, career paths, resources (started 2026-12-02)

The owner's goals: about 71 majors (49 new), about 60–70 career paths (27 now), and 800+ resources (420 now). The resources especially need more networks and programs where students build real projects (AWS Builder Center, IBM SkillsBuild, hackathons, fellowships, national societies). Majors don't define students: any student can pick any path.

## Owner decisions

| Question | Decision |
|---|---|
| Off-major paths | Any path for any major. Paths that usually fit the student's major are listed first. An off-major plan adds **bridge steps** for the skills the major doesn't give and drops steps only a degree program can give. |
| Number of paths | Medium grain, about 60–70 in total, grouped by area in the intake. |
| What counts as a resource | Networks, project-building programs, and events, whether paid or free; company programs; paid programs and fees, with the cost shown; Rutgers student clubs, with a re-check date; and in-person events anywhere in the US. Each one must be real, current, and link-checked. |
| Reviews | One checkpoint per phase. The owner approves the path shortlist before it's built. |

## Team and checks

- **Lead (main session):** writes the briefs, approves or rejects agent output, merges into `data/`, runs every check, opens the PRs.
- **Path researchers (4, by area):** propose paths with entry routes, college milestones, recruiter priorities, typical and crossover majors, and BLS pay. Every path needs 2+ independent sources: BLS OOH, NY Fed by-major, Census ACS, professional bodies, Rutgers or NACE outcomes. LinkedIn and Glassdoor count only through their public pages or reports.
- **Verifiers:** a verifier checks work it didn't write, re-checking every claim and URL. Disagreements go to the lead, and anything unresolved is dropped or marked low confidence.
- **Resource scouts (by kind, not by major):**
  - build events and hackathons
  - cloud, developer, and company programs
  - national societies and their student chapters
  - scholarships and fellowships
  - competitions
  - networking and career-pipeline programs
  - diversity and identity organizations
  - New Jersey and Rutgers programs and clubs

  Scouts write to a staging file. Nothing reaches `data/` until it passes the link checker (`scripts/check-links.mjs`), duplicate removal against existing ids and URLs, a schema check (`npm run validate`), and a verifier's spot check of at least 1 in 5.
- **QA:** builds a plan for every major × path × year × campus, and flags empty plans, steps with no resource, repeats, off-major plans that don't bridge, and resource counts that are way off.

## How the algorithm has to change

1. **Bridge steps (engine change, test-first).** A track gets `bridge`: goal weights applied only when the student's major isn't in `suggestedMajors` (for data analytics: Python, SQL, a portfolio project). Today a goal tagged with certain majors already crosses majors when the path boosts it (`engine.ts`, the goal loop), but its **resources** are still filtered by the student's own major (`rankResources`). So a psychology student on the data path gets "Learn Python" with fewer resources than they should. Fix: a resource also passes when its majors overlap the path's `suggestedMajors`. Goals with `majorRule: "only"` keep their current behaviour.
2. **Path areas.** Each track gets an `area` field. The intake groups the path list by area, with the student's major's paths first, and gets a search box.
3. **Path-specific goals.** New paths need steps the current 112 goals don't have, for example:
   - an SOA exam (actuarial)
   - Praxis and student teaching (teaching)
   - veterinary experience hours (pre-vet)
   - a dietetic internship (dietitian)
   - the FE exam for civil engineering (extend `majors` on the existing goal)
   - a portfolio review (arts)
   - auditions (performing arts)

   Every new goal needs `steps`, `doneWhen`, `why`, timing, and at least one real resource or guide (engine 0.15.0 rule).
4. **800+ resources.**
   - Each step still shows at most 4 cards (`rankResources`).
   - Annual events (hackathons, competitions) carry `season` and `typicalDeadline` so they land in the right semester.
   - Ended programs drop out.
   - Rutgers clubs get a re-check date.
   - Paid programs show the cost.
5. **Tests and versions.**
   - The pinned New Brunswick plans (`test/fixtures/nb-plans-baseline.json`) will change on purpose. Re-pin only after reviewing the diff.
   - Engine changes bump `ENGINE_VERSION`; data changes bump `data/version.json`.
   - ALGORITHM.md is updated with each one.

## Phases and checkpoints

| Phase | Work | Checkpoint |
|---|---|---|
| 0 | Ground rules, briefs, staging format | (this file) |
| 1 | Path discovery and verification: shortlist with evidence (`docs/CAREER_PATHS_RESEARCH.md`) | **Owner approves the shortlist** |
| 2 | Add the majors and their course lists. **Done in data 2026.12.02-2:** 52 majors, Social Work at Newark, 84 new course lists (128 in all) | PR |
| 3 | Add the approved paths, their areas, and path-specific goals (test-first). **Done in data 2026.12.02-3, engine 0.16.0:** 37 paths (65 tracks with "still exploring"), 8 areas, 38 new goals, 107 new resources (527), the changes to existing paths; insurance folded into actuarial and corporate finance. Bridge drafts for phase 4 are in `docs/research/paths/bridges.json` | PR |
| 4 | Engine: bridge steps, resource crossover, path grouping in the intake. **Done in engine 0.17.0, data 2026.12.03-2:** every path has a `bridge`; students from another major get bridge steps, a must-do to map the courses the path needs, and one notice; the path's own steps show resources for its usual majors; the path list is grouped by area with search. Data 2026.12.03-3: "PR, media, and journalism" is renamed "Public relations and communications" now that news journalism is its own path. Data 2026.12.03-4: the milestones the owner approved after phase 3: CompTIA A+ or Network+ (IT and cloud), a documentation sample (technical writing), OSHA 30 as a low-priority option (civil), and Good Clinical Practice folded into the CITI step (clinical research). The AICP Candidate exam and the insurance license were left out as too narrow. No off-major plan with a semester to spare lacks a bridge step (simulate R34) | PR |
| 5 | Resource scouting to 800+, staged, verified, link-checked. **Done in engine 0.18.0, data 2026.12.04-1:** a resource can name the paths it serves (`paths`); 582 new resources (1,108 in all) in two rounds. Round 1: 13 scouts by area plus events, Newark and Camden, how-to guides, and the general steps by major (476). Round 2, aimed at the remaining gaps: Rutgers–Newark departments and clubs, networking and mentoring by field, New Brunswick and Camden majors, performing arts and translation, research PhD and pharma (106). Every new resource was checked by a second agent against search results (random checks found about 1 in 6 with a wrong detail, so all were checked); 12 were rejected and about 300 had a detail corrected (URL, price, years, deadline, eligibility, or summary). SHPEP is marked ended (final cohort summer 2026). Targets (`scripts/targets.ts`, held by `test/targets.test.ts` at the floors below): paths with 15+ resources of their own 64 of 64 (met); opportunity steps with only general cards 6.7% (target under 10%, met); how-to steps with 2+ cards or guides 95.5% (met); events in every area in both semesters (met); opportunity steps with 3+ cards 82.4% (target 90%, floor 80%). The last gap is mostly informational interviews, faculty relationships, clubs and early programs for majors whose departments publish little (Camden arts and sciences, several Newark majors) | PR |
| 6 | QA simulation across every combination, full link check, docs. **Done in engine 0.18.1, data 2026.12.04-3 (PR 57, brief in `docs/PHASE6_BRIEF.md`):** the identity boost counts only programs the student would see on the step; timing audit 7 → 0 (T3 and T5 now held by `test/timing.test.ts`); lead-time audit 0 of 798,720 plans (L5 post-graduation prerequisites and the look-first and target career fairs sharing a term are written down as intended in ALGORITHM.md Step 4); blocked links 58 → 11 (5 moved, 42 confirmed by search); four doubtful cards rechecked and kept with status notes; the stored-plans baseline pins link states so the nightly link check no longer breaks it. Left for a hand check: 11 links that block automated checks (LinkedIn, LeetCode, Kaggle, Bloomberg BMC, IOPP scholarships, SHPE, McNair, Prudential, Public Health AmeriCorps, which a NY page says is sunsetting) | Owner review |

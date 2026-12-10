# Resources plan: "This semester" that is never empty, ranked by value (2026-12-07)

The owner reported that students who pick "This semester" on the Resources tab often see almost nothing under
Programs, Scholarships, Clubs or Research, and that steps from other careers (the Praxis teaching test) show up for
students on unrelated paths such as human resources. This plan records what the audit measured, what changes, and how
each change is held by a test.

## What the audit measured

300 seeded random students (every campus, year, term, citizenship and identity answer, draft and final maps), plus a
sweep of every path × 3 majors × 4 years × 2 dates × draft on and off (2,992 plans).

| Measure | Before |
|---|---|
| Students with Programs, Research, Aid or Orgs empty under This semester | 248 of 300 |
| Students with fewer than 3 scholarships or aid under This semester | 271 of 300, while a median of 20 aid resources fit their major and year |
| Research under This semester | 0 for 205 of 300 |
| Resources tagged for *other* paths shown on the tab | about 180 per student (the tab ignored `paths`) |
| Whole plan list, median | 461 resources, most of them for other paths |
| "Pass the Praxis subject test" on plans for paths that aren't teaching | 1,437 of 2,992 (as a draft-map option) |
| CASPA, VMCAS, genetic counseling applications, entrance-exam prep on job paths | 225–695 each |
| Paths with no research resources of their own | 53 of 65 |
| Paths with no scholarships of their own | 52 of 65 |
| Major × campus pairs with no scholarship for that major | 136 of 202 |

## Why

1. **This semester was too narrow.** It kept only resources attached to this term's planned goals. A term whose goals
   are "write a resume" and "keep your GPA" has no programs, aid or clubs attached, so those groups came up empty
   even though the student could apply to dozens of things now. Ongoing goals and the major's own resources were left
   out (DESIGN.md §7.4b as written).
2. **Two eligibility rules.** The plan's step cards use the engine's rule (path, major, year, campus, citizenship);
   the tab used its own, which skipped `paths` and, for attached resources, the year. So the tab both missed things and
   showed things for other careers.
3. **Steps had no path rule.** A goal open to every major (`majors: null`) could reach any plan through its base
   weight. The draft map fills each term with options from every goal under the threshold, so profession steps
   (Praxis, CASPA, VMCAS) reached every plan.
4. **The data is thin where it matters.** Field-specific scholarships and research programs were never scouted by
   path, so most paths have none of their own.

## What changes

### A. Engine 0.22.0: a step appears only on paths it fits (test first)
- A goal may name the paths it serves (`paths`, like resources since 0.18.0). It is planned, offered as a draft option,
  listed under "When you have more time", or kept as ongoing only for students on one of them. Set on the Praxis step
  (K–12 teaching) and the ORCID research-profile step (the research paths).
- A grad-school step (`gradStep`: entrance exam, letters, personal statement, program list, applications, CASPA, VMCAS,
  genetic counseling Match) is planned only when the path leads to grad school, or the path itself boosts or requires it.
- Test: no plan in the sweep holds a goal whose `paths` excludes the student's path, or a grad-school step on a job
  path that doesn't ask for it.

### B. One eligibility rule for plan and tab
- The engine exports `studentTrack(input, data)` (the student's path, with bridge steps) and
  `fitsStudent(r, input, track, onPathStep)`: for their path when the resource names paths, otherwise for all majors,
  their major, or the path's usual majors on the path's own steps. Campus, legal status and end dates stay in
  `availableAt` and `eligibleFor`. `buildPlan` and the tab both call these, so they can't disagree.
- The tab keeps its own value ranking (section D); the plan's per-goal `rankResources` is unchanged.
- Test: the tab never shows a resource tagged for another path.

### C. "This semester" means "what you can use or apply to now"
- Resources attached to this term's goals (planned and draft options), to ongoing goals, and every resource for the
  student's path, major and year that isn't a how-to guide. "Whole plan" adds the resources for later terms' goals.
- Test: across 300 students, every group that has anything for the student in the whole plan has at least one
  resource under This semester (Programs, Aid, Orgs); none of the 300 has an empty This semester.

### D. Ranked by value, nothing capped
- Every resource gets a value score: tied to this term's must-do or planned step, tied to the student's path, for
  their major, for students like them, at their own campus, open this season, paid or funded, link checked. The tab
  opens with **Start here**: the top picks across types, at least one from each of Programs, Aid, Orgs and Research
  when the student has any, on the "look here first" band. Since the 2026-12-09 audit (owner decisions), Start here
  offers only what the student can start: open to their class year (BL-07); no research opening with under two
  semesters left, and no summer program with no summer before graduation (BL-08, DGI-08); in the aid slot, only aid a
  goal on the plan, the path or the major points to, and no paid role for an international or undocumented student, so
  the slot stays empty when nothing fits (AE07, DGI-06). The full list below keeps them all. A paid role tells an
  international or undocumented student to check work authorization, and says "Needs U.S. work authorization." where
  the program's own description does (AE05). Every group below is sorted by the same score. No cap: the
  full count is always shown and every resource stays reachable.
- Each box says why it is there: "Helps with: (goal)", or "For (path) students", or "For (major) majors".
- Test: the score order puts a resource for the student's path and this term's goal above a general one; Start here
  covers each key group the student has.

### E. Data round 3: scholarships and research by path (staged, verified, link-checked)
- Scouts by area (8), each finding field-specific scholarships (professional societies, foundations, NJ bodies) and
  research programs (NSF REUs by field, national lab and agency programs, Rutgers research offices on every campus).
  Same rules as phase 5: staging file, second-agent verification of every entry, link checker, duplicate removal,
  `npm run validate`. Nothing invented; anything unverified is dropped.
- Target: every path with 3+ scholarships and 3+ research resources it can use (its own or for its majors).

### F. Intake
- "Where do you want to end up?" no longer shows number keys: the list runs past nine and the numbers stopped at 9.

## Result (same 300 seeded students, before → after)

| Measure | Before | After |
|---|---|---|
| Median resources under This semester | 49 | 128 (lowest 65) |
| Students with any of Programs, Aid, Orgs or Research empty | 248 | 27 |
| Programs empty under This semester | 77 | 0 |
| Scholarships and aid empty | 141 | 0 (median 19) |
| Organizations and clubs empty | 56 | 0 |
| Research empty | 205 | 27, all at schools other than Rutgers (no Rutgers student; median 4) |
| Resources for other paths shown | 54,618 (about 180 per student) | 0 |
| Whole plan, median | 461 | 164 |
| Praxis and other paths' steps on plans for other paths | on most plans | none (`test/goal-paths.test.ts`) |

Also found and fixed on the way:
- Profession-only resources tagged "every major" (the Praxis pages, CASPA help, LeetCode-style prep) reached every
  student's list. A resource that belongs to steps now shows on its own only when one of those steps is open to the
  student; one that belongs to no step (an office, a scholarship, a club) still shows by path and major.
- Campus research offices, research grants and showcases were typed directory, grant or event, so they sat under
  Tools, Aid or Programs and the Research group looked empty (41 of 63 sampled Camden students). They are tagged
  `research` and filed under Research.

An independent review of the first version found seven problems, all fixed with a test first:
1. The step rule was too broad: it hid resources whose steps were closed only by timing, so the NJ Governor's
   internship program disappeared for 196 of 300 students. Now only a step closed to the student's path hides it.
2. A resource for a later year could count as "now" through a later term's step. "Now" needs the student's own year.
3. Start here could pick a resource whose link is broken. It skips them.
4. Students still exploring lost the general grad-school steps. `exploring` keeps them; each path's own application
   step (CASPA, DAT, VMCAS and the rest) now names its path, so it reaches no other path's plan or queue.
5. Season and status scores rewarded resources with no dates over open ones. Only offices, clubs and tools count as
   always open; a paused program scores below an active one.
6. The tab told students at other schools about "your campus", and Start here said "right now" under Whole plan.
7. This document and ALGORITHM.md described the rule loosely; both now match the code.

**E is staged, not merged.** Seven scouts found 102 candidate scholarships and research programs. This environment's
network blocks most outside sites and the shared web-search budget ran out, so every candidate rests on search
results alone and none has had the second-agent check phase 5 requires. They stay out of `data/` until a session
can open the pages and verify each one. Paths still thin on their own research or scholarships: most of arts and
media, law and government, environment and agriculture, and finance (investment banking, consulting, banking).

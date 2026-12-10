# Not sure yet? The "find your direction" page (skeleton)

Status: built, 2026-12-05 (data 2026.12.05-5). The skeleton came first, then five simulated-student trials, then the build; the trial findings and what changed are at the end.

## Why it exists

Conflu plans backwards from a goal. A student with no goal gets the "Still exploring" track, which front-loads
exploration inside a full four-year plan. That helps a college student who will build a plan anyway. It does not help
a high schooler, or a first-year who wants to *decide* first. This page is the step before the plan: a short,
structured way to pick a direction, ending at "Build my plan" with that direction.

It is a guide, not a tool. It asks one optional question (where you are now), stores nothing, sends nothing, and every
outside link is a resource from `data/`, like the rest of the site.

## Who it is for

- High school students (juniors and seniors choosing a major or a path).
- College students in year 1 or 2 who haven't picked a goal or major.
- Later-year students who want to switch, or who doubt the path they are on.

## How a visitor gets here

- The landing hero: a quiet text link under "Build my plan": "Not sure what you want to do yet? Find your direction ->".
- A landing section after "How it works" with the same way in.
- The page has its own address (`#explore`), so a counselor can share it.

## The page, top to bottom

1. **Masthead** as on the landing, with "Back to the start".
2. **Hero.** No kicker (removed 2026-12-10). H1: "Not sure yet? Find a *direction.*" ("direction." in verdigris text, no
   band, owner 2026-12-10). One line: "It's not simple to decide what career pathway suits you most, but this guide
   serves to pinpoint what direction best fits you based on online tests, reflection, and guided research." Jump
   links to the plan, the quizzes, the workday and the PDF. "Back to the start" is one underlined run, arrow included.
3. **Where are you now?** Three picks (violet when picked), optional: In high school / Year 1 or 2 of college /
   Later in college, or changing course. No "Optional..." line under the heading (removed 2026-12-10). A pick shows **Start here** (one first move, with the site it names linked straight to it; no pace or total in the box since 2026-12-10) and
   filters the links below. Nothing is saved: the pick lives in the page only.
4. **Six steps to a direction**, numbered rings on a line (the map language of the site), each with a time, what to
   do (worded per stage), its links (sites from `explore.json`, resources from `data/resources`), and a "Done when"
   line with a box to tick. Ticked steps turn verdigris; "n of 6 steps done" counts them. Not saved either.
   1. Take a career quiz (later or switching: start from what you already like, and look it up on My Next Move).
   2. Keep three to five careers that came up more than once or caught your eye.
   3. Watch the workday: a short video for each; a job simulation for the top one or two (college only).
   4. Hear from someone who does it: CareerVillage and an informational-interview guide for everyone; Rutgers alumni
      and career offices for college students, with "Not at Rutgers?" pointing to their own school.
   5. Try a small piece of it: volunteering, a club, a day shadowing, a paid micro-internship (with the CPT/OPT rule);
      CyberStart America for high school.
   6. Pick a direction for now, then build the plan (high school: look for colleges and majors that lead there).
5. **Career Quizzes** (CareerExplorer, the O*NET Interest Profiler, the BigFuture Career Quiz) as cards:
   what it focuses on, what you get, the time, cost and account labels, and "Take the quiz".
6. **See the workday**: five cards (Forage, CareerOneStop videos, the Occupational Outlook Handbook, Career Girls,
   Parker Dewey), then **More places to see the work**, a list whose rows open (height and fade) to show each one's
   focus, what you get, cost and who it's for. With a stage picked, the list shows only what fits.
7. **Take the plan with you**: "Download my direction plan (PDF)", one to two pages (`ExplorePdf.tsx`, tested for
   every stage): Start here, the six steps with boxes and links, lines for a shortlist and "For now, I'm heading
   toward ___ because ___", and the quizzes and workday sites.
8. **Closing panel** (sage green): "Picked a direction?" and "Build my plan", which opens the first question.

## Motion

The page fades in like every screen. Sections and steps fade and rise 12px as they come into view, once; the list's
rows open by height and fade; Start here fades when the stage changes. Opacity and transform only, nothing draws
itself (the landing's painting stays the only animated picture). Reduced motion: everything shows at once.

## Data

`data/explore.json`: the stages, the steps, and the sites (each with `focus`, `what`, `time`, `cost`, `costNote`,
`account`, `stages`, an optional `note`, and a verification). Validated by `scripts/validate.mjs`, tested by
`test/explore.test.ts`, link-checked by `scripts/check-links.mjs`. The engine never reads it.

**Logos.** The cards show each site's name plate (its address in the window bar, its name set large) because the
logo files couldn't be fetched from this build environment. A site gets its real logo by adding a file to
`public/logos/` and its path as `logo` in `explore.json` (the CSP allows only self-hosted images; the test checks the
file exists).

## Trials (five simulated students, on the skeleton)

Maya (high-school junior, phone), Daniel (undeclared first-year at New Brunswick), Priya (biology junior doubting
pre-med), Luis (Newark commuter, 2 hours a week), Wen (F-1 student at Camden). What changed because of them:

- One "Start here" per stage, so nobody faces six steps cold.
- Step 1 asks for one quiz, a second only if there's time; step 2 keeps careers that came up more than once.
- A pace and total per stage (Luis: two hours a week has to be enough).
- Cost and account labels on every site; school-login and paywalled sites say so; CyberStart shows only for high
  school; Rutgers offices never show to high schoolers.
- Parker Dewey carries the CPT/OPT rule (Wen) and is for college students only.
- A switching path (Priya) that starts from what she already likes, not from a quiz.
- Step 4 assumes no contacts: CareerVillage and alumni tools, not "ask someone you know".
- The checklist works on screen without the PDF; phone first.
- No self-drawing line; logos kept as the identity of each site, not decoration.

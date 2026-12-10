# Career Pathway Mapper

A free website that turns a college student's answers into a semester-by-semester career roadmap, with the programs and resources that fit them. It covers Rutgers undergraduates at New Brunswick, Newark, and Camden, in 74 majors (each campus sees only the majors it offers and its own campus offices).

- **The look:** follows `design/DESIGN.md` (Confluence): a navy landing with a painted ASCII landscape that paints itself in, then calm sage screens for the questions and the plan; Barlow Semi Condensed, Quantico and IBM Plex Mono.
- **A short intake:** 8 screens of related questions, goal first and personal questions last (`docs/INTAKE_ORDER.md`). It works by keyboard or touch, saves as you go, and marks any missing answer in color instead of greying out the button.
- **Every goal says what to do:** 3–6 concrete steps you can check off, a "done when" line, and how-to guides, so a plan is a path, not only a list of reasons. The results open on one "Do this now" step, with the place to go linked.
- **A plan sized to your time:** the results open on where you stand (goals, must-dos, and how much of your free hours this semester uses, with a control to change them) and what to do now: one "Do this now" step and this semester's few goals (capped by your free hours), each naming its best places, linked, and "Why this order" with the recruiter sources. Below: where you're headed (your outcome and milestones), what you have, what you need, and "Coming up" with "when you have more time" built in. Four tabs: Plan, Map (the plan as a confluence: every goal a stream that joins one river, plus a skills picture), Resources (every resource as a box with what it is, who it is for, and where to click) and Courses (your major's courses by year from the newest Rutgers catalog, dated and linked). A drawer for each goal has its steps (with the places they name linked), where to go, reasons, and a "Mark as done" button that re-plans around it.
- **Your resources:** every eligible program tied to the plan, plus everything for the student's major and year, with filters.
- **A PDF** with real text, generated in the browser.
- **Private by default:** no accounts, no names, no analytics, no cookies, no third-party requests, no AI. Everything runs in the browser from the JSON data in this repo, and answers stay in `localStorage`.

It's a general trajectory, not a blueprint. **Start with `docs/ALGORITHM.md`** for how plans are built, and `docs/sample-plans.md` for example output.

## Run it

Needs Node 22.6 or newer (CI uses Node 24).

```bash
npm install
```

```bash
npm run dev
```

The dev server prints a local URL. Other commands:

| Command | What it does |
|---|---|
| `npm run build` | Production build into `dist/` (also generates the PDF fonts and type-checks) |
| `npm run serve` | Serves `dist/` locally, compressed, the way GitHub Pages does |
| `npm run validate` | Data integrity: references, vocabularies, UI groupings |
| `npm test` | Engine invariants and link-checker tests (Node's built-in runner) |
| `npm run simulate` | 808 varied students (4 for every major at every school) checked against 34 rules (R1–R34) plus a crash check; CI fails on any issue |
| `npm run test:ui` | Vitest and Testing Library: components, intake, results, the confluence map layout, resources, PDF, contrast |
| `npm run e2e` | Playwright: builds for `/conflu/`, serves it like GitHub Pages, runs the full flow on desktop and phone |
| `npm run samples` | Regenerates `docs/sample-plans.md` |
| `npm run check-links` | Visits every resource URL (needs internet; CI runs it weekly) |

The first `npm run e2e` on a new machine needs a browser: `npx playwright install chromium`.

## Deploy to GitHub Pages

The site is fully static and deploys from `main` with `.github/workflows/pages.yml`. It's published at `https://chihuandanielm.github.io/conflu/`.

One-time setup:
1. In the repository, open **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**. If it's set to "Deploy from a branch", GitHub publishes the unbuilt source files instead.

After that, every push to `main` validates the data, runs the engine tests, builds with `BASE_PATH=/conflu/` (the repository path), and publishes `dist/`. You can also run the workflow by hand from the Actions tab.

**Security on GitHub Pages:** GitHub Pages can't send custom response headers, so the Content-Security-Policy ships in `index.html` as a `<meta>` tag, added to production builds by `vite.config.ts`.
- **What the policy allows:** `default-src 'self'`, so nothing loads from another site. The only extras are for the PDF library's WebAssembly layout engine: `'wasm-unsafe-eval'` (compiling WebAssembly, not JavaScript eval) and `connect-src data:` (reading that module).
- **Referrer policy:** a `<meta name="referrer" content="no-referrer">` tag covers it.
- **Not possible on GitHub Pages:** blocking other sites from framing the page, a Permissions-Policy, and custom caching. The site uses no camera, microphone, or location anyway.
- **Tested:** the end-to-end test runs under the meta-tag policy and fails if it stops blocking an injected script, if anything violates it, or if any request leaves the site.

To use a custom domain, set it under **Settings → Pages** and change `BASE_PATH` in the workflow to `/`.

## Site layout

```
src/engine/            planning engine: pure, deterministic, no DOM (see docs/ALGORITHM.md)
src/app/
  data/                builds the engine's Dataset from the JSON in the browser
  intake/              grouped question screens, review screen, model (steps, branching, relevance ranking)
  landing/             the landing page and its painted ASCII scene (scene.ts)
  map/                 the confluence map: a pure layout function, and its drawing on the page
  results/             results page and tabs, this semester, notices, coming up, goal drawer, skills picture
  resources/           "Your resources" tab: tailoring (reuses the engine's eligibility), filters, cards
  pdf/                 PDF document and download (lazy-loaded on click)
  state/               localStorage, saved plan and re-planning, share links
data/ui/               UI-only data: question copy, the experience step (groups, search words, follow-ups, per-major suggestions), identity labels, resource groups
scripts/               validate, check-links, woff-to-ttf (PDF fonts), serve (local GitHub Pages stand-in), sample plans
test/                  engine and link-checker tests
e2e/                   Playwright end-to-end tests
```

Saved state lives only in the browser: `cpm.intake.v1` (answers in progress), `cpm.plan.v1` (answers, check-offs, last placements, engine and data versions), and `cpm.steps.v1` (ticked steps). A share link puts the answers in the URL hash, which browsers never send to a server. It never includes identity or citizenship answers.

## The data

- **1,106 resources** (409 of them named for the career paths they serve, every one added in phase 5 checked by search; including how-to guides tagged by year and 8 gender-related programs) for 74 majors across three Rutgers campuses: each campus's offices, labs, and programs (tagged with the `campuses` that can use them); NJ state aid and employers; national fellowships, internships, scholarships, professional societies, certifications, access programs; and professional-presence tools.
- **154 career goals** and **64 career paths** (including Packaging Engineering) in 8 areas, plus "still exploring", that the engine turns into a semester-by-semester roadmap. Any major can pick any path: from outside a path's usual majors, the plan adds bridge steps.

## Why JSON files

The site is a static TypeScript app with no server, so the data ships as JSON next to the code:

- The site imports it directly, with types in `src/types.ts`.
- Every change shows up as a readable diff in GitHub, so you can review edits.
- `scripts/validate.mjs` rejects bad entries (unknown majors, typos in tags, missing fields) before they reach the site.
- The fields map one-to-one to database tables if you later move to SQLite or Supabase.

## Data files

```
data/
  campuses.json      the three Rutgers campuses and the intake value for each
  majors.json        74 majors with CIP codes (for joining to O*NET occupations); offeredAt lists the campuses and program pages
  goals.json         154 milestones: competencies, weights, hours, time windows, prerequisites, linked resources, steps, done-when, guides
  tracks.json        65 career paths, each with an area: per-goal weight boosts, must-do gates, suppressed goals, timing overrides
  intake.json        intake questions and which goals each answer marks done
  skill-relevance.json  which skills the intake shows first per path and major, from O*NET 31.0 with BLS citations (docs/research/skills-by-path.md)
  vocab.json         allowed values for type, scope, status, years, pay, season, identity
  version.json       data version stamped into every plan
  resources/
    professional-presence.json                35  LinkedIn, GitHub, open source, portfolios, practice platforms
    rutgers-new-brunswick.json                134  NB offices, programs, labs, centers, student media (plus a few open to all campuses)
    rutgers-newark.json                       63  Newark career, research, honors, clubs, EOF, McNair, TRIO, writing, aid
    rutgers-camden.json                       42  Camden career, research, honors, EOF, TRIO, Bridging the Gap, media
    new-jersey.json                           19  EOF, TAG, Garden State Guarantee, NJ employers
    national-access.json                      72  identity, income, first-gen, disability, undocumented, transfer
    national-fellowships-research-federal.json 28  Goldwater, Truman, REUs, NIH, Pathways, service corps
    majors-tech-engineering.json              20
    majors-health-life.json                   26
    majors-business.json                      21
    majors-social-communication.json          18
    national-gender.json                       8  women in medicine, law, cybersecurity, science, supply chain, federal law enforcement; men in nursing; LGBTQ+ in tech
    guides.json                               69  how-to guides, tagged by year (MIT CAPD, LinkedIn Help, StudentAid.gov, AAMC, ETS, Purdue OWL, others)
    majors-packaging.json                      9  Rutgers packaging program, co-op, certificate; IoPP, PMMI, competitions
    skills-tools-basics.json                  11  free certs, FAFSA, O*NET, job boards
    careers-tech-engineering.json             16  AI, cloud, games, hardware, civil, chemical, aerospace
    careers-health.json                       20  PA, dentistry, vet, dietetics, genetic counseling, lab science, health admin
    careers-science-business.json             29  clinical research, food, environment, agriculture, actuarial, banking, sales, sports
    careers-law-education.json                19  planning, nonprofits, corrections, teaching, libraries and museums
    careers-arts-media.json                   22  design, animation, film, performing arts, publishing, writing, translation, news
    paths-tech-data.json                       48  phase 5: software, data, cyber, UX, AI, cloud, games (societies, certifications, simulations, clubs)
    paths-engineering.json                     50  phase 5: Rutgers engineering chapters and teams, co-ops, employer programs
    paths-science-environment.json             46  phase 5: food, agriculture, environment, pharma, clinical research
    paths-health-care.json                     69  phase 5: medicine, nursing, pharmacy, PA, dentistry, vet, public health, mental health
    paths-business-finance.json                64  phase 5: banking, accounting, consulting, marketing, HR, actuarial, sales, sports
    paths-law-government.json                  36  phase 5: law school, government, federal law enforcement, social work, planning
    paths-education.json                       20  phase 5: K-12 teaching, libraries, archives, museums
    paths-arts-media.json                      48  phase 5: design, animation, film, performing arts, publishing, translation
    events.json                                15  phase 5: conferences and competitions by area and semester
    student-tools.json                         29  student tools
src/types.ts         TypeScript resource types + a forStudent(resources, major, year) filter
src/engine/          planning engine: types.ts, engine.ts (buildPlan), load.ts
test/engine.test.ts  invariant tests
docs/ALGORITHM.md    systems design (read first)
docs/sample-plans.md example engine output
scripts/validate.mjs        run on every change
scripts/check-links.mjs     visits every url and records the result
.github/workflows/check-links.yml   runs both on every data change and weekly
```

## Resource fields

| Field | Meaning |
|---|---|
| `majors` | Major ids, or `["all"]` |
| `paths` | Optional (engine 0.18.0): career path ids the resource is for. It then shows only to students on those paths, whatever their major, and ranks above a general card |
| `years` | 1–4, `grad`, `alumni` |
| `identity` | Who it is for (empty = everyone): race/ethnicity, women, LGBTQ+, first-gen, low-income, Pell, disability, veteran, international, undocumented, transfer, NJ resident, citizenship |
| `interests` | Free tags (research, pre-health, cybersecurity…) |
| `pay`, `season`, `typicalDeadline` | What it pays and when it runs |
| `url` | The program's home site |
| `contact` | Email, phone, and location where known; `how` says how to reach them |
| `status`, `statusNote` | `active`, `paused`, `changed`, or `ended`, with why |
| `verification` | `link-checked`, `search-confirmed`, `blocked`, `unverified`, or `broken`, plus the date (see below) |

## Verification status: read this

Every resource has a `verification.state` (allowed values in `data/vocab.json`):

| State | Meaning |
|---|---|
| `link-checked` | The page loaded for the automated checker on `checkedOn`. |
| `search-confirmed` | The program and this exact URL were confirmed by web search on `checkedOn`. A later refused check keeps this state. |
| `blocked` | The site refused the automated checker (bot protection: LinkedIn, Glassdoor, LeetCode, many .gov sites). Usually fine in a browser; open it by hand. |
| `broken` | The page is gone (404/410) or the host doesn't resolve. Needs a new URL. |
| `unverified` | Not yet checked. |

The checker also records `httpStatus`, `finalUrl` (when a redirect moved the page), and a `note`. `finalUrl` leaves out one-time tokens (session IDs, sign-in tokens, tracking parameters), so the bot only commits when a page really moves.

- **How links are checked:** the "Validate data and check links" workflow runs `scripts/check-links.mjs` on every data change and every Monday, writes the results back, and posts a report (loaded / blocked / broken / redirected) to the run summary. It sends a normal browser user agent and reads the page body, so bot walls are labeled `blocked`, not `broken`.
- **2026-11-15 review:** the first run marked 56 links broken. Web research found correct landing pages for 41 (wrong domains such as Emma Bowen's `.org`, Kenvue's `jobs.kenvue.com`, the Rutgers Energy Institute's merger into RCEI, and homepages replaced with the specific program page) and confirmed that 12 others are real sites that block bots. The last two, `phi-alpha` (now phialpha.org) and `nj-biomaterials` (now njbiomaterials.org), were corrected by hand on 2026-11-16. (`bloomberg-bmc` loaded on a later run.)
- **First run of the new checker (2026-11-15):** 212 loaded, 42 blocked, 6 broken, about 40 redirected. Clean redirects were adopted as the new URLs. Real changes were recorded as `status: changed`: getINVOLVED became The Arc, the LSAMP site redirects to a general page, Public Health AmeriCorps moved under Healthy Futures, and Aresty's summer research list page was removed. Prudential's student page moved to `jobs.prudential.com/us-en/early-talent/programs/internships`.

## Known limits

- **Clubs:** most club entries point to the national organization; `contact.how` says to find the Rutgers chapter on The Arc (getINVOLVED moved there in 2026). Chapter pages change every year.
- **Employer programs:** company program names change yearly. The entries link to careers pages and say so.
- **2025–26 changes:** several federal and identity-based programs were paused, renamed, defunded, or changed eligibility (SHPEP ended, Pickering/Rangel paused, CyberCorps renamed, McNair criteria changed). Those are marked in `status`. Re-check every identity-based program each semester.
- **Guessed Rutgers URLs:** `hpo.rutgers.edu`, `pharmafellows.rutgers.edu`, `ruoffcampus.rutgers.edu`, `rscj.newark.rutgers.edu`, and `njstep.newark.rutgers.edu` all loaded in the 2026-11-15 check. The next run records `finalUrl`, which shows whether any of them now redirect to a generic page.
- **Goal weights are informed defaults**, not measured. Calibrate them with tester feedback and advisor review (see ALGORITHM.md §10).

## Adding a resource

1. Copy an existing entry in the right file and give it a new kebab-case `id`.
2. Use only values from `data/vocab.json`; add a new value there first if needed.
3. Run `npm run validate`.
4. Commit. The workflow checks the link.

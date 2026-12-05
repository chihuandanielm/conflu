# The rules a finding can cite

Quote the rule from its source file when you report a finding. If a rule isn't in one of these files, it isn't a rule:
don't invent one, and don't treat a past brief, summary or this table as the source. Re-read the source if unsure;
the files change. "Guarded by" says what already checks it; `scan` means only the skill's regex scan, which can miss
things.

| Rule | Source | Guarded by |
|---|---|---|
| Engine is pure: no DOM, no fetch, no `Date.now()`; `today` is passed in | CLAUDE.md | scan S1 |
| Engine is deterministic | docs/ALGORITHM.md | `test/engine.test.ts` |
| Engine math or `data/` changes need a failing test first, an updated ALGORITHM.md, and a bumped `ENGINE_VERSION` or `data/version.json` | CLAUDE.md | partly: `test/campus.test.ts` (baseline `engineVersion`), `test/draft.test.ts` (hard-coded version); scan S3, S4 |
| "Add a test for every bug found in review" | docs/ALGORITHM.md §9 | — |
| No AI/LLM calls, analytics, trackers, cookies, or third-party scripts | CLAUDE.md | e2e records off-site requests and CSP violations on the flows it visits (not the 4x-CPU frame test); CSP in `vite.config.ts`; scan S8 |
| Never ask for a name or contact info; the feedback form (`src/app/feedback/`) may ask for the sender's email and posts to Formspree as a plain form | CLAUDE.md | `feedback.test.ts` (CSP form-action); scan S7 |
| Never invent resources or programs; everything shown comes from `data/` | CLAUDE.md | validate (references); link check |
| `npm run validate` and `npm test` pass before committing | CLAUDE.md | CI only |
| Colors: bone paper #E8E3D7 and warm charcoal #34302C; violet #545684 for your picks and links; sage green #B5CBB6 (fill) and blue #6882B2 (line) for "look here first"; verdigris #356B61 for done; umber #2B2420 only inside the landing's window | CLAUDE.md; design/DESIGN.md §2 | `src/app/contrast.test.ts` |
| "Meaning never rests on colour alone"; "Nothing moves when pressed or hovered" | DESIGN.md §2 rules 5 and 6 | — |
| Barlow Semi Condensed for headings and bold labels only; Quantico; IBM Plex Mono | CLAUDE.md; DESIGN.md §3 | contrast.test (CSS rules, not per element) |
| Nothing **on screen** under 15px. The PDF uses smaller point sizes on purpose (`src/app/pdf/RoadmapPdf.tsx`) | CLAUDE.md; DESIGN.md §3 ("The floor: nothing on screen is smaller than 15px") | contrast.test (tokens and `text-[Npx]` classes; not inline styles), map and ProgressBar tests |
| Sentence case; no all-caps labels, no letter-spaced eyebrows | DESIGN.md §3 ("Sentence case everywhere") | scan S6 (classes, CSS, inline `letterSpacing`, ALL-CAPS JSX text; the window bars' lowercase mono labels are a likely intended hit) |
| No shadows of any kind; square corners (no radius except dots) | DESIGN.md §4 | contrast.test (shadows) |
| No emoji or icons as decoration | CLAUDE.md | scan S5 (emoji only; icons need a look) |
| Not used anywhere: symbol bullets, taglines, three-word slogans, icons beside every sentence, "journey", "unlock", "seamless", "empower", exclamation marks. Buttons say what they do | DESIGN.md §5 | scan S5 (the four words, `!`, emoji, symbol bullets; not taglines or slogans) |
| The landing's ASCII painting (`src/app/landing/scene.ts`) is the only animated picture; How it works plays the app's frozen screens once per step; screens change by fading; respect prefers-reduced-motion | CLAUDE.md; DESIGN.md §8; docs/STORY_DESIGN.md | `Story.test.tsx`, `Story.reduced.test.tsx` (frozen screens `inert` and `aria-hidden`); e2e phone project runs with reduced motion |
| Motion is time-based and uses only opacity and transform | DESIGN.md §8 | — |
| Targets at least 48px tall (42px for the secondary buttons in the results header) | DESIGN.md §9 | — |
| Text that names a time fits the term it is shown in (T1–T6) | docs/TIMING_AUDIT.md; docs/ALGORITHM.md §9; `scripts/timing-rules.ts` | `test/timing.test.ts` |
| Every enum value in `data/` is listed in `data/vocab.json` | `data/vocab.json` `_about` | validate |
| Bump `data/version.json` on every data change | `data/version.json` note | scan S4 |

## Known conflicts: report under "Needs a decision", don't cite as a rule

- **Focus ring.** DESIGN.md §9 says "a 1.5px blue outline, 3px off"; §2 gives the focus ring to violet; the code has
  `outline: 2px solid var(--violet)` (`src/app/styles.css`). Focus must be visible either way; which spec wins is the
  owner's call.

## Gaps no check covers (look here by hand)

1. Accessibility beyond contrast: there is no axe in the repo. Keyboard order, visible focus, 48px targets, labels on
   every input, headings focused on a screen change (DESIGN.md §9).
2. Motion properties (opacity and transform only) and hover or press movement.
3. Off-site requests on what e2e doesn't visit: the Resources tab at desktop width, the feedback form, the PDF's
   contents (e2e checks only that a PDF downloads).
4. `pages.yml` deploys from main without simulate, test:ui or e2e.
5. Data that is valid but wrong (a program that ended, a page that moved, a campus a Rutgers office isn't at): only
   the link check and people catch this.
6. `src/app/pdf/pdf.test.tsx` returns early without `pdftotext`, so it passes without checking anything.
7. Stale numbers in docs: scan S9 checks simulate's rule count and the stored-plan count; other counts (students
   simulated, resources, paths) need a look.

# The rules a finding can cite

Quote the rule from its source file when you report a finding. If a rule isn't in one of these files, it isn't a rule:
don't invent one, and don't treat a past brief or summary as the rule's source. Re-read the source if unsure; the files
change.

| Rule | Source | Guarded by |
|---|---|---|
| Engine is pure: no DOM, no fetch, no `Date.now()`; `today` is passed in | CLAUDE.md; docs/ALGORITHM.md | scan S1 only |
| Engine is deterministic | docs/ALGORITHM.md | `test/engine.test.ts` |
| Engine math or `data/` changes need a failing test first, an updated ALGORITHM.md, and a bumped `ENGINE_VERSION` or `data/version.json` | CLAUDE.md | partly: the baseline checks `engineVersion`; `test/draft.test.ts` hard-codes the version; scan S3, S4 |
| No AI/LLM calls, analytics, trackers, cookies, or third-party scripts | CLAUDE.md | e2e off-site request check (only the pages it visits); CSP in `vite.config.ts`; scan S8 |
| Never ask for a name or contact info; the feedback form (`src/app/feedback/`) may ask for an email and posts to Formspree as a plain form | CLAUDE.md | `feedback.test.ts` (CSP form-action); scan S7 |
| Never invent resources or programs; everything shown comes from `data/` | CLAUDE.md | validate (refs); link check |
| `npm run validate` and `npm test` pass before committing | CLAUDE.md | CI only |
| Colors: bone paper #E8E3D7, warm charcoal #34302C, violet #545684 (your picks, links), ochre #E2C38A / #96773D (look here first), verdigris #356B61 (done), umber #2B2420 only in the landing's window | CLAUDE.md; design/DESIGN.md §2 | `src/app/contrast.test.ts` |
| Barlow Semi Condensed for headings and bold labels only, Quantico, IBM Plex Mono | CLAUDE.md; DESIGN.md §3 | contrast.test (CSS rules) |
| Nothing under 15px | CLAUDE.md; DESIGN.md §3 | contrast.test, map and ProgressBar tests |
| No shadows, emoji, or icons as decoration | CLAUDE.md; DESIGN.md §5 | contrast.test (shadows); scan S5 (emoji) |
| Sentence case; no all-caps labels, no letter-spaced eyebrows | DESIGN.md §3 (line "Sentence case everywhere") | scan S6 |
| Not used: "journey", "unlock", "seamless", "empower", exclamation marks, symbol bullets, taglines | DESIGN.md §5 ("Not used anywhere") | scan S5 |
| The landing's ASCII painting (`src/app/landing/scene.ts`) is the only animated picture; screens change by fading; respect prefers-reduced-motion | CLAUDE.md; DESIGN.md §8; docs/STORY_DESIGN.md | `Story.reduced.test.tsx`; e2e phone project runs reduced motion |
| Targets at least 48px tall (42px for the secondary buttons in the results header); focus always visible (1.5px blue outline, 3px off) | DESIGN.md (accessibility section) | **not guarded**: check in the browser |
| Text that names a time fits the term it is shown in | docs (timing audit); `scripts/timing-rules.ts` T1–T6 | `test/timing.test.ts` |
| Every `data/` value comes from `data/vocab.json` | `data/vocab.json` `_about` | validate |
| Bump `data/version.json` on every data change | `data/version.json` note | scan S4 |
| Docs state current counts (rules, plans) | (hygiene) | scan S9 |

## Gaps no check covers well (look here by hand)

1. Accessibility beyond contrast: there is no axe in the repo. Check keyboard order, focus visibility, target size,
   `aria-hidden` and `inert` on the story's frozen screens, labels on every input.
2. Motion: only opacity and transform (DESIGN.md §8). Nothing checks which properties animate.
3. The off-site request check only covers the pages e2e visits; the Resources, Courses and Map tabs and the PDF aren't all visited.
4. `pages.yml` deploys from main without simulate, test:ui or e2e.
5. Data that is real but wrong (a program that ended, a moved page): only the link check and people catch this.

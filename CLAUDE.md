# Career Pathway Mapper: standing rules for coding sessions

- Spec: `docs/ALGORITHM.md`. Current build task: `docs/BUILD_PROMPT.md`.
- The planning engine (`src/engine/`) is pure and deterministic: no DOM, no fetch, no `Date.now()`. Pass `today` in.
- Don't change engine math or `data/` without a failing test first, an updated ALGORITHM.md, and a bumped `ENGINE_VERSION` or `data/version.json`.
- Never add AI/LLM calls, analytics, trackers, cookies, or third-party scripts. Never ask users for a name or contact info. One exception, set by the owner: the feedback form (`src/app/feedback/`) asks for the sender's email and posts to Formspree as a plain HTML form (no script; CSP `form-action` allows only formspree.io).
- Never invent resources or programs. Everything shown comes from `data/`.
- Before committing: `npm run validate` and `npm test` must pass.
- Design: follow design/DESIGN.md (direction A, "Field guide"). Bone paper #E8E3D7 and warm charcoal #34302C for words and structure, plus three accents with one job each: violet #545684 for your picks and links, sage green #B5CBB6 (fill) and blue #6882B2 (line) for "look here first", verdigris #356B61 for done (and, by the owner's choice, the key words of the landing and Explore headlines); umber #2B2420 only inside the landing's window. Barlow Semi Condensed (headings and bold labels only), Quantico and IBM Plex Mono, nothing under 15px, no shadows, emoji or icons-as-decoration. The landing's ASCII painting (src/app/landing/scene.ts) is the only animated picture; the How it works story (docs/STORY_DESIGN.md) plays the app's own frozen screens once as each step comes into view; screens change by fading. Respect prefers-reduced-motion.

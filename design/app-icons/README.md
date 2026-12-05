# App icon candidates

Twenty candidate app icons for Conflu, drawn from the site's own pictures: the logo's fish and line, the
progress gauge's `><>`, the confluence of streams, the landing painting, the retro window, drafting corners,
the shore and the How it works spine. Colours are the design tokens only (and the painting's tones, on umber only).

- `sheet.html`: the contact sheet. Each icon through the iOS and Android masks and at Windows 48, 32 and 16 px.
- `svg/`: the 1024 x 1024 masters.
- `SIZES.md`: what each platform asks for, and how to wire the chosen one into the site.
- `make-icons.py`, `make-sheet.py`: regenerate the masters and the sheet (`pip install fonttools brotli`, `npm ci` first).
- `export.mjs`: `node design/app-icons/export.mjs <name>` renders one master to every size, plus `favicon.ico`.

**Chosen: g1, the splash.** Its files for every platform are in `final/` (see `final/README.md`), and the web set is live in `public/`.

## Variations on 18, "leap over the sun"

- `sheet-18.html`, `svg-18/`: twelve variations (a to l), made with `make-icons-18.py` and `make-sheet.py svg-18 sheet-18.html "Leap over the sun: 12 variations"`.
- `export.mjs` takes these too, with the folder in the name: `node design/app-icons/export.mjs ../svg-18/b-confluence-below` (or copy the chosen one into `svg/`).

## Quieter variations on 18b, "confluence below"

- `sheet-18b.html`, `svg-18b/`: ten variations (b1 to b10), made with `make-icons-18b.py` and `make-sheet.py svg-18b sheet-18b.html "Confluence below: 10 quieter variations"`.

## Leaping fish, water that reads as water

- `sheet-18c.html`, `svg-18c/`: seven variations (c1 to c7) that keep the leaping fish and draw the confluence as water (waves, ripples, a reflection, `~`) instead of thin lines, which read as a tripod. Made with `make-icons-18c.py` and `make-sheet.py svg-18c sheet-18c.html "Leaping fish, water that reads as water"`.

## Mono water and the big leap

- `sheet-18d.html`, `svg-18d/`: eleven mockups (d1 to d11) built on c5 (mono water) and c7 (big leap). Made with `make-icons-18d.py` and `make-sheet.py svg-18d sheet-18d.html "Mono water and the big leap: 11 mockups"`.

## The splash and the daylight river

- `sheet-18e.html`, `svg-18e/`: twelve mockups (e1 to e12) on the splash (18c's c4) and the daylight river (the ruled-line river first drawn in 18c, rebuilt here). Made with `make-icons-18e.py` and `make-sheet.py svg-18e sheet-18e.html "The splash and the daylight river: 12 mockups"`.
- The d set (`svg-18d/`) came from a mix-up over which two icons were meant; it's kept for reference.

## The splash and the daylight river, as first drawn

- `sheet-18f.html`, `svg-18f/`: twelve mockups (f1 to f12) on the first versions of the splash (three streams rising to the pool) and the daylight river (the first ruled-line river), the ones the owner picked. Made with `make-icons-18f.py` and `make-sheet.py svg-18f sheet-18f.html "The splash and the daylight river, as first drawn: 12 mockups"`.
- The e set (`svg-18e/`) was built on the later redraws by mistake; it's kept for reference.

## The splash: 12 more variations

- `sheet-18g.html`, `svg-18g/`: twelve more takes on the first splash (g1 to g12). Made with `make-icons-18g.py` and `make-sheet.py svg-18g sheet-18g.html "The splash: 12 more variations"`.

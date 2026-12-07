"""Builds sheet.html: every icon through each platform's mask and at its smallest real sizes. Run after make-icons.py."""
import os, base64, re, sys
ROOT = os.path.dirname(os.path.abspath(__file__))
# usage: make-sheet.py [svg-dir] [out.html] [title]
SRC = sys.argv[1] if len(sys.argv) > 1 else "svg"
OUTFILE = sys.argv[2] if len(sys.argv) > 2 else "sheet.html"
TITLE = sys.argv[3] if len(sys.argv) > 3 else "Conflu app icons: 20 candidates"
names = sorted((f[:-4] for f in os.listdir(os.path.join(ROOT, SRC)) if f.endswith(".svg")), key=lambda n: (len(n.split("-")[0]), n))
FONT = lambda p: "data:font/woff2;base64," + base64.b64encode(open(os.path.join(ROOT, "../../node_modules/@fontsource", p), "rb").read()).decode()
NOTES = {
 "01-fish-on-the-line": "The logo, distilled: the fish on its line, dots, the goal's ring.",
 "02-three-streams": "Three streams join one river that runs to the goal.",
 "03-ascii-fish": "The progress gauge's fish in mono, over water.",
 "04-the-painting": "The landing painting as a tiny ASCII landscape.",
 "05-retro-window": "The retro window, with the sun, river and fish inside.",
 "06-dots-on-lines": "Stereolab dots on lines: semesters, you, the goal.",
 "07-ochre-c": "A bold c on the look-here-first ochre, the goal in its mouth.",
 "08-striped-fish": "The fish cut from parallel water lines.",
 "09-vanishing-river": "The river runs to a low sun, flat shapes.",
 "10-drafting-corners": "Drafting corners frame the fish.",
 "11-gauge-at-night": "Rows of mono water on umber, the fish swimming through.",
 "12-the-shore": "The map in small: tributaries join at each dotted semester.",
 "13-ring-and-dot": "You on the line, the goal at its end. Built for 16px.",
 "14-three-fish": "Three fish converge on one point.",
 "15-halftone-fish": "The fish in halftone dots on umber.",
 "16-striped-arch": "The striped n arch: a bridge over the river.",
 "17-the-spine": "The How it works spine: steps, then the ring.",
 "18-leap-over-the-sun": "The fish leaps across a sliced ochre sun.",
 "19-glyph-river": "The eight kinds of goal narrowing into the goal.",
 "20-bloom": "A line-drawn fish over two watercolour petals.",
 "a-original": "Candidate 18 as it was, for comparison.",
 "b-confluence-below": "Three streams meet under the sun: the confluence, in the picture.",
 "c-with-the-line": "Joined with 01: the fish leaps off its line, which runs on to the goal ring.",
 "d-daylight": "The same scene on bone paper, the sun in the look-here-first ochre.",
 "e-ascii-sun": "The sun set in mono glyphs like the landing painting; the fish is ><>.",
 "f-halftone-sun": "Dots that shrink toward the bottom in place of stripes.",
 "g-toward-the-ring": "A dotted arc traces the leap to the verdigris goal ring.",
 "h-in-the-window": "The sunset inside the landing's retro window.",
 "i-swimming-across": "The fish swims level across the bands: less of a leaping-dolphin crest.",
 "j-violet-water": "The bands become violet water, the fish turns bone.",
 "k-big-sun": "The sun fills the icon so it holds up at 16 px.",
 "l-one-colour": "One colour, the shape Android uses for themed icons.",
 "b1-as-it-was": "Variation b as it was, for comparison.",
 "b2-plain-sun": "No stripes: a plain sun, keeping the horizon and the three colours.",
 "b3-bone-streams": "One-colour streams and no horizon line; the stripes stay.",
 "b4-bare": "Plain sun, bone streams, the fish. Nothing else.",
 "b5-two-streams": "Two streams join into one short river under the sun.",
 "b6-half-sun": "A setting half sun where the streams meet, the fish above it.",
 "b7-bold": "Fewer, thicker parts so it holds at 16 px.",
 "b8-up-the-river": "The streams join one river that runs up into the sun; the fish leaps up it.",
 "b9-daylight": "Bone paper, a setting ochre half sun, charcoal streams.",
 "b10-one-colour": "One colour, for Android's themed icons.",
 "c1-river-in-perspective": "A river narrowing to the horizon under the sun, a tributary joining from each side.",
 "c1-from-above": "Seen from above: three streams join one wide river, the fish leaps out where they meet.",
 "c2-merging-waves": "Three wave lines come in at different heights and become one.",
 "c3-reflection": "A half sun on the horizon, its reflection broken on the water, currents sweeping in.",
 "c4-the-splash": "Streams meet in a pool of ripples; the fish leaps out of it toward the sun.",
 "c5-mono-water": "The river and tributaries set in ~, like the landing painting.",
 "c6-daylight-waves": "The merging waves on bone paper, in charcoal and violet.",
 "c7-big-leap": "No sun: a big ochre fish arcs out of a pool where two currents meet.",
 "d1-c5-as-it-was": "c5 as it was, for comparison.",
 "d2-c7-as-it-was": "c7 as it was, for comparison.",
 "d3-big-leap-mono-water": "The two together: the big ochre fish leaps out of ~ water that runs in from both sides.",
 "d4-bigger-tildes": "c5 with fewer, bigger ~ so it holds at small sizes.",
 "d5-glyph-fish": "The leaping fish itself set in mono characters, over ~ water.",
 "d6-big-leap-tilde-ripples": "The big leap with a ~ in the pool in place of drawn rings.",
 "d7-big-leap-with-drops": "The big leap with drops of water trailing back to the pool.",
 "d8-big-leap-daylight": "The big leap on bone paper: violet fish, charcoal ~ water.",
 "d9-mono-water-daylight": "c5 on bone paper: charcoal ~, violet tributaries, the ochre sun.",
 "d10-ascii-fish-leaps": "The progress bar's ><> leaps over the sun and the ~ water.",
 "d11-big-leap-one-colour": "The big leap in one colour, for Android's themed icons.",
 "e1-splash-as-it-was": "The splash as it was, for comparison.",
 "e2-splash-daylight": "The splash on bone paper, its water in ruled charcoal lines.",
 "e3-splash-ruled-water": "The splash at night with ruled water, a cross with the daylight river.",
 "e4-splash-big-fish": "A bigger fish carries the icon; the sun steps back.",
 "e5-splash-with-drops": "Drops fall from the fish back to the pool.",
 "e6-daylight-river": "The daylight river, rebuilt as you saw it.",
 "e7-flatter-streams": "The side streams come in wide from the edges, so it reads as water, not branches.",
 "e8-violet-water": "The ruled water in violet, the fish in charcoal.",
 "e9-river-and-splash": "The two together: the fish leaps out of the river where the streams meet.",
 "e10-river-at-night": "The daylight river on umber, in bone lines under the ochre sun.",
 "e11-wider-lines": "Fewer, thicker rules so the water still shows at 32 px.",
 "e12-one-colour": "One colour, for Android's themed icons.",
 "f1-splash-as-it-was": "The splash as you saw it: three streams rise to a pool of ripples.",
 "f2-splash-three-colours": "The streams in grey-violet, bone and rose, like B.",
 "f3-splash-ruled-water": "The streams and pool drawn in ruled bone lines, the river's way of drawing water.",
 "f4-splash-big-fish": "A bigger fish carries the icon; the sun steps back.",
 "f5-splash-daylight": "On bone paper: the ochre sun with its line, charcoal streams.",
 "f6-splash-one-colour": "One colour, for Android's themed icons.",
 "f7-river-as-it-was": "The daylight river as you saw it.",
 "f8-river-violet-water": "The ruled water in violet, the fish in charcoal.",
 "f9-river-wider-lines": "Fewer, thicker rules so the water shows at small sizes.",
 "f10-river-at-night": "On umber: bone lines under the ochre sun.",
 "f11-river-and-splash": "The two together: the fish leaps from ripples where the streams join.",
 "f12-river-one-colour": "One colour, for Android's themed icons.",
 "g1-as-it-was": "The splash as it was, for comparison.",
 "g2-striped-sun": "B's banded sun behind the splash.",
 "g3-no-sun": "No sun: a bigger ochre fish leaps straight out of the splash.",
 "g4-half-sun": "The sun sets on a horizon behind the pool.",
 "g5-goal-ring": "The sun becomes the site's goal ring; the fish leaps through it.",
 "g6-crown-of-drops": "Water thrown up in a crown as the fish breaks the surface.",
 "g7-curving-streams": "Each stream bends like a river instead of running straight.",
 "g8-wider-ripples": "More rings, thinner streams: the pool carries more of the icon.",
 "g9-mono-ripples": "The pool's ripples set as ~, like the landing painting.",
 "g10-steep-leap": "The fish rises almost straight up, a trail of drops behind it.",
 "g11-violet-sun": "Colours swapped: a violet sun and an ochre fish.",
 "g12-in-the-window": "The splash inside the landing's retro window.",
}
SQUIRCLE = "M512 0C846 0 1024 0 1024 512 1024 1024 846 1024 512 1024 178 1024 0 1024 0 512 0 0 178 0 512 0Z"
cards = []
for n in names:
    svg = open(os.path.join(ROOT, SRC, n + ".svg")).read()
    uri = "data:image/svg+xml;base64," + base64.b64encode(svg.encode()).decode()
    num, title = n.split("-", 1)[0], n.split("-", 1)[1].replace("-", " ")
    cards.append(f'''<article>
  <h2><span class="num">{num}</span> {title}</h2>
  <p>{NOTES.get(n, "")}</p>
  <div class="row">
    <figure><img class="ios" src="{uri}" alt="" width="120" height="120"><figcaption>iOS</figcaption></figure>
    <figure><span class="android"><img src="{uri}" alt=""></span><figcaption>Android</figcaption></figure>
    <figure class="small"><img src="{uri}" alt="" width="48" height="48"><img src="{uri}" alt="" width="32" height="32"><img src="{uri}" alt="" width="16" height="16"><figcaption>Windows 48 32 16</figcaption></figure>
  </div>
  <a class="file" href="{SRC}/{n}.svg">{SRC}/{n}.svg</a>
</article>''')
html = f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{TITLE}</title>
<style>
@font-face{{font-family:"Barlow Semi Condensed";font-weight:700;src:url({FONT("barlow-semi-condensed/files/barlow-semi-condensed-latin-700-normal.woff2")}) format("woff2")}}
@font-face{{font-family:Quantico;src:url({FONT("quantico/files/quantico-latin-400-normal.woff2")}) format("woff2")}}
@font-face{{font-family:"IBM Plex Mono";src:url({FONT("ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2")}) format("woff2")}}
:root{{--paper:#E8E3D7;--ink:#34302C;--violet:#545684}}
*{{box-sizing:border-box}}
body{{margin:0;background:var(--paper);color:var(--ink);font:17px/1.5 Quantico,sans-serif}}
main{{max-width:1160px;margin:0 auto;padding:40px 24px 96px}}
h1{{font:700 clamp(28px,4vw,40px)/1.1 "Barlow Semi Condensed",sans-serif;margin:0 0 8px}}
.lede{{max-width:62ch;margin:0 0 8px}}
.mono,.num,.file,figcaption{{font-family:"IBM Plex Mono",monospace;font-size:15px}}
.top{{border-bottom:1.5px solid var(--ink);padding-bottom:24px;margin-bottom:24px}}
.grid{{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:0 40px}}
article{{border-top:3px solid var(--ink);padding:16px 0 40px}}
h2{{font:700 22px/1.2 "Barlow Semi Condensed",sans-serif;margin:0 0 4px}}
.num{{font-weight:400;margin-right:6px}}
article p{{font-size:15px;margin:0 0 16px;min-height:3em}}
.row{{display:flex;gap:24px;align-items:flex-end;flex-wrap:wrap}}
figure{{margin:0;display:flex;flex-direction:column;align-items:center;gap:8px}}
.ios{{clip-path:path("M60 0C99 0 120 0 120 60 120 120 99 120 60 120 21 120 0 120 0 60 0 0 21 0 60 0Z")}}
.android{{width:120px;height:120px;border-radius:50%;overflow:hidden;display:block}}
.android img{{width:180px;height:180px;margin:-30px;display:block}}
.small{{flex-direction:row;align-items:flex-end;flex-wrap:wrap;width:160px;gap:12px}}
.small figcaption{{width:100%;text-align:center}}
.small img{{image-rendering:auto}}
.file{{display:inline-block;margin-top:16px;color:var(--violet)}}
@media (max-width:420px){{.grid{{grid-template-columns:1fr}}}}
</style></head><body><main>
<header class="top">
<h1>{TITLE}</h1>
<p class="lede">Each icon is one 1024 x 1024 master. iOS rounds the corners itself, Android crops to the centre two-thirds and masks it (a circle here), and Windows and Linux show the square as drawn. The small sizes are real: what you see at 16 is what a browser tab gets.</p>
<p class="mono">bone #E8E3D7 · charcoal #34302C · violet #545684 · ochre #E2C38A / #96773D · verdigris #356B61 · umber #2B2420</p>
</header>
<div class="grid">
{"".join(cards)}
</div></main></body></html>
'''
open(os.path.join(ROOT, OUTFILE), "w").write(html)
print(OUTFILE, len(html) // 1024, "KB")

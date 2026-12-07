"""Variations on candidate 18, "leap over the sun". Writes svg-18/. Run from the repo root: python3 design/app-icons/make-icons-18.py"""
import importlib.util, math, os, contextlib, io
ROOT = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("base", os.path.join(ROOT, "make-icons.py"))
base = importlib.util.module_from_spec(spec)
with contextlib.redirect_stdout(io.StringIO()): spec.loader.exec_module(base)
from_base = ["PAPER", "INK", "VIOLET", "SAND", "OCHRE", "GREEN", "UMBER", "T_UMB2", "T_GREY", "T_SLATE", "T_GVIO", "T_ROSE", "T_OCH", "T_BONE",
             "fish", "svg", "L", "ring", "dot", "MONO", "MONO6", "FISH", "window"]
globals().update({k: getattr(base, k) for k in from_base})
OUT = os.path.join(ROOT, "svg-18")

def sun(cx=512, cy=540, r=250, fill=T_OCH, band=UMBER, y0=560, n=6, gap=44, grow=4, start=8, clip_id="s"):
    """A disc with horizontal bands cut across its lower part; the bands thicken toward the bottom."""
    bands = "".join(f'<rect x="{cx-r-4}" y="{y0 + i*gap}" width="{2*r+8}" height="{start + i*grow}" fill="{band}"/>' for i in range(n) if y0 + i*gap < cy + r)
    return f'<clipPath id="{clip_id}"><circle cx="{cx}" cy="{cy}" r="{r}"/></clipPath><circle cx="{cx}" cy="{cy}" r="{r}" fill="{fill}"/><g clip-path="url(#{clip_id})">{bands}</g>'

icons = {}

# a. The original, for comparison.
icons["a-original"] = open(os.path.join(ROOT, "svg", "18-leap-over-the-sun.svg")).read()

# b. Confluence below the sun: three streams run in from the bottom and meet under it.
b = sun(512, 470, 240, n=3, y0=500, gap=46)
b += f'<rect x="0" y="650" width="1024" height="374" fill="{UMBER}"/>'
b += (f'<g fill="none" stroke-width="16">'
      f'<path d="M230 830 C300 760 460 720 512 668" stroke="{T_GVIO}"/>'
      f'<path d="M512 840 L512 668" stroke="{T_BONE}"/>'
      f'<path d="M794 830 C724 760 564 720 512 668" stroke="{T_ROSE}"/></g>')
b += L(250, 660, 774, 660, T_OCH, 10)
b += fish(500, 400, 0.56, -18, VIOLET, T_OCH)
icons["b-confluence-below"] = svg(b, UMBER, grain=False)

# c. Joined with candidate 01: the fish leaps from its line; the line runs on to the dots and the goal ring.
b = sun(450, 500, 180, SAND, PAPER, y0=520, n=4, gap=36, start=7, grow=5)
b += L(250, 620, 610, 620, INK, 18) + dot(646, 620, 12) + dot(680, 620, 12) + ring(734, 620, 38, GREEN, 22)
b += fish(450, 420, 0.46, -18, VIOLET, SAND)
icons["c-with-the-line"] = svg(b, PAPER)

# d. Daylight: the same picture on bone paper, the sun in the "look here first" ochre with its line colour.
b = sun(512, 540, 250, SAND, PAPER, clip_id="d")
b += f'<circle cx="512" cy="540" r="250" fill="none" stroke="{OCHRE}" stroke-width="12"/>'
b += fish(512, 440, 0.62, -18, VIOLET, SAND)
icons["d-daylight"] = svg(b, PAPER)

# e. ASCII sun: the disc set in mono glyphs like the landing painting, the gaps are the bands.
ramp = "@#%*+=-:."
b, cell = "", 1024 / 20
for r_ in range(20):
    for c in range(20):
        x, y = (c + 0.5) * cell, (r_ + 0.5) * cell
        d = math.hypot(x - 512, y - 540)
        if d > 250: continue
        if y > 560 and int((y - 560) / 48) % 2 == 1: continue
        if 340 < x < 690 and 390 < y < 500: continue
        b += MONO6.text(ramp[min(8, int(d / 250 * 6))], x, y + cell * 0.32, cell * 1.0, T_OCH)
b += MONO6.text("><>", 512, 482, 150, VIOLET)
icons["e-ascii-sun"] = svg(b, UMBER, grain=False)

# f. Halftone sun: dots that shrink toward the bottom instead of stripes.
b = ""
for gy in range(300, 800, 30):
    for gx in range(260, 780, 30):
        if math.hypot(gx - 512, gy - 540) > 250: continue
        t = max(0, (gy - 520) / 270)
        b += dot(gx, gy, round(14 * (1 - t) + 3, 1), T_OCH)
b += fish(512, 440, 0.62, -18, VIOLET)
icons["f-halftone-sun"] = svg(b, UMBER, grain=False)

# g. Toward the goal: a dotted arc traces the leap from the water to the verdigris ring.
b = sun(460, 590, 200, n=5, y0=610, gap=36)
b += f'<path d="M300 680 Q500 160 682 352" fill="none" stroke="{T_BONE}" stroke-width="12" stroke-dasharray="0.1 34" stroke-linecap="round"/>'
b += f'<circle cx="700" cy="340" r="40" fill="{T_BONE}"/>' + ring(700, 340, 40, GREEN, 24)
b += fish(470, 490, 0.46, -30, VIOLET, T_OCH)
icons["g-toward-the-ring"] = svg(b, UMBER, grain=False)

# h. In the window: the sunset framed by the retro window from the landing.
w = window(262, 262, 762, 762, 66)
b = "".join(w[:2]) + "".join(w[2:-2])
b += f'<clipPath id="hw"><rect x="269" y="328" width="486" height="427"/></clipPath><g clip-path="url(#hw)">'
b += sun(512, 620, 170, n=4, y0=630, gap=32, clip_id="hs") + "".join(L(290, 716 + i * 22, 734, 716 + i * 22, T_GREY, 6, 'stroke-dasharray="36 18"') for i in range(3))
b += fish(512, 555, 0.42, -18, VIOLET, T_OCH) + "</g>" + "".join(w[-2:])
icons["h-in-the-window"] = svg(b, PAPER)

# i. Swimming, not leaping: the fish level across the bands, further from a leaping-dolphin crest.
b = sun(512, 500, 250, y0=500, n=6, gap=46)
b += fish(512, 545, 0.66, 0, VIOLET, T_OCH)
icons["i-swimming-across"] = svg(b, UMBER, grain=False)

# j. Violet water: the bands are violet water lines, the fish is bone.
b = sun(512, 540, 250, T_OCH, T_SLATE, clip_id="j")
b += fish(512, 440, 0.62, -18, T_BONE, T_OCH)
icons["j-violet-water"] = svg(b, UMBER, grain=False)

# k. Big sun: the disc fills the icon so it still reads at 16 px.
b = sun(512, 560, 360, y0=580, n=7, gap=52, start=10, grow=5, clip_id="k")
b += fish(512, 430, 0.8, -18, VIOLET, T_OCH)
icons["k-big-sun"] = svg(b, UMBER, grain=False)

# l. One colour: the shape Android 13+ uses for themed icons (shown in charcoal on bone).
b = sun(512, 540, 250, INK, PAPER, clip_id="l")
b += fish(512, 440, 0.62, -18, PAPER, INK)
icons["l-one-colour"] = svg(b, PAPER, grain=False)

for n, s in icons.items():
    open(os.path.join(OUT, n + ".svg"), "w").write(s)
print(len(icons), "variations written")

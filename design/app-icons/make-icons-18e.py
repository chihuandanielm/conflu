"""Variations on the splash (c4) and the daylight river (the ruled-line river dropped from 18c). Writes svg-18e/.
Run from the repo root: python3 design/app-icons/make-icons-18e.py"""
import importlib.util, os, contextlib, io
ROOT = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("v18c", os.path.join(ROOT, "make-icons-18c.py"))
v = importlib.util.module_from_spec(spec)
with contextlib.redirect_stdout(io.StringIO()): spec.loader.exec_module(v)
for k in ["PAPER", "INK", "VIOLET", "SAND", "OCHRE", "UMBER", "T_GVIO", "T_OCH", "T_BONE", "fish", "svg", "L", "dot", "ribbon", "ripples", "RIVER"]:
    globals()[k] = getattr(v, k)
OUT = os.path.join(ROOT, "svg-18e")

def ruled(shapes, cid, col, y0, y1, step=22, w=9):
    """Fill shapes with horizontal ruled lines, the site's way of drawing water."""
    return (f'<clipPath id="{cid}">{shapes}</clipPath><g clip-path="url(#{cid})">'
            + "".join(L(140, y, 900, y, col, w) for y in range(y0, y1, step)) + "</g>")
river = lambda: "".join(f'<path d="{d}"/>' for d in RIVER)
# a flatter river: the side streams come in wide from the edges, so it reads as water in perspective, less as branches
FLAT = ["M506 500 L518 500 C560 560 480 620 560 700 C620 760 700 800 744 850 L290 850 C340 800 420 760 440 700 C400 620 470 560 506 500 Z",
        "M170 560 C260 600 380 640 452 670 L446 724 C360 720 250 700 170 690 Z",
        "M854 640 C760 650 650 690 566 716 L604 772 C700 770 780 770 854 776 Z"]
flat = lambda: "".join(f'<path d="{d}"/>' for d in FLAT)
def sun_day(cx=512, cy=430, r=170): return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{SAND}" stroke="{OCHRE}" stroke-width="12"/>'
ground = lambda col, y=500: f'<rect x="0" y="{y}" width="1024" height="{1024-y}" fill="{col}"/>'
# the splash's currents and pool
def splash_water(col, rip, pool=True):
    s = ribbon([(180, 640), (300, 650), (380, 690), (430, 690)], 30, 60, col)
    s += ribbon([(844, 760), (740, 750), (650, 690), (594, 686)], 30, 60, col)
    if pool: s += f'<ellipse cx="512" cy="680" rx="150" ry="40" fill="{col}"/>' + ripples(512, 676, rip, ((60, 14), (112, 28)), 9)
    return s
SPLASH_SHAPES = (ribbon([(180, 640), (300, 650), (380, 690), (430, 690)], 30, 60, "#000") + ribbon([(844, 760), (740, 750), (650, 690), (594, 686)], 30, 60, "#000")
                 + '<ellipse cx="512" cy="680" rx="150" ry="40"/>')

icons = {}

# --- the splash ---
icons["e1-splash-as-it-was"] = open(os.path.join(ROOT, "svg-18c", "c4-the-splash.svg")).read()

# e2. Splash by day: bone paper, the ochre sun with its line, water in ruled charcoal lines.
b = sun_day(512, 400, 180) + ruled(SPLASH_SHAPES, "e2", INK, 610, 800, 18, 8) + ripples(512, 676, INK, ((60, 14), (112, 28)), 9)
b += f'<ellipse cx="512" cy="676" rx="36" ry="9" fill="{PAPER}"/>' + fish(540, 470, 0.52, -40, VIOLET, SAND)
icons["e2-splash-daylight"] = svg(b, PAPER)

# e3. Splash, ruled water at night: the currents and pool drawn as bone lines on umber.
b = f'<circle cx="512" cy="400" r="180" fill="{T_OCH}"/>' + ruled(SPLASH_SHAPES, "e3", T_GVIO, 610, 800, 18, 8) + ripples(512, 676, T_BONE, ((60, 14), (112, 28)), 9)
b += fish(540, 470, 0.52, -40, VIOLET, T_OCH)
icons["e3-splash-ruled-water"] = svg(b, UMBER, grain=False)

# e4. Splash, bigger fish: the fish carries the icon, the sun steps back.
b = f'<circle cx="560" cy="360" r="150" fill="{T_OCH}"/>' + splash_water(T_GVIO, T_BONE)
b += fish(520, 470, 0.72, -40, VIOLET, T_OCH)
icons["e4-splash-big-fish"] = svg(b, UMBER, grain=False)

# e5. Splash with drops: water falls from the fish back to the pool.
b = f'<circle cx="512" cy="400" r="180" fill="{T_OCH}"/>' + splash_water(T_GVIO, T_BONE)
b += "".join(dot(x, y, r, T_BONE) for x, y, r in ((440, 620, 12), (412, 570, 9), (400, 520, 7), (604, 610, 10)))
b += fish(540, 470, 0.52, -40, VIOLET, T_OCH)
icons["e5-splash-with-drops"] = svg(b, UMBER, grain=False)

# --- the daylight river ---
# e6. The daylight river, rebuilt as you saw it.
b = sun_day() + ground(PAPER) + L(190, 500, 834, 500, INK, 12) + ruled(river(), "e6", INK, 512, 880) + fish(540, 400, 0.5, -24, VIOLET, SAND)
icons["e6-daylight-river"] = svg(b, PAPER)

# e7. Flatter streams: the side streams come in wide from the edges, so the river reads as water, not branches.
b = sun_day() + ground(PAPER) + L(190, 500, 834, 500, INK, 12) + ruled(flat(), "e7", INK, 512, 880) + fish(540, 400, 0.5, -24, VIOLET, SAND)
icons["e7-flatter-streams"] = svg(b, PAPER)

# e8. Violet water: the ruled lines in violet, so the water is "yours".
b = sun_day() + ground(PAPER) + L(190, 500, 834, 500, INK, 12) + ruled(flat(), "e8", VIOLET, 512, 880) + fish(540, 400, 0.5, -24, INK, SAND)
icons["e8-violet-water"] = svg(b, PAPER)

# e9. River and splash: the fish leaps out where the streams meet, ripples on the water.
b = sun_day(512, 400, 160) + ground(PAPER, 480) + L(190, 480, 834, 480, INK, 12) + ruled(flat(), "e9", INK, 512, 880)
b += f'<ellipse cx="500" cy="690" rx="120" ry="30" fill="{PAPER}"/>' + ripples(500, 690, INK, ((50, 12), (100, 24)), 9)
b += fish(520, 560, 0.5, -40, VIOLET, PAPER)
icons["e9-river-and-splash"] = svg(b, PAPER)

# e10. The river at night: the same drawing on umber, bone lines, the ochre sun.
b = f'<circle cx="512" cy="430" r="170" fill="{T_OCH}"/>' + ground(UMBER) + L(190, 500, 834, 500, T_BONE, 10) + ruled(flat(), "e10", T_BONE, 512, 880, 22, 8)
b += fish(540, 400, 0.5, -24, VIOLET, T_OCH)
icons["e10-river-at-night"] = svg(b, UMBER, grain=False)

# e11. Wider lines: fewer, thicker rules so the water still shows at 32 px.
b = sun_day() + ground(PAPER) + L(190, 500, 834, 500, INK, 14) + ruled(flat(), "e11", INK, 516, 880, 34, 16) + fish(540, 400, 0.5, -24, VIOLET, SAND)
icons["e11-wider-lines"] = svg(b, PAPER)

# e12. One colour, for Android's themed icons.
b = f'<circle cx="512" cy="430" r="170" fill="{INK}"/>' + ground(PAPER) + L(190, 500, 834, 500, INK, 14) + ruled(flat(), "e12", INK, 516, 880, 30, 14)
b += fish(540, 400, 0.5, -24, PAPER, INK)
icons["e12-one-colour"] = svg(b, PAPER, grain=False)

for n, s in icons.items():
    open(os.path.join(OUT, n + ".svg"), "w").write(s)
print(len(icons), "variations written")

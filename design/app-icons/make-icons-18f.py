"""Variations on the first splash and the first daylight river from 18c (the versions in the user's screenshots).
Writes svg-18f/. Run from the repo root: python3 design/app-icons/make-icons-18f.py"""
import importlib.util, os, contextlib, io
ROOT = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("v18c", os.path.join(ROOT, "make-icons-18c.py"))
v = importlib.util.module_from_spec(spec)
with contextlib.redirect_stdout(io.StringIO()): spec.loader.exec_module(v)
for k in ["PAPER", "INK", "VIOLET", "SAND", "OCHRE", "UMBER", "T_GVIO", "T_ROSE", "T_OCH", "T_BONE", "fish", "svg", "L", "dot", "ribbon", "ripples"]:
    globals()[k] = getattr(v, k)
OUT = os.path.join(ROOT, "svg-18f")

# the first splash: three tapered streams rise to the pool from below
def splash_streams(cols):
    l, m, r = cols
    return (ribbon([(200, 840), (300, 780), (400, 740), (470, 700)], 80, 20, l)
            + ribbon([(824, 840), (724, 780), (624, 740), (554, 700)], 80, 20, r)
            + ribbon([(512, 880), (512, 820), (512, 760), (512, 700)], 70, 20, m))
pool = lambda col, rip: f'<ellipse cx="512" cy="680" rx="150" ry="40" fill="{col}"/>' + ripples(512, 676, rip, ((60, 14), (112, 28)), 9)
SPLASH_SHAPES = splash_streams(("#000",) * 3) + '<ellipse cx="512" cy="680" rx="150" ry="40"/>'

# the first daylight river: one band widening toward us, a tributary from each side
RIVER = (ribbon([(512, 500), (500, 600), (440, 700), (470, 860)], 24, 330, "#000")
         + ribbon([(170, 640), (300, 650), (400, 660), (470, 640)], 70, 18, "#000")
         + ribbon([(860, 720), (720, 720), (600, 740), (500, 760)], 90, 24, "#000"))
def ruled(shapes, cid, col, y0, y1, step=22, w=9):
    return (f'<clipPath id="{cid}">{shapes}</clipPath><g clip-path="url(#{cid})">'
            + "".join(L(140, y, 900, y, col, w) for y in range(y0, y1, step)) + "</g>")
sun_day = lambda cx=512, cy=430, r=170: f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{SAND}" stroke="{OCHRE}" stroke-width="12"/>'
ground = lambda col, y=500: f'<rect x="0" y="{y}" width="1024" height="{1024-y}" fill="{col}"/>'

icons = {}

# --- the splash ---
# f1. As it was.
icons["f1-splash-as-it-was"] = svg(f'<circle cx="512" cy="400" r="180" fill="{T_OCH}"/>' + splash_streams((T_GVIO,) * 3) + pool(T_GVIO, T_BONE)
                                   + fish(540, 470, 0.52, -40, VIOLET, T_OCH), UMBER, grain=False)
# f2. Three colours: the streams in grey-violet, bone and rose, like the confluence you liked in B.
icons["f2-splash-three-colours"] = svg(f'<circle cx="512" cy="400" r="180" fill="{T_OCH}"/>' + splash_streams((T_GVIO, T_BONE, T_ROSE)) + pool(T_GVIO, T_BONE)
                                       + fish(540, 470, 0.52, -40, VIOLET, T_OCH), UMBER, grain=False)
# f3. Ruled water: the streams and pool drawn in bone lines, the daylight river's way of drawing water.
icons["f3-splash-ruled-water"] = svg(f'<circle cx="512" cy="400" r="180" fill="{T_OCH}"/>' + ruled(SPLASH_SHAPES, "f3", T_BONE, 640, 900, 20, 9)
                                     + ripples(512, 676, T_BONE, ((60, 14), (112, 28)), 9) + fish(540, 470, 0.52, -40, VIOLET, T_OCH), UMBER, grain=False)
# f4. Bigger fish, smaller sun: the fish carries the icon.
icons["f4-splash-big-fish"] = svg(f'<circle cx="560" cy="360" r="150" fill="{T_OCH}"/>' + splash_streams((T_GVIO,) * 3) + pool(T_GVIO, T_BONE)
                                  + fish(520, 470, 0.72, -40, VIOLET, T_OCH), UMBER, grain=False)
# f5. Splash by day: bone paper, the ochre sun with its line, charcoal streams.
icons["f5-splash-daylight"] = svg(sun_day(512, 400, 180) + splash_streams((INK,) * 3) + pool(INK, PAPER) + fish(540, 470, 0.52, -40, VIOLET, SAND), PAPER)
# f6. Splash in one colour, for Android's themed icons.
icons["f6-splash-one-colour"] = svg(f'<circle cx="512" cy="400" r="180" fill="{INK}"/>' + splash_streams((INK,) * 3) + pool(INK, PAPER)
                                    + fish(540, 470, 0.52, -40, PAPER, INK), PAPER, grain=False)

# --- the daylight river ---
# f7. As it was.
icons["f7-river-as-it-was"] = svg(sun_day() + ground(PAPER) + L(190, 500, 834, 500, INK, 12) + ruled(RIVER, "f7", INK, 512, 880)
                                  + fish(540, 400, 0.5, -24, VIOLET, SAND), PAPER)
# f8. Violet water: the ruled lines in violet.
icons["f8-river-violet-water"] = svg(sun_day() + ground(PAPER) + L(190, 500, 834, 500, INK, 12) + ruled(RIVER, "f8", VIOLET, 512, 880)
                                     + fish(540, 400, 0.5, -24, INK, SAND), PAPER)
# f9. Wider lines: fewer, thicker rules so the water shows at small sizes.
icons["f9-river-wider-lines"] = svg(sun_day() + ground(PAPER) + L(190, 500, 834, 500, INK, 14) + ruled(RIVER, "f9", INK, 516, 880, 34, 16)
                                    + fish(540, 400, 0.5, -24, VIOLET, SAND), PAPER)
# f10. The river at night: umber, bone lines, the ochre sun.
icons["f10-river-at-night"] = svg(f'<circle cx="512" cy="430" r="170" fill="{T_OCH}"/>' + ground(UMBER) + L(190, 500, 834, 500, T_BONE, 10)
                                  + ruled(RIVER, "f10", T_BONE, 512, 880, 22, 8) + fish(540, 400, 0.5, -24, VIOLET, T_OCH), UMBER, grain=False)
# f11. River and splash: ripples where the side streams join, the fish leaping from them.
b = sun_day(560, 400, 150) + ground(PAPER, 480) + L(190, 480, 834, 480, INK, 12) + ruled(RIVER.replace("(512, 500)", "(512, 480)"), "f11", INK, 492, 880)
b += f'<ellipse cx="470" cy="690" rx="110" ry="28" fill="{PAPER}"/>' + ripples(470, 690, INK, ((46, 11), (96, 24)), 9)
b += fish(500, 560, 0.48, -40, VIOLET, PAPER)
icons["f11-river-and-splash"] = svg(b, PAPER)
# f12. The river in one colour, for Android's themed icons.
icons["f12-river-one-colour"] = svg(f'<circle cx="512" cy="430" r="170" fill="{INK}"/>' + ground(PAPER) + L(190, 500, 834, 500, INK, 14) + ruled(RIVER, "f12", INK, 516, 880, 30, 14)
                                    + fish(540, 400, 0.5, -24, PAPER, INK), PAPER, grain=False)

for n, s in icons.items():
    open(os.path.join(OUT, n + ".svg"), "w").write(s)
print(len(icons), "variations written")

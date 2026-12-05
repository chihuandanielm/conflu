"""More variations on the first splash (f1). Writes svg-18g/. Run from the repo root: python3 design/app-icons/make-icons-18g.py"""
import importlib.util, os, contextlib, io, math
ROOT = os.path.dirname(os.path.abspath(__file__))
def load(name, file):
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, file))
    m = importlib.util.module_from_spec(spec)
    with contextlib.redirect_stdout(io.StringIO()): spec.loader.exec_module(m)
    return m
f = load("v18f", "make-icons-18f.py")
v18 = load("v18", "make-icons-18.py")
for k in ["PAPER", "INK", "VIOLET", "SAND", "OCHRE", "UMBER", "T_GVIO", "T_ROSE", "T_OCH", "T_BONE",
          "fish", "svg", "L", "dot", "ribbon", "ripples", "splash_streams", "pool"]:
    globals()[k] = getattr(f, k)
T_SLATE, T_GREY = v18.T_SLATE, v18.T_GREY
sun = v18.sun; window = v18.window; MONO6 = v18.MONO6
OUT = os.path.join(ROOT, "svg-18g")
disc = lambda cx=512, cy=400, r=180, col=None: f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{col or T_OCH}"/>'
WATER = lambda: splash_streams((T_GVIO,) * 3) + pool(T_GVIO, T_BONE)
FISH = lambda col=None, eye=None: fish(540, 470, 0.52, -40, col or VIOLET, eye or T_OCH)

icons = {}
icons["g1-as-it-was"] = svg(disc() + WATER() + FISH(), UMBER, grain=False)

# g2. Striped sun: B's banded sun behind the splash.
icons["g2-striped-sun"] = svg(sun(512, 400, 180, y0=420, n=4, gap=36, start=6, grow=4, clip_id="g2") + WATER() + FISH(), UMBER, grain=False)

# g3. No sun: a bigger fish leaps straight out of the splash.
icons["g3-no-sun"] = svg(WATER() + fish(540, 440, 0.78, -40, T_OCH, UMBER), UMBER, grain=False)

# g4. Half sun: the sun sets on a horizon behind the pool.
b = f'<path d="M292 560 A220 220 0 0 1 732 560 Z" fill="{T_OCH}"/>' + L(200, 560, 824, 560, T_GREY, 8) + WATER() + fish(530, 430, 0.52, -40, VIOLET, T_OCH)
icons["g4-half-sun"] = svg(b, UMBER, grain=False)

# g5. Toward the goal: the sun becomes the site's goal ring, the fish leaps through it.
b = f'<circle cx="512" cy="400" r="170" fill="none" stroke="{T_OCH}" stroke-width="44"/>' + WATER() + fish(530, 440, 0.56, -40, VIOLET, UMBER)
icons["g5-goal-ring"] = svg(b, UMBER, grain=False)

# g6. Crown of drops: water thrown up around the fish as it breaks the surface.
b = disc() + WATER()
for i in range(7):
    a = math.radians(200 + i * 23)
    b += dot(512 + 190 * math.cos(a), 650 + 80 * math.sin(a), 13 - abs(i - 3) * 2, T_BONE)
b += FISH()
icons["g6-crown-of-drops"] = svg(b, UMBER, grain=False)

# g7. Curving streams: each stream bends like a river instead of running straight.
b = disc()
b += ribbon([(190, 830), (300, 840), (360, 730), (470, 700)], 80, 22, T_GVIO)
b += ribbon([(834, 830), (724, 840), (664, 730), (554, 700)], 80, 22, T_GVIO)
b += ribbon([(540, 900), (500, 820), (500, 760), (512, 700)], 70, 22, T_GVIO)
b += pool(T_GVIO, T_BONE) + FISH()
icons["g7-curving-streams"] = svg(b, UMBER, grain=False)

# g8. Wider ripples: more rings, thinner streams; the pool carries more of the icon.
b = disc(512, 380, 170)
b += ribbon([(200, 860), (300, 790), (380, 740), (440, 712)], 50, 14, T_GVIO)
b += ribbon([(824, 860), (724, 790), (644, 740), (584, 712)], 50, 14, T_GVIO)
b += ribbon([(512, 890), (512, 830), (512, 770), (512, 715)], 44, 14, T_GVIO)
b += f'<ellipse cx="512" cy="690" rx="200" ry="52" fill="{T_GVIO}"/>' + ripples(512, 686, T_BONE, ((44, 10), (92, 22), (140, 34), (186, 46)), 8)
b += fish(540, 450, 0.52, -40, VIOLET, T_OCH)
icons["g8-wider-ripples"] = svg(b, UMBER, grain=False)

# g9. Mono ripples: the pool's rings set as ~, like the landing painting.
b = disc() + splash_streams((T_GVIO,) * 3) + f'<ellipse cx="512" cy="680" rx="150" ry="40" fill="{T_GVIO}"/>'
b += MONO6.text("~~~~~", 512, 700, 64, UMBER) + FISH()
icons["g9-mono-ripples"] = svg(b, UMBER, grain=False)

# g10. Steep leap: the fish rises almost straight up, a dotted trail behind it.
b = disc(512, 360, 170) + WATER()
b += "".join(dot(512 + 8 * i, 620 - 34 * i, 9 - i, T_BONE) for i in range(4))
b += fish(560, 420, 0.5, -62, VIOLET, T_OCH)
icons["g10-steep-leap"] = svg(b, UMBER, grain=False)

# g11. Violet sun, ochre fish: the colours swapped.
icons["g11-violet-sun"] = svg(disc(col=T_SLATE) + WATER() + fish(540, 470, 0.52, -40, T_OCH, T_SLATE), UMBER, grain=False)

# g12. In the window: the splash inside the landing's retro window.
w = window(242, 242, 782, 782, 66)
b = "".join(w[:2]) + "".join(w[2:-2]) + '<clipPath id="g12"><rect x="249" y="308" width="526" height="467"/></clipPath><g clip-path="url(#g12)">'
b += '<g transform="translate(512 540) scale(0.62) translate(-512 -560)">' + disc() + WATER() + FISH() + "</g></g>" + "".join(w[-2:])
icons["g12-in-the-window"] = svg(b, PAPER)

for n, s in icons.items():
    open(os.path.join(OUT, n + ".svg"), "w").write(s)
print(len(icons), "variations written")

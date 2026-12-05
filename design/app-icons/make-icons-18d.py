"""More on c5 (mono water) and c7 (big leap). Writes svg-18d/. Run from the repo root: python3 design/app-icons/make-icons-18d.py"""
import importlib.util, os, contextlib, io, math
ROOT = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("v18c", os.path.join(ROOT, "make-icons-18c.py"))
v = importlib.util.module_from_spec(spec)
with contextlib.redirect_stdout(io.StringIO()): spec.loader.exec_module(v)
for k in ["PAPER", "INK", "VIOLET", "SAND", "OCHRE", "GREEN", "UMBER", "T_UMB2", "T_GREY", "T_SLATE", "T_GVIO", "T_ROSE", "T_OCH", "T_BONE",
          "fish", "svg", "L", "dot", "sun", "MONO", "MONO6", "ribbon", "ripples"]:
    globals()[k] = getattr(v, k)
OUT = os.path.join(ROOT, "svg-18d")
tilde = lambda n, x, y, size, col, anchor="middle": MONO6.text("~" * n, x, y, size, col, anchor)

def in_fish(x, y):
    """The logo fish, analytically: body ellipse and tail wedge, facing right, about 520 wide, centred on 0,0."""
    body = ((x - 45) / 210) ** 2 + (y / 98) ** 2 <= 1
    tail = -262 <= x <= -140 and abs(y) <= (-(x + 140)) * 0.9
    return body or tail
def glyph_fish(cx, cy, scale, rot, col, cell=34, chars="#%@*+=", eye=None):
    """The fish filled with mono glyphs, like the landing painting fills the landscape."""
    a = math.radians(-rot)
    out, i = [], 0
    for gy in range(int(cy - 300 * scale), int(cy + 300 * scale), cell):
        for gx in range(int(cx - 300 * scale), int(cx + 300 * scale), int(cell * 0.62)):
            dx, dy = (gx - cx) / scale, (gy - cy) / scale
            fx, fy = dx * math.cos(a) - dy * math.sin(a), dx * math.sin(a) + dy * math.cos(a)
            if in_fish(fx, fy):
                if eye and math.hypot(fx - 150, fy + 20) < 30: continue
                out.append(MONO6.text(chars[i % len(chars)], gx, gy + cell * 0.35, cell * 1.05, col)); i += 1
    return "".join(out)

icons = {}
icons["d1-c5-as-it-was"] = open(os.path.join(ROOT, "svg-18c", "c5-mono-water.svg")).read()
icons["d2-c7-as-it-was"] = open(os.path.join(ROOT, "svg-18c", "c7-big-leap.svg")).read()

# d3. The two together: c7's big ochre fish leaping out of c5's ~ water, which runs in from both sides.
b = ""
for y, x, n, col in ((640, 300, 3, T_GVIO), (700, 250, 4, T_GVIO), (660, 724, 3, T_GVIO), (730, 774, 4, T_GVIO), (770, 512, 7, T_BONE), (830, 512, 9, T_BONE)):
    b += tilde(n, x, y, 76, col)
b += fish(512, 470, 0.9, -28, T_OCH, UMBER)
icons["d3-big-leap-mono-water"] = svg(b, UMBER, grain=False)

# d4. c5 with fewer, bigger ~ so it holds at small sizes.
b = f'<circle cx="512" cy="400" r="170" fill="{T_OCH}"/>'
for y, n, col in ((620, 3, T_BONE), (700, 5, T_BONE), (780, 7, T_BONE)):
    b += tilde(n, 512, y, 96, col)
b += tilde(2, 268, 660, 96, T_GVIO) + tilde(2, 756, 660, 96, T_GVIO)
b += fish(540, 370, 0.5, -24, VIOLET, T_OCH)
icons["d4-bigger-tildes"] = svg(b, UMBER, grain=False)

# d5. Glyph fish: the leaping fish itself set in mono characters, over ~ water.
b = ""
for y, n, col in ((700, 5, T_GVIO), (770, 7, T_BONE), (840, 9, T_BONE)):
    b += tilde(n, 512, y, 70, col)
b += glyph_fish(512, 470, 0.9, -24, T_OCH, cell=30, chars="@#", eye=True)
icons["d5-glyph-fish"] = svg(b, UMBER, grain=False)

# d6. Big leap, with ~ ripples in place of the drawn rings.
b = ribbon([(180, 660), (300, 670), (380, 740), (430, 740)], 30, 64, T_GVIO)
b += ribbon([(844, 820), (740, 810), (660, 744), (594, 742)], 30, 64, T_GVIO)
b += f'<ellipse cx="512" cy="740" rx="170" ry="46" fill="{T_GVIO}"/>' + tilde(3, 512, 760, 70, UMBER)
b += fish(512, 470, 0.95, -28, T_OCH, UMBER)
icons["d6-big-leap-tilde-ripples"] = svg(b, UMBER, grain=False)

# d7. Big leap with a trail: drops of water arc back to the pool.
b = ribbon([(180, 660), (300, 670), (380, 740), (430, 740)], 30, 64, T_GVIO)
b += ribbon([(844, 820), (740, 810), (660, 744), (594, 742)], 30, 64, T_GVIO)
b += f'<ellipse cx="512" cy="740" rx="170" ry="46" fill="{T_GVIO}"/>' + ripples(512, 736, T_BONE, ((70, 16), (130, 32)), 10)
b += "".join(dot(x, y, r, T_BONE) for x, y, r in ((330, 600, 12), (300, 540, 9), (290, 480, 7), (380, 640, 14)))
b += fish(540, 450, 0.85, -28, T_OCH, UMBER)
icons["d7-big-leap-with-drops"] = svg(b, UMBER, grain=False)

# d8. Big leap by day: bone paper, a violet fish, charcoal ~ water (drawn currents looked like a hand holding the fish).
b = ""
for y, x, n in ((640, 300, 3), (700, 250, 4), (660, 724, 3), (730, 774, 4), (770, 512, 7), (830, 512, 9)):
    b += tilde(n, x, y, 76, INK)
b += fish(512, 470, 0.9, -28, VIOLET, PAPER)
icons["d8-big-leap-daylight"] = svg(b, PAPER)

# d9. Mono water by day: c5 on bone paper, charcoal ~, the ochre sun with its line.
b = f'<circle cx="512" cy="400" r="170" fill="{SAND}" stroke="{OCHRE}" stroke-width="12"/>'
for y, x, n, col in ((530, 512, 1, INK), (590, 500, 3, INK), (650, 470, 5, INK), (710, 470, 7, INK), (770, 480, 9, INK)):
    b += tilde(n, x, y, 60, col)
b += tilde(3, 300, 610, 60, VIOLET) + tilde(4, 260, 680, 60, VIOLET) + tilde(3, 720, 650, 60, VIOLET) + tilde(4, 760, 740, 60, VIOLET)
b += fish(540, 370, 0.5, -24, VIOLET, SAND)
icons["d9-mono-water-daylight"] = svg(b, PAPER)

# d10. The gauge fish leaps: ><> in mono, tilted, over the sun and the ~ water.
b = f'<circle cx="512" cy="400" r="170" fill="{T_OCH}"/>'
for y, x, n, col in ((560, 512, 2, T_BONE), (630, 500, 4, T_BONE), (700, 480, 6, T_BONE), (770, 490, 8, T_BONE)):
    b += tilde(n, x, y, 66, col)
b += tilde(3, 280, 650, 66, T_GVIO) + tilde(3, 744, 690, 66, T_GVIO)
b += f'<g transform="rotate(-24 512 400)">{MONO6.text("><>", 512, 440, 150, VIOLET)}</g>'
icons["d10-ascii-fish-leaps"] = svg(b, UMBER, grain=False)

# d11. Big leap, one colour, for Android's themed icons.
b = ""
for y, x, n in ((640, 300, 3), (700, 250, 4), (660, 724, 3), (730, 774, 4), (770, 512, 7), (830, 512, 9)):
    b += tilde(n, x, y, 76, INK)
b += fish(512, 470, 0.9, -28, INK, PAPER)
icons["d11-big-leap-one-colour"] = svg(b, PAPER, grain=False)

for n, s in icons.items():
    open(os.path.join(OUT, n + ".svg"), "w").write(s)
print(len(icons), "variations written")

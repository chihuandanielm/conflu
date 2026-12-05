"""Leaping fish with water that reads as water. Writes svg-18c/. Run from the repo root: python3 design/app-icons/make-icons-18c.py"""
import importlib.util, os, contextlib, io, math
ROOT = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("v18", os.path.join(ROOT, "make-icons-18.py"))
v = importlib.util.module_from_spec(spec)
with contextlib.redirect_stdout(io.StringIO()): spec.loader.exec_module(v)
for k in ["PAPER", "INK", "VIOLET", "SAND", "OCHRE", "GREEN", "UMBER", "T_UMB2", "T_GREY", "T_SLATE", "T_GVIO", "T_ROSE", "T_OCH", "T_BONE", "fish", "svg", "L", "dot", "sun", "MONO", "MONO6"]:
    globals()[k] = getattr(v, k)
OUT = os.path.join(ROOT, "svg-18c")

def bez(p, t):
    (x0, y0), (x1, y1), (x2, y2), (x3, y3) = p
    u = 1 - t
    return (u**3*x0 + 3*u*u*t*x1 + 3*u*t*t*x2 + t**3*x3, u**3*y0 + 3*u*u*t*y1 + 3*u*t*t*y2 + t**3*y3)
def ribbon(p, w0, w1, fill, n=40):
    """A filled band along a cubic curve, w0 wide at the start, w1 at the end: water that widens or narrows."""
    left, right = [], []
    for i in range(n + 1):
        t = i / n
        x, y = bez(p, t)
        x2, y2 = bez(p, min(1, t + 0.01)) if t < 1 else bez(p, 1)
        xa, ya = bez(p, max(0, t - 0.01))
        dx, dy = x2 - xa, y2 - ya
        m = math.hypot(dx, dy) or 1
        nx, ny = -dy / m, dx / m
        w = (w0 + (w1 - w0) * t) / 2
        left.append((x + nx * w, y + ny * w)); right.append((x - nx * w, y - ny * w))
    pts = left + right[::-1]
    return f'<path d="M{" L".join(f"{x:.1f} {y:.1f}" for x, y in pts)} Z" fill="{fill}"/>'
def ripples(cx, cy, col, rs=((60, 14), (110, 26), (160, 38)), w=10):
    return "".join(f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="none" stroke="{col}" stroke-width="{w}"/>' for rx, ry in rs)
def wave(x0, x1, y, amp, period, col, w):
    d, x = f"M{x0} {y}", x0
    while x < x1:
        d += f" q{period/4} {-amp} {period/2} 0 t{period/2} 0"
        x += period
    return f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{w}" stroke-linecap="round"/>'

# (the perspective river was dropped: at icon size a river with branches reads as a tree)
RIVER = ["M506 500 L518 500 C560 560 470 620 560 700 C620 760 700 800 744 850 L290 850 C340 800 420 760 440 700 C400 620 470 560 506 500 Z",
         "M180 600 C300 610 380 640 448 676 L446 724 C380 700 290 676 180 668 Z",
         "M844 650 C740 660 640 690 566 716 L604 772 C680 744 760 724 844 716 Z"]
river = lambda fill: "".join(f'<path d="{d}" fill="{fill}"/>' for d in RIVER)

icons = {}

# c1. From above: three streams curve in and join one wide river; the fish leaps out where they meet.
b = ribbon([(190, 330), (330, 360), (420, 480), (500, 600)], 50, 90, T_GVIO)
b += ribbon([(240, 820), (330, 760), (420, 680), (500, 610)], 50, 90, T_GVIO)
b += ribbon([(500, 610), (620, 560), (720, 600), (860, 560)], 150, 210, T_GVIO)
b += ripples(560, 600, T_BONE, ((50, 16), (100, 32)), 9)
b += fish(560, 430, 0.56, -32, T_OCH, UMBER)
icons["c1-from-above"] = svg(b, UMBER, grain=False)

# c2. Merging waves: three wave lines come in at different heights and become one under the sun.
b = sun(512, 420, 220, n=3, y0=440, gap=40, clip_id="c3")
for i, (y, col) in enumerate(((620, T_GVIO), (690, T_BONE), (760, T_ROSE))):
    b += f'<path d="M196 {y} q40 -24 80 0 t80 0 t80 0 C520 {y} 540 690 600 690" fill="none" stroke="{col}" stroke-width="20" stroke-linecap="round"/>'
b += wave(600, 830, 690, 24, 80, T_BONE, 26)
b += fish(540, 360, 0.5, -24, VIOLET, T_OCH)
icons["c2-merging-waves"] = svg(b, UMBER, grain=False)

# c3. Reflection: a half sun on the horizon, its broken reflection running down the water, two currents sweeping in.
b = f'<path d="M302 540 A210 210 0 0 1 722 540 Z" fill="{T_OCH}"/>'
for i, y in enumerate(range(572, 840, 34)):
    half = 190 - i * 22
    b += L(512 - half, y, 512 + half, y, T_OCH, 14, 'stroke-dasharray="70 26"')
b += wave(196, 380, 650, 18, 64, T_GVIO, 14) + wave(196, 400, 720, 18, 64, T_GVIO, 14)
b += wave(640, 830, 650, 18, 64, T_GVIO, 14) + wave(620, 830, 720, 18, 64, T_GVIO, 14)
b += fish(512, 380, 0.5, -24, VIOLET, UMBER)
icons["c3-reflection"] = svg(b, UMBER, grain=False)

# c4. The splash: tapered streams meet in a pool of ripples under the sun; the fish leaps out of it.
b = f'<circle cx="512" cy="400" r="180" fill="{T_OCH}"/>'
b += ribbon([(180, 640), (300, 650), (380, 690), (430, 690)], 30, 60, T_GVIO)
b += ribbon([(844, 760), (740, 750), (650, 690), (594, 686)], 30, 60, T_GVIO)
b += f'<ellipse cx="512" cy="680" rx="150" ry="40" fill="{T_GVIO}"/>' + ripples(512, 676, T_BONE, ((60, 14), (112, 28)), 9)
b += fish(540, 470, 0.52, -40, VIOLET, T_OCH)
icons["c4-the-splash"] = svg(b, UMBER, grain=False)

# c5. Mono water: the river and its tributaries set in ~ like the landing painting and the progress gauge.
b = f'<circle cx="512" cy="400" r="170" fill="{T_OCH}"/>'
rows = [(530, 512, 1), (590, 500, 3), (650, 470, 5), (710, 470, 7), (770, 480, 9)]
for y, x, n in rows:
    b += MONO6.text("~" * n, x, y, 60, T_BONE)
b += MONO6.text("~~~", 300, 610, 60, T_GVIO) + MONO6.text("~~~~", 260, 680, 60, T_GVIO)
b += MONO6.text("~~~", 720, 650, 60, T_GVIO) + MONO6.text("~~~~", 760, 740, 60, T_GVIO)
b += fish(540, 370, 0.5, -24, VIOLET, T_OCH)
icons["c5-mono-water"] = svg(b, UMBER, grain=False)

# c6. Daylight waves: c2 on bone paper, the waves in charcoal and violet.
b = f'<circle cx="512" cy="420" r="220" fill="{SAND}" stroke="{OCHRE}" stroke-width="12"/>'
b += f'<rect x="0" y="560" width="1024" height="464" fill="{PAPER}"/>' + L(260, 566, 764, 566, INK, 12)
for y, col in ((630, INK), (700, VIOLET), (770, INK)):
    b += f'<path d="M196 {y} q40 -24 80 0 t80 0 t80 0 C520 {y} 540 700 600 700" fill="none" stroke="{col}" stroke-width="20" stroke-linecap="round"/>'
b += wave(600, 830, 700, 24, 80, INK, 26)
b += fish(540, 380, 0.5, -24, VIOLET, SAND)
icons["c6-daylight-waves"] = svg(b, PAPER)

# c7. Big leap: no sun; a large fish arcs out of a pool where two currents meet. Reads at 16 px.
b = ribbon([(180, 660), (300, 670), (380, 740), (430, 740)], 30, 64, T_GVIO)
b += ribbon([(844, 820), (740, 810), (660, 744), (594, 742)], 30, 64, T_GVIO)
b += f'<ellipse cx="512" cy="740" rx="170" ry="46" fill="{T_GVIO}"/>' + ripples(512, 736, T_BONE, ((70, 16), (130, 32)), 10)
b += fish(512, 470, 0.95, -28, T_OCH, UMBER)
icons["c7-big-leap"] = svg(b, UMBER, grain=False)

for n, s in icons.items():
    open(os.path.join(OUT, n + ".svg"), "w").write(s)
print(len(icons), "variations written")

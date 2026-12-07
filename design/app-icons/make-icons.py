"""Draws the 20 candidate app icons as 1024x1024 SVG masters (design/app-icons/svg/).

Run from the repo root after `npm ci`: python3 design/app-icons/make-icons.py
Needs fonttools and brotli (pip install fonttools brotli). Text is turned into paths, so the
SVGs need no fonts. Everything that matters sits inside the centre 640px (Android's 66/108 safe zone);
backgrounds run to the edge so any mask (iOS squircle, Android circle, Windows square) can cut them.
"""
import math, os, random
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen

ROOT = os.path.dirname(os.path.abspath(__file__))
FONTS = os.path.join(ROOT, "..", "..", "node_modules", "@fontsource")
OUT = os.path.join(ROOT, "svg")

PAPER, INK, VIOLET, SAND, OCHRE, GREEN, UMBER = "#E8E3D7", "#34302C", "#545684", "#E2C38A", "#96773D", "#356B61", "#2B2420"
# the painting's warm tones (src/app/landing/scene.ts), only on umber
T_UMB2, T_GREY, T_SLATE, T_GVIO, T_ROSE, T_OCH, T_BONE = "#4A403B", "#61554D", "#6F71A3", "#9A8FB0", "#C29A96", "#D2B27A", "#EFE9DD"
GRAIN = "#DCD6C8"

class Font:
    def __init__(self, path):
        self.f = TTFont(path)
        self.gs = self.f.getGlyphSet()
        self.cmap = self.f.getBestCmap()
        self.upm = self.f["head"].unitsPerEm
        self.cache = {}
    def glyph(self, ch):
        if ch not in self.cache:
            name = self.cmap[ord(ch)]
            pen = SVGPathPen(self.gs)
            self.gs[name].draw(pen)
            self.cache[ch] = (pen.getCommands(), self.gs[name].width)
        return self.cache[ch]
    def width(self, s, size):
        return sum(self.glyph(c)[1] for c in s) * size / self.upm
    def text(self, s, x, y, size, fill, anchor="middle"):
        """y is the baseline."""
        if anchor == "middle": x -= self.width(s, size) / 2
        k = size / self.upm
        out = []
        for c in s:
            d, adv = self.glyph(c)
            if d: out.append(f'<path d="{d}" transform="translate({x:.1f} {y:.1f}) scale({k:.4f} {-k:.4f})" fill="{fill}"/>')
            x += adv * k
        return "".join(out)

MONO = Font(os.path.join(FONTS, "ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2"))
MONO6 = Font(os.path.join(FONTS, "ibm-plex-mono/files/ibm-plex-mono-latin-600-normal.woff2"))
BARLOW = Font(os.path.join(FONTS, "barlow-semi-condensed/files/barlow-semi-condensed-latin-700-normal.woff2"))

# the logo's fish, facing right, mouth at x=+260, about 520 x 230
FISH = ('<path d="M-145.6 0 L-260 -109.2 Q-223.6 0 -260 109.2 Z"/>'
        '<path d="M-166.4 0 C-83.2 -130 124.8 -135.2 260 0 C135.2 109.2 -72.8 104 -166.4 0 Z"/>')
def fish(x, y, s=1.0, rot=0, fill=VIOLET, eye=None):
    e = f'<circle cx="150" cy="-18" r="16" fill="{eye}"/>' if eye else ""
    return f'<g transform="translate({x} {y}) rotate({rot}) scale({s})" fill="{fill}">{FISH}{e}</g>'

def svg(body, bg, grain=True):
    g = ""
    if grain:
        g = (f'<defs><pattern id="grain" width="14" height="14" patternUnits="userSpaceOnUse">'
             f'<circle cx="3" cy="4" r="1.4" fill="{GRAIN}"/><circle cx="10" cy="11" r="1.1" fill="{GRAIN}"/></pattern></defs>'
             f'<rect width="1024" height="1024" fill="url(#grain)"/>')
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">'
            f'<rect width="1024" height="1024" fill="{bg}"/>{g}{body}</svg>\n')

L = lambda x1, y1, x2, y2, c=INK, w=20, extra="": f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{c}" stroke-width="{w}" {extra}/>'
ring = lambda x, y, r, c=GREEN, w=24: f'<circle cx="{x}" cy="{y}" r="{r}" fill="none" stroke="{c}" stroke-width="{w}"/>'
dot = lambda x, y, r, c=INK: f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/>'

icons = {}

# 01 The logo, distilled: the fish on its line, the line running into dots and the verdigris ring.
icons["01-fish-on-the-line"] = svg(
    L(200, 590, 640, 590) + dot(690, 590, 12) + dot(730, 590, 12) + ring(800, 590, 44)
    + fish(430, 500, 0.74, 8), PAPER)

# 02 The confluence: three streams join one river that runs to the goal.
icons["02-three-streams"] = svg(
    '<g fill="none" stroke="#34302C" stroke-width="30" stroke-linejoin="round">'
    '<path d="M282 220 C282 400 512 420 512 560"/><path d="M512 210 L512 560"/><path d="M742 220 C742 400 512 420 512 560"/></g>'
    + L(512, 556, 512, 700, INK, 58) + dot(512, 776, 52, GREEN), PAPER)

# 03 The progress gauge's fish, in mono: ><> over water.
icons["03-ascii-fish"] = svg(
    MONO6.text("><>", 512, 560, 340, GREEN) + MONO.text("~-~~-~", 512, 720, 150, INK), PAPER)

# 04 The landing painting, as an ASCII landscape in the umber window.
def painting(cell=1024/22, ox=0, oy=0, cols=22, rows=22, horizon=10):
    rng = random.Random(7)
    ramp = " .,:;i1rsXA253hMHG9B@"
    out = []
    cx, sunr = cols / 2, 3.2
    for r in range(rows):
        for c in range(cols):
            x, y = c + 0.5, r + 0.5
            ch, col = None, None
            ds = math.hypot(x - cx, (y - horizon) * 1.1)
            ridge = horizon - 2.6 - 2.2 * abs(math.sin(x * 0.42)) - 1.4 * abs(math.sin(x * 0.17 + 1))
            if y < horizon:
                if ds < sunr: ch, col = ramp[18 - int(ds * 2)], T_OCH
                elif ds < sunr + 1.6 and rng.random() < 0.5: ch, col = ".", T_OCH
                elif y > ridge: ch, col = ramp[rng.randint(6, 12)], T_GVIO if y < ridge + 1.2 else T_SLATE
                elif rng.random() < 0.05: ch, col = ".", T_GREY
            else:
                depth = (y - horizon) / (rows - horizon)
                half = 0.4 + depth * 6.5          # river widens toward us
                bend = math.sin(depth * 3.2) * 3 * depth
                if abs(x - cx - bend) < half:
                    ch, col = rng.choice("~~-~=~"), T_BONE if rng.random() < 0.55 + depth * 0.3 else T_GVIO
                else:
                    ch, col = ramp[rng.randint(3, 9 + int(depth * 6))], T_GREY if depth < 0.45 else T_ROSE if rng.random() < 0.2 else T_UMB2
            if ch and ch != " ":
                out.append(MONO6.text(ch, ox + c * cell + cell / 2, oy + r * cell + cell * 0.78, cell * 1.05, col))
    return "".join(out)
icons["04-the-painting"] = svg(painting(), UMBER, grain=False)

# 05 The retro window: striped title bar, two squares, the river and the fish inside.
def window(x0, y0, x1, y1, bar=78):
    s = [f'<rect x="{x0}" y="{y0}" width="{x1-x0}" height="{y1-y0}" fill="{UMBER}"/>',
         f'<rect x="{x0}" y="{y0}" width="{x1-x0}" height="{bar}" fill="{PAPER}"/>']
    for i in range(5): s.append(L(x0, y0 + 11 + i * 11, x1, y0 + 11 + i * 11, INK, 3))
    for bx in (x0 + 20, x0 + 66):
        s.append(f'<rect x="{bx}" y="{y0+15}" width="34" height="34" fill="{PAPER}" stroke="{INK}" stroke-width="7"/>')
    s.append(f'<rect x="{x0}" y="{y0}" width="{x1-x0}" height="{y1-y0}" fill="none" stroke="{INK}" stroke-width="14"/>')
    s.append(L(x0, y0 + bar, x1, y0 + bar, INK, 10))
    return s
w = window(262, 262, 762, 762, 66)
icons["05-retro-window"] = svg(
    "".join(w[:2]) + "".join(w[2:-2])
    + f'<clipPath id="win"><rect x="269" y="328" width="486" height="427"/></clipPath><g clip-path="url(#win)">'
    + f'<circle cx="512" cy="590" r="96" fill="{T_OCH}"/>' + f'<rect x="262" y="590" width="500" height="200" fill="{UMBER}"/>'
    + "".join(L(290 + (i % 2) * 30, 624 + i * 30, 734 - (i % 2) * 30, 624 + i * 30, T_GREY if i % 2 else T_GVIO, 8, 'stroke-dasharray="40 20"') for i in range(4))
    + fish(512, 500, 0.42, -6, T_SLATE) + "</g>" + "".join(w[-2:]), PAPER)

# 06 Stereolab dots on lines: each line a semester, the dot moves along, the last line ends in the goal.
ys = [330, 420, 510, 600, 690]
xs = [300, 380, 470, 560, 0]
b = ""
for i, y in enumerate(ys):
    end = 700 if i == 4 else 804
    b += L(220, y, end, y, INK, 14)
    if i < 4: b += dot(xs[i], y, 30, VIOLET if i == 3 else INK)
b += ring(760, 690, 44, GREEN, 22)
icons["06-dots-on-lines"] = svg(b, PAPER)

# 07 Lettermark: a bold lowercase c on the ochre "look here first" fill, the goal in its mouth.
icons["07-ochre-c"] = svg(BARLOW.text("c", 492, 720, 720, INK) + dot(676, 520, 46, GREEN), SAND, grain=False)

# 08 Striped fish: the fish cut from parallel water lines.
stripes = "".join(L(140, y, 900, y, INK, 17) for y in range(392, 640, 30))
icons["08-striped-fish"] = svg(
    f'<clipPath id="f">{FISH.replace("<path ", "<path transform=\"translate(492 512) scale(1.12)\" ")}</clipPath>'
    f'<g clip-path="url(#f)">{stripes}</g>' + dot(660, 492, 20, PAPER) + dot(840, 512, 24, VIOLET), PAPER)

# 09 Vanishing river: the painting as flat shapes, the low sun at the end of the river.
icons["09-vanishing-river"] = svg(
    f'<circle cx="512" cy="470" r="120" fill="{SAND}" stroke="{OCHRE}" stroke-width="12"/>'
    + f'<rect x="200" y="470" width="624" height="360" fill="{PAPER}"/>'
    + L(196, 470, 828, 470, INK, 14)
    + f'<path d="M512 470 L230 820 M512 470 L794 820" stroke="{INK}" stroke-width="18" fill="none"/>'
    + "".join(L(512 - (y - 470) * 0.8 + 18, y, 512 + (y - 470) * 0.8 - 18, y, VIOLET, 6 + (y - 470) / 22) for y in (520, 585, 660, 745)), PAPER)

# 10 Drafting corners frame the fish, as they frame the question sheet.
def corners(c, a=232, len_=78, w=16, col=INK):
    s = ""
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = c + sx * a, c + sy * a
            s += f'<path d="M{x} {y - sy*len_} L{x} {y} L{x - sx*len_} {y}" fill="none" stroke="{col}" stroke-width="{w}"/>'
    return s
icons["10-drafting-corners"] = svg(corners(512) + fish(512, 512, 0.68, 0, VIOLET, PAPER), PAPER)

# 11 The gauge at night: rows of mono water on umber, the fish swimming through, dots ahead.
b = ""
for i, y in enumerate(range(150, 930, 78)):
    row = ("~-~~-" * 6)[i % 5:i % 5 + 12]
    if i == 5:
        b += MONO.text("~-~~-", 222, y, 104, T_GREY, "start") + MONO6.text("><>", 534, y, 104, T_BONE) + MONO.text(". . ", 640, y, 104, T_OCH, "start")
    else:
        b += MONO.text(row, 512, y, 104, T_UMB2 if i % 2 else T_GREY)
icons["11-gauge-at-night"] = svg(b, UMBER, grain=False)

# 12 The shore: dotted semester rules, tributaries joining the river at each one, the river reaching the ring.
b = "".join(L(200, y, 824, y, OCHRE, 12, 'stroke-dasharray="0.1 30" stroke-linecap="round"') for y in (390, 512, 634))
b += ('<g fill="none" stroke="#34302C" stroke-linejoin="round">'
      '<path d="M440 262 C440 330 500 360 500 390 L500 512 L512 634 L512 700" stroke-width="30"/>'
      '<path d="M680 268 C680 340 560 350 500 390" stroke-width="16"/>'
      '<path d="M310 420 C310 480 450 490 503 512" stroke-width="16"/>'
      '<path d="M720 552 C720 610 600 610 512 634" stroke-width="16"/></g>')
b += dot(500, 390, 20, INK) + dot(503, 512, 20, VIOLET) + dot(512, 634, 20, INK) + ring(512, 752, 44, GREEN, 26)
icons["12-the-shore"] = svg(b, PAPER)

# 13 Ring and dot: you (violet) on the line, the goal (verdigris ring) at its end. Reads at 16px.
icons["13-ring-and-dot"] = svg(L(196, 512, 500, 512, INK, 30) + dot(296, 512, 70, VIOLET) + ring(650, 512, 150, GREEN, 60), PAPER)

# 14 Three fish converge on one point: the confluence as a school.
b = ""
for k, (ang, col) in enumerate([(90, INK), (210, INK), (330, VIOLET)]):
    a = math.radians(ang)
    r = 200
    b += fish(512 + r * math.cos(a), 512 + r * math.sin(a), 0.5, ang + 180, col)
b += dot(512, 512, 38, GREEN)
icons["14-three-fish"] = svg(b, PAPER)

# 15 Halftone fish on umber: the fish made from dots, like the painting is made from glyphs.
def in_fish(x, y):
    # rough analytic fish: body ellipse + tail wedge, facing right, centred at 0,0, about 520 wide
    body = ((x - 45) / 210) ** 2 + (y / 98) ** 2 <= 1
    tail = -262 <= x <= -140 and abs(y) <= (-(x + 140)) * 0.9
    return body or tail
b = ""
step = 32
for gy in range(16, 1024, step):
    for gx in range(16 + (gy // step % 2) * 16, 1024, step):
        fx, fy = (gx - 512) / 1.0, (gy - 512) / 1.0
        inside = in_fish(fx, fy)
        eye = math.hypot(fx - 150, fy + 20) < 26
        if inside and not eye: b += dot(gx, gy, 12, T_BONE)
        else:
            near = sum(in_fish(fx + dx, fy + dy) for dx in (-40, 0, 40) for dy in (-40, 0, 40))
            b += dot(gx, gy, 3 + near * 0.7, T_SLATE if near else T_UMB2)
icons["15-halftone-fish"] = svg(b, UMBER, grain=False)

# 16 Striped arch over water: the Stereolab "n", a bridge across the river, the goal on top.
b = "".join(f'<path d="M{512-r} 600 A{r} {r} 0 0 1 {512+r} 600" fill="none" stroke="{INK}" stroke-width="22"/>' for r in (110, 160, 210, 260))
b += "".join(f'<path d="M{x0} {y} q30 -22 60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0" fill="none" stroke="{VIOLET}" stroke-width="16"/>' for x0, y in ((272, 660), (302, 718), (332, 776)))
b += dot(512, 284, 38, GREEN)
icons["16-striped-arch"] = svg(b, PAPER)

# 17 The spine from How it works: a line down the left, a dot at each step, the ring at the end.
b = L(400, 270, 400, 680, INK, 22)
for i, y in enumerate((300, 420, 540)):
    b += (dot(400, y, 34, VIOLET) if i == 2 else f'<circle cx="400" cy="{y}" r="32" fill="{PAPER}" stroke="{INK}" stroke-width="18"/>')
    b += L(468, y - 12, 740 - i * 50, y - 12, INK, 18) + L(468, y + 22, 650 - i * 40, y + 22, INK, 10)
b += ring(400, 728, 46, GREEN, 26)
icons["17-the-spine"] = svg(b, PAPER)

# 18 Leap over the sun: the low ochre sun, sliced by water lines, the fish crossing it.
b = f'<circle cx="512" cy="540" r="250" fill="{T_OCH}"/>'
for i, y in enumerate(range(560, 800, 44)):
    b += f'<rect x="200" y="{y}" width="624" height="{8 + i * 4}" fill="{UMBER}"/>'
b += f'<rect x="0" y="790" width="1024" height="240" fill="{UMBER}"/>'
b += "".join(L(250 + i * 30, 838 + i * 38, 774 - i * 30, 838 + i * 38, T_GREY, 8, 'stroke-dasharray="40 18"') for i in range(3))
b += fish(512, 440, 0.62, -18, VIOLET, T_OCH)
icons["18-leap-over-the-sun"] = svg(b, UMBER, grain=False)

# 19 Glyph river: the eight kinds of goal, in mono, narrowing into the goal.
b = MONO6.text("::@#>>", 512, 360, 120, INK) + MONO6.text("&*=", 512, 480, 120, INK) + MONO6.text("->", 512, 600, 130, VIOLET)
b += L(512, 630, 512, 670, INK, 18) + ring(512, 726, 46, GREEN, 26)
icons["19-glyph-river"] = svg(b, PAPER)

# 20 Bloom: two soft watercolour petals behind a line-drawn fish (the style's blooms, kept flat).
b = (f'<path d="M300 560 C240 380 420 280 560 340 C640 380 600 520 520 560 C430 610 330 650 300 560 Z" fill="{T_GVIO}"/>'
     f'<path d="M500 600 C560 470 760 470 790 580 C810 680 690 740 600 720 C520 700 470 680 500 600 Z" fill="{T_ROSE}"/>'
     f'<g transform="translate(512 512) scale(0.92)" fill="none" stroke="{INK}" stroke-width="18" stroke-linejoin="round">{FISH}</g>'
     + dot(650, 494, 16, INK))
icons["20-bloom"] = svg(b, PAPER)

for name, s in icons.items():
    with open(os.path.join(OUT, name + ".svg"), "w") as fh: fh.write(s)
print(len(icons), "icons written")

"""Quieter variations on 18b, "confluence below". Writes svg-18b/. Run from the repo root: python3 design/app-icons/make-icons-18b.py"""
import importlib.util, os, contextlib, io
ROOT = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("v18", os.path.join(ROOT, "make-icons-18.py"))
v = importlib.util.module_from_spec(spec)
with contextlib.redirect_stdout(io.StringIO()): spec.loader.exec_module(v)
for k in ["PAPER", "INK", "VIOLET", "SAND", "OCHRE", "GREEN", "UMBER", "T_GREY", "T_GVIO", "T_ROSE", "T_OCH", "T_BONE", "fish", "svg", "L", "dot", "sun", "FISH"]:
    globals()[k] = getattr(v, k)
OUT = os.path.join(ROOT, "svg-18b")

def streams(cols=(T_GVIO, T_BONE, T_ROSE), w=16, y=668, bottom=830, spread=282, mid=True):
    l, c, r = cols
    s = f'<g fill="none" stroke-width="{w}">'
    s += f'<path d="M{512-spread} {bottom} C{512-spread+70} {bottom-70} {460} {y+52} 512 {y}" stroke="{l}"/>'
    if mid: s += f'<path d="M512 {bottom+10} L512 {y}" stroke="{c}"/>'
    s += f'<path d="M{512+spread} {bottom} C{512+spread-70} {bottom-70} {564} {y+52} 512 {y}" stroke="{r}"/>'
    return s + "</g>"
plain = lambda cx=512, cy=470, r=240, fill=T_OCH: f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{fill}"/>'
ground = lambda y=650, col=UMBER: f'<rect x="0" y="{y}" width="1024" height="{1024-y}" fill="{col}"/>'

icons = {}
icons["b1-as-it-was"] = open(os.path.join(ROOT, "svg-18", "b-confluence-below.svg")).read()

# b2. No stripes: a plain sun; the horizon line and three colours stay.
icons["b2-plain-sun"] = svg(plain() + ground() + streams() + L(250, 660, 774, 660, T_OCH, 10) + fish(500, 400, 0.56, -18, VIOLET, T_OCH), UMBER, grain=False)

# b3. One-colour streams, no horizon line; the stripes stay.
icons["b3-bone-streams"] = svg(sun(512, 470, 240, n=3, y0=500, gap=46) + ground() + streams((T_BONE,) * 3) + fish(500, 400, 0.56, -18, VIOLET, T_OCH), UMBER, grain=False)

# b4. Bare: plain sun, bone streams, fish. Nothing else.
icons["b4-bare"] = svg(plain() + ground() + streams((T_BONE,) * 3, 20) + fish(500, 400, 0.56, -18, VIOLET, T_OCH), UMBER, grain=False)

# b5. Two streams, one river: a Y below the sun instead of three lines.
y5 = (f'<g fill="none" stroke="{T_BONE}" stroke-width="22"><path d="M300 840 C330 760 512 760 512 700"/><path d="M724 840 C694 760 512 760 512 700"/></g>'
      + L(512, 704, 512, 668, T_BONE, 30))
icons["b5-two-streams"] = svg(plain() + ground() + y5 + fish(500, 400, 0.56, -18, VIOLET, T_OCH), UMBER, grain=False)

# b6. Setting sun: a half disc on the horizon where the streams meet; the fish above it.
icons["b6-half-sun"] = svg(f'<path d="M262 640 A250 250 0 0 1 762 640 Z" fill="{T_OCH}"/>' + streams((T_BONE,) * 3, 18, y=640, bottom=830)
                           + fish(512, 330, 0.52, -18, VIOLET, UMBER), UMBER, grain=False)

# b7. Bold: fewer, thicker parts so it holds at 16 px.
icons["b7-bold"] = svg(plain(512, 450, 250) + ground(640) + streams((T_BONE,) * 3, 34, y=650, bottom=820, spread=250, mid=False) + L(512, 660, 512, 820, T_BONE, 34)
                       + fish(500, 380, 0.6, -18, VIOLET, T_OCH), UMBER, grain=False)

# b8. Up the river: the streams join into one river that runs up into the sun; the fish swims up it.
b8 = plain(512, 380, 210) + ground(560)
b8 += f'<g fill="none" stroke="{T_BONE}" stroke-width="18"><path d="M282 840 C320 740 512 740 512 650"/><path d="M742 840 C704 740 512 740 512 650"/><path d="M512 850 L512 650"/></g>'
b8 += L(512, 656, 512, 560, T_BONE, 34)
b8 += fish(560, 520, 0.42, -50, VIOLET, T_OCH)
icons["b8-up-the-river"] = svg(b8, UMBER, grain=False)

# b9. Daylight: bone paper, a setting ochre half sun, charcoal streams, violet fish.
b9 = f'<path d="M272 640 A240 240 0 0 1 752 640 Z" fill="{SAND}" stroke="{OCHRE}" stroke-width="12" stroke-linejoin="round"/>'
b9 += L(190, 646, 834, 646, INK, 14) + streams((INK,) * 3, 18, y=646, bottom=790, spread=340) + fish(512, 340, 0.5, -18, VIOLET, PAPER)
icons["b9-daylight"] = svg(b9, PAPER)

# b10. One colour, for Android themed icons: the half sun, so it never reads as a bowl on a stand.
icons["b10-one-colour"] = svg(f'<path d="M262 640 A250 250 0 0 1 762 640 Z" fill="{INK}"/>' + L(190, 646, 834, 646, INK, 16) + streams((INK,) * 3, 20, y=646, bottom=790, spread=340)
                             + fish(512, 330, 0.52, -18, INK, PAPER), PAPER, grain=False)

for n, s in icons.items():
    open(os.path.join(OUT, n + ".svg"), "w").write(s)
print(len(icons), "variations written")

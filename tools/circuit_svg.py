"""Tiny SVG generator for circuit schematics and graphs in the E&M study site.

Not used by the site at run time: run it locally and paste the printed SVG into a page.

Matches the site's existing inline-SVG conventions:
  - everything drawn in currentColor (works in light and dark mode),
  - fills that must hide wires use style="fill: var(--bg)",
  - text: sans-serif, 13px, in a <g fill="currentColor"> group,
  - output wrapped in <figure class="diagram"> with role="img" and an aria-label.

Symbols follow the College Board CED (topic 11.2.A.4.ii): battery = long/short plates
(long plate is the + terminal), bulb = circle with a filament loop, switch, capacitor =
two equal plates, resistor = zigzag, ammeter = circled A, voltmeter = circled V.

Usage:
    import sys; sys.path.insert(0, 'tools')
    from circuit_svg import Fig
    f = Fig(300, 180, "Battery and resistor in series.")
    a, b, c, d = (40, 30), (260, 30), (260, 150), (40, 150)
    f.bat(d, a, "ε", side="left", plus="end")   # + terminal toward a (the end point)
    f.R(a, b, "R", side="up")
    f.wire(b, c, d)
    print(f.figure())

Labels accept simple subscripts: "R_1", "R_{eq}", "ε_2", "I_A". Use Unicode for Greek
(ε, Ω, μ, κ, τ, Δ) and "−" (U+2212) for minus signs.
"""
import math
import re

FONT = 'font-family="sans-serif" font-size="13"'


def _fmt(v):
    s = f"{v:.1f}"
    return s[:-2] if s.endswith(".0") else s


def _esc(s):
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def label_markup(s):
    """'R_1' -> R<tspan dy=..>1</tspan>; supports R_{eq}. Returns SVG text content."""
    out = []
    pos = 0
    pat = re.compile(r"_(\{[^}]*\}|.)")
    for m in pat.finditer(s):
        out.append(_esc(s[pos:m.start()]))
        sub = m.group(1)
        if sub.startswith("{"):
            sub = sub[1:-1]
        out.append(f'<tspan dy="4" font-size="10">{_esc(sub)}</tspan><tspan dy="-4">​</tspan>')
        pos = m.end()
    out.append(_esc(s[pos:]))
    return "".join(out)


class Fig:
    def __init__(self, w, h, aria, width=None):
        self.w, self.h = w, h
        self.aria = aria
        self.width = width or w
        self.lines = []   # stroked geometry
        self.fills = []   # filled shapes / text (inside fill=currentColor group)

    # ---------- low-level ----------
    def line(self, p, q, sw=1.8, extra=""):
        self.lines.append(
            f'<line x1="{_fmt(p[0])}" y1="{_fmt(p[1])}" x2="{_fmt(q[0])}" y2="{_fmt(q[1])}" stroke-width="{sw}"{extra}/>')

    def wire(self, *pts, dashed=False):
        """Polyline wire through the given points."""
        d = " ".join(f"{_fmt(x)},{_fmt(y)}" for x, y in pts)
        dash = ' stroke-dasharray="4 3"' if dashed else ""
        self.lines.append(f'<polyline points="{d}" fill="none" stroke-width="1.8"{dash}/>')

    def text(self, x, y, s, anchor="start", size=None, italic=False):
        a = f' text-anchor="{anchor}"' if anchor != "start" else ""
        sz = f' font-size="{size}"' if size else ""
        it = ' font-style="italic"' if italic else ""
        self.fills.append(f'<text x="{_fmt(x)}" y="{_fmt(y)}"{a}{sz}{it}>{label_markup(s)}</text>')

    def dot(self, p, r=3.2):
        self.fills.append(f'<circle cx="{_fmt(p[0])}" cy="{_fmt(p[1])}" r="{r}"/>')

    def point(self, p, name, dx=6, dy=-6, anchor="start"):
        """Junction dot plus a point label such as 'P' or 'a'."""
        self.dot(p)
        self.text(p[0] + dx, p[1] + dy, name, anchor=anchor)

    # ---------- geometry helpers ----------
    @staticmethod
    def _axis(p1, p2):
        dx, dy = p2[0] - p1[0], p2[1] - p1[1]
        L = math.hypot(dx, dy)
        u = (dx / L, dy / L)
        n = (-u[1], u[0])
        c = ((p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2)
        return c, u, n, L

    @staticmethod
    def _at(c, u, n, t, s=0.0):
        return (c[0] + u[0] * t + n[0] * s, c[1] + u[1] * t + n[1] * s)

    def _leads(self, p1, p2, half):
        c, u, n, L = self._axis(p1, p2)
        a = self._at(c, u, n, -half)
        b = self._at(c, u, n, half)
        self.line(p1, a)
        self.line(b, p2)
        return c, u, n

    def _label(self, p1, p2, s, side, clear):
        if not s:
            return
        c, u, n, L = self._axis(p1, p2)
        horizontal = abs(u[0]) > 0.5
        if side is None:
            side = "up" if horizontal else "right"
        if side == "up":
            self.text(c[0], c[1] - clear - 5, s, anchor="middle")
        elif side == "down":
            self.text(c[0], c[1] + clear + 15, s, anchor="middle")
        elif side == "left":
            self.text(c[0] - clear - 5, c[1] + 4.5, s, anchor="end")
        elif side == "right":
            self.text(c[0] + clear + 5, c[1] + 4.5, s, anchor="start")

    # ---------- elements (p1 -> p2 must be horizontal or vertical) ----------
    def R(self, p1, p2, label=None, side=None, length=36, amp=6):
        """Resistor (zigzag)."""
        c, u, n = self._leads(p1, p2, length / 2)
        N = 6
        pts = [self._at(c, u, n, -length / 2)]
        for j in range(1, N + 1):
            t = -length / 2 + length * (2 * j - 1) / (2 * N)
            pts.append(self._at(c, u, n, t, amp if j % 2 else -amp))
        pts.append(self._at(c, u, n, length / 2))
        d = " ".join(f"{_fmt(x)},{_fmt(y)}" for x, y in pts)
        self.lines.append(f'<polyline points="{d}" fill="none" stroke-width="1.8" stroke-linejoin="round"/>')
        self._label(p1, p2, label, side, amp + 2)

    def bat(self, p1, p2, label=None, side=None, plus="end", signs=True, cells=1):
        """Battery. plus='end' puts the + (long) plate toward p2; plus='start' toward p1."""
        gap = 7
        span = gap * (2 * cells - 1)
        c, u, n = self._leads(p1, p2, span / 2)
        sgn = 1 if plus == "end" else -1
        for k in range(2 * cells):
            t = (-span / 2 + gap * k) * sgn
            long_plate = (k % 2 == 1)  # last plate in direction of + is long
            hh = 13 if long_plate else 6.5
            sw = 1.8 if long_plate else 4
            self.line(self._at(c, u, n, t, -hh), self._at(c, u, n, t, hh), sw=sw)
        if signs:
            horizontal = abs(u[0]) > 0.5
            tp = (span / 2 + 6) * sgn
            tm = -(span / 2 + 6) * sgn
            if horizontal:
                pp = self._at(c, u, n, tp)
                pm = self._at(c, u, n, tm)
                self.text(pp[0], pp[1] - 9, "+", anchor="middle", size=12)
                self.text(pm[0], pm[1] - 9, "−", anchor="middle", size=12)
            else:
                pp = self._at(c, u, n, tp)
                pm = self._at(c, u, n, tm)
                self.text(pp[0] - 17, pp[1] + 4, "+", anchor="middle", size=12)
                self.text(pm[0] - 17, pm[1] + 4, "−", anchor="middle", size=12)
        if label and side is None:
            side = "up" if abs(u[0]) > 0.5 else "right"
        # keep the label clear of the +/− signs (they sit on the up/left side)
        if signs and side in ("up", "left"):
            self._label(p1, p2, label, side, 22)
        else:
            self._label(p1, p2, label, side, 14)

    def cap(self, p1, p2, label=None, side=None):
        gap = 8
        c, u, n = self._leads(p1, p2, gap / 2)
        for t in (-gap / 2, gap / 2):
            self.line(self._at(c, u, n, t, -12), self._at(c, u, n, t, 12), sw=2.6)
        self._label(p1, p2, label, side, 13)

    def bulb(self, p1, p2, label=None, side=None, r=11):
        c, u, n = self._leads(p1, p2, r)
        self.lines.append(f'<circle cx="{_fmt(c[0])}" cy="{_fmt(c[1])}" r="{r}" stroke-width="1.8" style="fill: var(--bg)"/>')
        a = self._at(c, u, n, -r)
        b = self._at(c, u, n, r)
        f1 = self._at(c, u, n, -4)
        f2 = self._at(c, u, n, 4)
        # filament: straight in, a loop, straight out
        self.lines.append(
            f'<path d="M{_fmt(a[0])} {_fmt(a[1])} L{_fmt(f1[0])} {_fmt(f1[1])} '
            f'A4.6 4.6 0 1 1 {_fmt(f2[0])} {_fmt(f2[1])} L{_fmt(b[0])} {_fmt(b[1])}" fill="none" stroke-width="1.4"/>')
        self._label(p1, p2, label, side, r + 1)

    def sw(self, p1, p2, label=None, side=None, closed=False):
        half = 13
        c, u, n = self._leads(p1, p2, half)
        a = self._at(c, u, n, -half)
        b = self._at(c, u, n, half)
        if closed:
            self.line(a, b)
        else:
            # blade lifts toward the 'up' / 'left' side
            sgn = -1 if abs(u[0]) > 0.5 else 1
            tip = self._at(c, u, n, half - 2, 0)
            tip = (tip[0] + (0 if abs(u[0]) > 0.5 else -12), tip[1] + (-12 if abs(u[0]) > 0.5 else 0))
            self.line(a, tip)
        for p in (a, b):
            self.lines.append(f'<circle cx="{_fmt(p[0])}" cy="{_fmt(p[1])}" r="2.6" stroke-width="1.4" style="fill: var(--bg)"/>')
        if label and side is None:
            side = "up" if abs(u[0]) > 0.5 else "left"
        self._label(p1, p2, label, side, 14)

    def meter(self, p1, p2, letter, label=None, side=None, r=11):
        c, u, n = self._leads(p1, p2, r)
        self.lines.append(f'<circle cx="{_fmt(c[0])}" cy="{_fmt(c[1])}" r="{r}" stroke-width="1.8" style="fill: var(--bg)"/>')
        self.fills.append(f'<text x="{_fmt(c[0])}" y="{_fmt(c[1] + 4.5)}" text-anchor="middle" font-size="13">{letter}</text>')
        self._label(p1, p2, label, side, r + 1)

    # ---------- annotations ----------
    def arrow(self, p, direction, label=None, side=None, size=6):
        """Small filled triangle on a wire showing current direction, with optional label."""
        x, y = p
        s = size
        pts = {
            "right": [(x + s, y), (x - s, y - s * 0.7), (x - s, y + s * 0.7)],
            "left": [(x - s, y), (x + s, y - s * 0.7), (x + s, y + s * 0.7)],
            "down": [(x, y + s), (x - s * 0.7, y - s), (x + s * 0.7, y - s)],
            "up": [(x, y - s), (x - s * 0.7, y + s), (x + s * 0.7, y + s)],
        }[direction]
        d = " ".join(f"{_fmt(a)},{_fmt(b)}" for a, b in pts)
        self.fills.append(f'<polygon points="{d}"/>')
        if label:
            if side is None:
                side = "up" if direction in ("left", "right") else "right"
            if side == "up":
                self.text(x, y - 10, label, anchor="middle")
            elif side == "down":
                self.text(x, y + 20, label, anchor="middle")
            elif side == "left":
                self.text(x - 11, y + 4.5, label, anchor="end")
            else:
                self.text(x + 11, y + 4.5, label)

    def vec(self, p, q, label=None, lx=0, ly=0, sw=1.5):
        """A free arrow from p to q (e.g., a field or drift-velocity arrow)."""
        c, u, n, L = self._axis(p, q)
        head = 7
        base = (q[0] - u[0] * head, q[1] - u[1] * head)
        self.line(p, base, sw=sw)
        h1 = (base[0] + n[0] * 3.5, base[1] + n[1] * 3.5)
        h2 = (base[0] - n[0] * 3.5, base[1] - n[1] * 3.5)
        self.fills.append(f'<polygon points="{_fmt(q[0])},{_fmt(q[1])} {_fmt(h1[0])},{_fmt(h1[1])} {_fmt(h2[0])},{_fmt(h2[1])}"/>')
        if label:
            self.text(q[0] + lx, q[1] + ly, label)

    def ground(self, p):
        x, y = p
        self.line((x, y), (x, y + 8))
        self.line((x - 9, y + 8), (x + 9, y + 8))
        self.line((x - 6, y + 12), (x + 6, y + 12))
        self.line((x - 3, y + 16), (x + 3, y + 16))

    def raw(self, svg_fragment, filled=False):
        (self.fills if filled else self.lines).append(svg_fragment)

    # ---------- graphs ----------
    def axes(self, ox, oy, w, h, xr, yr, xlabel="", ylabel="", xticks=(), yticks=(), grid=False):
        """Draw axes with origin at pixel (ox, oy); data range xr=(x0,x1), yr=(y0,y1).
        If yr[0] < 0 the horizontal axis is drawn at y = 0. Returns a mapper m(x, y) -> (px, py)."""
        def m(x, y):
            return (ox + (x - xr[0]) / (xr[1] - xr[0]) * w, oy - (y - yr[0]) / (yr[1] - yr[0]) * h)
        y0 = 0 if yr[0] < 0 < yr[1] else yr[0]
        ax0 = m(xr[0], y0)
        if grid:
            for v, _ in xticks:
                self.line(m(v, yr[0]), m(v, yr[1]), sw=0.6, extra=' stroke-opacity="0.3"')
            for v, _ in yticks:
                self.line(m(xr[0], v), m(xr[1], v), sw=0.6, extra=' stroke-opacity="0.3"')
        # horizontal axis
        self.line(ax0, (ox + w + 8, ax0[1]), sw=1.3)
        self.fills.append(f'<polygon points="{_fmt(ox + w + 14)},{_fmt(ax0[1])} {_fmt(ox + w + 6)},{_fmt(ax0[1] - 3.5)} {_fmt(ox + w + 6)},{_fmt(ax0[1] + 3.5)}"/>')
        # vertical axis
        self.line((ox, oy), (ox, oy - h - 8), sw=1.3)
        self.fills.append(f'<polygon points="{_fmt(ox)},{_fmt(oy - h - 14)} {_fmt(ox - 3.5)},{_fmt(oy - h - 6)} {_fmt(ox + 3.5)},{_fmt(oy - h - 6)}"/>')
        for v, s in xticks:
            p = m(v, y0)
            self.line((p[0], p[1] - 3), (p[0], p[1] + 3), sw=1.2)
            if s:
                self.text(p[0], p[1] + 16, s, anchor="middle", size=11)
        for v, s in yticks:
            p = m(xr[0], v)
            self.line((p[0] - 3, p[1]), (p[0] + 3, p[1]), sw=1.2)
            if s:
                self.text(p[0] - 6, p[1] + 4, s, anchor="end", size=11)
        if xlabel:
            self.text(ox + w + 2, ax0[1] + 30 if xticks else ax0[1] + 18, xlabel, anchor="end", size=12)
        if ylabel:
            self.text(ox + 8, oy - h - 6, ylabel, size=12)
        return m

    def plot(self, m, pts, dashed=False, sw=2):
        d = " ".join(f"{_fmt(m(x, y)[0])},{_fmt(m(x, y)[1])}" for x, y in pts)
        dash = ' stroke-dasharray="5 4"' if dashed else ""
        self.lines.append(f'<polyline points="{d}" fill="none" stroke-width="{sw}" stroke-linejoin="round"{dash}/>')

    def curve(self, m, f, x0, x1, n=60, **kw):
        self.plot(m, [(x0 + (x1 - x0) * i / n, f(x0 + (x1 - x0) * i / n)) for i in range(n + 1)], **kw)

    def data(self, m, pts, r=3):
        for x, y in pts:
            p = m(x, y)
            self.fills.append(f'<circle cx="{_fmt(p[0])}" cy="{_fmt(p[1])}" r="{r}"/>')

    # ---------- output ----------
    def svg(self, indent="  "):
        aria = self.aria.replace('"', "&quot;")
        out = [f'<svg viewBox="0 0 {self.w} {self.h}" width="{self.width}" role="img" aria-label="{aria}">']
        out.append(f'{indent}<g stroke="currentColor" stroke-linecap="round">')
        out += [f"{indent}{indent}{s}" for s in self.lines]
        out.append(f"{indent}</g>")
        out.append(f'{indent}<g fill="currentColor" {FONT}>')
        out += [f"{indent}{indent}{s}" for s in self.fills]
        out.append(f"{indent}</g>")
        out.append("</svg>")
        return "\n".join(out)

    def figure(self, base_indent="      ", caption=None):
        body = self.svg()
        lines = [f"{base_indent}<figure class=\"diagram\">"]
        lines += [f"{base_indent}  {l}" for l in body.split("\n")]
        if caption:
            lines.append(f"{base_indent}  <figcaption>{caption}</figcaption>")
        lines.append(f"{base_indent}</figure>")
        return "\n".join(lines)


def preview_html(figs, title="preview", css="../assets/style.css"):
    """Wrap several figure strings in a standalone page that uses the site's CSS.
    Save it in the repo's tools/ folder (so the relative CSS path works) and open it in a browser."""
    body = "\n".join(figs)
    return (f'<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="{css}">'
            f'<title>{title}</title></head><body><main class="wrap">{body}</main></body></html>')

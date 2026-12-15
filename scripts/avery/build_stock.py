#!/usr/bin/env python3
"""
Builds src/data/avery-stock.json from Avery's own published templates (https://www.avery.com/templates/<code>).

For every template code listed on Avery's category pages it
  1. reads the template page: what the product is, its nominal size, labels per sheet and the product numbers that share the layout,
  2. downloads Avery's blank PDF template and MEASURES the outline of every label (positions in points, 72 per inch),
  3. cross-checks the two (the count of outlines against "N per sheet", the outline size against the nominal size).
Nothing is typed in by hand. Entries that fail a check are reported and left out so they can be looked at.

Needs: python3, pdfplumber. Usage: python3 scripts/avery/build_stock.py [cache-dir] [--refresh]
Be gentle with the server: one request every second, and files are cached.
"""
import html, io, json, os, re, sys, time, urllib.request
from fractions import Fraction

CACHE = next((a for a in sys.argv[1:] if not a.startswith("--")), "/tmp/avery-cache")
REFRESH = "--refresh" in sys.argv
os.makedirs(CACHE, exist_ok=True)
UA = {"User-Agent": "Mozilla/5.0 (SheetShow stock-size builder; contact via the repository)"}
OUT = os.path.join(os.path.dirname(__file__), "..", "..", "src", "data", "avery-stock.json")

# Avery's category pages (the first screen of each is its featured templates). Priority decides which tab a code lands on.
CATEGORIES = [
    ("address-shipping-labels", "Address & shipping"), ("file-folder-labels", "File folder"), ("name-tags-badges", "Name badges"),
    ("business-cards", "Business cards"), ("cd-dvd", "CD & DVD"), ("tickets-tags", "Tickets & tags"), ("cards", "Cards & postcards"),
    ("round-labels", "Round"), ("square-labels", "Square"), ("rectangle-labels", "Rectangle"),
]

def get(url, name, binary=False):
    path = os.path.join(CACHE, name)
    if os.path.exists(path) and not REFRESH:
        return open(path, "rb").read() if binary else open(path, encoding="utf-8").read()
    time.sleep(1.0)
    req = urllib.request.Request(url, headers=UA)
    data = urllib.request.urlopen(req, timeout=60).read()
    open(path, "wb").write(data)
    return data if binary else data.decode("utf-8", "replace")

def text_lines(page):
    t = re.sub(r"<script.*?</script>|<style.*?</style>", "", page, flags=re.S)
    t = html.unescape(re.sub(r"<[^>]+>", "\n", t))
    return [l.strip() for l in t.split("\n") if l.strip()]

def parse_inches(s):
    """'2-5/8"' -> 2.625, '3-1/2' -> 3.5, '1"' -> 1.0, '2.5' -> 2.5"""
    s = s.replace('"', "").replace("″", "").strip()
    m = re.match(r"^(\d+)-(\d+)/(\d+)$", s)
    if m: return int(m[1]) + float(Fraction(int(m[2]), int(m[3])))
    m = re.match(r"^(\d+)/(\d+)$", s)
    if m: return float(Fraction(int(m[1]), int(m[2])))
    return float(s)

def parse_page(code, page):
    lines = text_lines(page)
    title = re.search(r"<title>([^<]*)</title>", page)
    title = html.unescape(title.group(1)) if title else ""
    # "Address Labels" / '1" x 2-5/8"' / "30 per sheet" / ", White"
    idx = next((i for i, l in enumerate(lines) if re.fullmatch(r"\d+ per sheet", l)), None)
    if idx is None: return None
    per = int(lines[idx].split()[0])
    size = lines[idx - 1]
    kind = lines[idx - 2]
    material = lines[idx + 1].lstrip(", ").strip() if idx + 1 < len(lines) and lines[idx + 1].startswith(",") else ""
    compat = []
    for i, l in enumerate(lines):
        if l.startswith("Template Compatibility For"):
            for nxt in lines[i + 1:i + 6]:
                if re.match(r"^[\dA-Za-z, ]+$", nxt) and "," in nxt:
                    compat = [c.strip() for c in nxt.split(",") if c.strip()]
                    break
            break
    pdf = re.search(r"https://s3\.amazonaws\.com/avery[^\"\\ ]*/pdf/[A-Za-z0-9_\-]+\.pdf", page)
    return dict(code=code, title=title, kind=kind, nominal=size, perSheet=per, material=material, compat=compat, pdf=pdf.group(0) if pdf else None)

def nominal_dims(size):
    """The numbers in '1" x 2-5/8"' or '2" round' or '1.5" x 3-1/2"' (unordered)."""
    nums = [parse_inches(x) for x in re.findall(r"\d+(?:-\d+/\d+|/\d+|\.\d+)?", size.replace('"', " "))]
    return nums

def measure(pdf_bytes):
    import pdfplumber
    pdf = pdfplumber.open(io.BytesIO(pdf_bytes))
    p = pdf.pages[0]
    shapes = []
    for r in p.rects + p.curves:
        w, h = r["x1"] - r["x0"], r["bottom"] - r["top"]
        if w > p.width * 0.9 and h > p.height * 0.9: continue          # the page border, not a label
        if w < 10 or h < 10: continue                                   # crop marks and registration ticks
        shapes.append(r)
    return p.width, p.height, shapes

def layout(shapes):
    xs = sorted({round(s["x0"], 1) for s in shapes}); ys = sorted({round(s["top"], 1) for s in shapes})
    cols, rows = len(xs), len(ys)
    pitch = lambda v: (round(sum(b - a for a, b in zip(v, v[1:])) / (len(v) - 1), 3), max(b - a for a, b in zip(v, v[1:])) - min(b - a for a, b in zip(v, v[1:]))) if len(v) > 1 else (0.0, 0.0)
    (px, ex), (py, ey) = pitch(xs), pitch(ys)
    w = max(s["x1"] - s["x0"] for s in shapes); h = max(s["bottom"] - s["top"] for s in shapes)
    s0 = min(shapes, key=lambda s: (s["top"], s["x0"]))
    pts = s0.get("pts") or []
    radius = 0.0
    if pts:
        ux = sorted({round(p[0], 2) for p in pts})
        if len(ux) >= 3: radius = ux[1] - ux[0]
    kind = "round" if abs(w - h) < 1.0 and radius >= min(w, h) / 2 - 1 else "rect"
    return dict(cols=cols, rows=rows, pitchX=px, pitchY=py, irregular=max(ex, ey) > 1.0, w=w, h=h, left=min(xs), top=min(ys), radius=radius, shape=kind, count=len(shapes))

def main():
    wanted = {}
    for slug, label in CATEGORIES:
        page = get(f"https://www.avery.com/templates/category/{slug}", f"cat-{slug}.html")
        for code in dict.fromkeys(re.findall(r'href="/templates/([0-9A-Za-z\-]+)"', page)):
            if code in ("designs",) or code.startswith("presta-") or code.startswith("category"): continue
            wanted.setdefault(code, label)
    print(f"{len(wanted)} templates to read", file=sys.stderr)
    out, skipped = [], []
    for code, category in wanted.items():
        try:
            page = get(f"https://www.avery.com/templates/{code}", f"t-{code}.html")
            info = parse_page(code, page)
            if not info or not info["pdf"]: skipped.append((code, "no page data or PDF")); continue
            pw, ph, shapes = measure(get(info["pdf"], f"t-{code}.pdf", binary=True))
            if not shapes: skipped.append((code, "no label outlines in the PDF")); continue
            g = layout(shapes)
            problems = []
            if g["count"] != info["perSheet"]: problems.append(f"PDF has {g['count']} outlines, page says {info['perSheet']} per sheet")
            if g["irregular"]: problems.append("uneven pitch")
            nom = nominal_dims(info["nominal"])
            note = ""
            def snap(v):  # the die-cut size on Avery's page when the outline (drawn to 0.01 in) agrees with it
                return next((n for n in nom if abs(n - v) <= 0.0105), v)
            wi, hi = snap(g["w"] / 72), snap(g["h"] / 72)
            if not any(abs(n - wi) <= 0.0105 for n in nom) or not any(abs(n - hi) <= 0.0105 for n in nom):
                note = f"cut {wi:.3f} x {hi:.3f} in, which differs from the nominal size on Avery's page"
            if problems: skipped.append((code, "; ".join(problems))); continue
            r3 = lambda v: round(v / 72, 4)
            # The die-cut size is the nominal one on the page when the drawn outline is within 0.01 in of it (the outline is drawn to 0.01).
            out.append(dict(
                code=code, category=category, name=info["kind"], nominal=info["nominal"], material=info["material"],
                perSheet=info["perSheet"], shape=g["shape"], pageWidth=round(pw / 72, 3), pageHeight=round(ph / 72, 3),
                columns=g["cols"], rows=g["rows"], width=round(wi, 4), height=round(hi, 4), marginX=r3(g["left"]), marginY=r3(g["top"]),
                pitchX=r3(g["pitchX"]), pitchY=r3(g["pitchY"]), cornerRadius=round(g["radius"] / 72, 4),
                sizeNote=note, alsoSoldAs=[c for c in info["compat"] if c != code], source=f"https://www.avery.com/templates/{code}", pdf=info["pdf"],
            ))
        except Exception as e:  # keep going; report at the end
            skipped.append((code, f"{type(e).__name__}: {e}"))
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump({"source": "https://www.avery.com/templates", "method": "label outlines measured from Avery's blank PDF templates; counts and sizes cross-checked against each template page", "templates": out}, open(OUT, "w"), indent=1)
    print(f"wrote {len(out)} templates to {OUT}", file=sys.stderr)
    for code, why in skipped: print(f"SKIPPED {code}: {why}", file=sys.stderr)

if __name__ == "__main__":
    main()

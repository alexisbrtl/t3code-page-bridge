# /// script
# dependencies = ["pillow"]
# ///
"""Génère les icônes PNG de l'extension.

- icon-*.png : icône neutre (fiche, pages non prises en charge) ;
- tldr-*, video-*, review-* : icône de la barre d'outils selon le type de page ;
- sent-*, failed-* : retour bref après un envoi.

« squeeze » = deux flèches qui compressent le contenu vers une ligne centrale (l'idée du TLDR).
Usage : uv run scripts/make-icons.py
"""
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "extension" / "icons"
B = 1024  # dessin en grand puis réduction pour un bon anticrénelage
FG = "#ffffff"
W = 96  # épaisseur des traits (≈1,5 px à 16 px)

# Mêmes couleurs que MODES dans classify.js.
NEUTRAL = "#1f2933"
TLDR = "#4c6ef5"
VIDEO = "#e03131"
REVIEW = "#2f9e44"
FAILED = "#868e96"


def base(bg):
    img = Image.new("RGBA", (B, B), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((0, 0, B - 1, B - 1), radius=int(B * 0.22), fill=bg)
    return img, d


def arrow(d, x, y_from, y_to):
    """Flèche verticale de y_from vers y_to, pointe pleine."""
    direction = 1 if y_to > y_from else -1
    head = 170
    shaft_end = y_to - direction * head * 0.6
    d.line((x, y_from, x, shaft_end), fill=FG, width=W)
    d.polygon(
        [(x - head, y_to - direction * head), (x + head, y_to - direction * head), (x, y_to)],
        fill=FG,
    )


def squeeze(bg):
    img, d = base(bg)
    cx, cy = B // 2, B // 2
    gap = 70  # espace entre les pointes et la ligne centrale
    d.rounded_rectangle((180, cy - W // 2, B - 180, cy + W // 2), radius=W // 2, fill=FG)
    arrow(d, cx, 120, cy - W // 2 - gap)
    arrow(d, cx, B - 120, cy + W // 2 + gap)
    return img


def review(bg):
    """Loupe : examiner les changements."""
    img, d = base(bg)
    t = int(W * 1.25)
    cx, cy, r = 430, 430, 250
    d.ellipse((cx - r, cy - r, cx + r, cy + r), outline=FG, width=t)
    # manche
    d.line((cx + r * 0.72, cy + r * 0.72, 860, 860), fill=FG, width=int(t * 1.25))
    d.ellipse((860 - t * 0.62, 860 - t * 0.62, 860 + t * 0.62, 860 + t * 0.62), fill=FG)
    return img


def check(bg):
    img, d = base(bg)
    t = int(W * 1.5)
    pts = [(250, 530), (440, 720), (790, 330)]
    d.line(pts, fill=FG, width=t, joint="curve")
    for x, y in (pts[0], pts[-1]):
        d.ellipse((x - t / 2, y - t / 2, x + t / 2, y + t / 2), fill=FG)
    return img


def cross(bg):
    img, d = base(bg)
    t = int(W * 1.5)
    a, b = 320, B - 320
    d.line((a, a, b, b), fill=FG, width=t)
    d.line((a, b, b, a), fill=FG, width=t)
    for x, y in ((a, a), (b, b), (a, b), (b, a)):
        d.ellipse((x - t / 2, y - t / 2, x + t / 2, y + t / 2), fill=FG)
    return img


def save(img, name, sizes):
    for size in sizes:
        path = OUT / f"{name}-{size}.png"
        img.resize((size, size), Image.LANCZOS).save(path, optimize=True)
        print(path)


OUT.mkdir(parents=True, exist_ok=True)
save(squeeze(NEUTRAL), "icon", (16, 32, 48, 128))
TOOLBAR = (16, 32)
save(squeeze(TLDR), "tldr", TOOLBAR)
save(squeeze(VIDEO), "video", TOOLBAR)
save(review(REVIEW), "review", TOOLBAR)
save(check(REVIEW), "sent", TOOLBAR)
save(cross(FAILED), "failed", TOOLBAR)

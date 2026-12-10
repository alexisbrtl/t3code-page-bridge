# /// script
# dependencies = ["pillow"]
# ///
"""Génère les icônes PNG du bouton : « squeeze », deux flèches qui compressent
le contenu vers une ligne centrale (l'idée du TLDR).
Usage : uv run scripts/make-icons.py
"""
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "extension" / "icons"
B = 1024  # dessin en grand puis réduction pour un bon anticrénelage
BG = "#1f2933"
FG = "#ffffff"
W = 96  # épaisseur des traits (≈1,5 px à 16 px)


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


img = Image.new("RGBA", (B, B), (0, 0, 0, 0))
d = ImageDraw.Draw(img)
d.rounded_rectangle((0, 0, B - 1, B - 1), radius=int(B * 0.22), fill=BG)

cx, cy = B // 2, B // 2
gap = 70  # espace entre les pointes et la ligne centrale
d.rounded_rectangle((180, cy - W // 2, B - 180, cy + W // 2), radius=W // 2, fill=FG)
arrow(d, cx, 120, cy - W // 2 - gap)
arrow(d, cx, B - 120, cy + W // 2 + gap)

OUT.mkdir(parents=True, exist_ok=True)
for size in (16, 32, 48, 128):
    img.resize((size, size), Image.LANCZOS).save(OUT / f"icon-{size}.png", optimize=True)
    print(OUT / f"icon-{size}.png")

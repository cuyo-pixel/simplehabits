#!/usr/bin/env python3
"""Generate the simplehabits icon set: green tile acting as a face."""

from pathlib import Path

from PIL import Image, ImageDraw

SIZE = 64
SS = 16  # supersampling factor
STROKE = 5.0
TILE = "#9ece6a"
INK = "#08120a"
TILE_RGB = (158, 206, 106)
INK_RGB = (8, 18, 10)
RADIUS = 14.0
MASKABLE_SCALE = 0.82

EYES = ((25.0, 25.0, 3.2), (39.0, 25.0, 3.2))
SMILE = ((21.0, 38.0), (32.0, 48.0), (43.0, 38.0))

SVG = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {SIZE} {SIZE}" role="img" aria-label="simplehabits">
  <rect width="{SIZE}" height="{SIZE}" rx="{RADIUS:g}" fill="{TILE}"/>
  <g fill="{INK}">
    <circle cx="{EYES[0][0]:g}" cy="{EYES[0][1]:g}" r="{EYES[0][2]:g}"/>
    <circle cx="{EYES[1][0]:g}" cy="{EYES[1][1]:g}" r="{EYES[1][2]:g}"/>
  </g>
  <path d="M{SMILE[0][0]:g} {SMILE[0][1]:g} Q{SMILE[1][0]:g} {SMILE[1][1]:g} {SMILE[2][0]:g} {SMILE[2][1]:g}"
        fill="none" stroke="{INK}" stroke-width="{STROKE:g}" stroke-linecap="round"/>
</svg>
"""


def render(px: int, rounded: bool = True, scale: float = 1.0) -> Image.Image:
    k = (px / SIZE) * SS
    img = Image.new("RGBA", (px * SS, px * SS), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    if rounded:
        draw.rounded_rectangle([0, 0, SIZE * k - 1, SIZE * k - 1], radius=RADIUS * k, fill=TILE_RGB)
    else:
        draw.rectangle([0, 0, SIZE * k, SIZE * k], fill=TILE_RGB)

    mid = SIZE / 2
    width = max(1, round(STROKE * k * scale))

    def pt(x: float, y: float) -> tuple[float, float]:
        if scale != 1.0:
            x = mid + (x - mid) * scale
            y = mid + (y - mid) * scale
        return x * k, y * k

    for cx, cy, r in EYES:
        x, y = pt(cx, cy)
        rr = r * k * scale
        draw.ellipse([x - rr, y - rr, x + rr, y + rr], fill=INK_RGB)

    (x0, y0), (cx, cy), (x1, y1) = SMILE
    curve = []
    for step in range(41):
        t = step / 40
        u = 1 - t
        curve.append(pt(u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1))
    draw.line(curve, fill=INK_RGB, width=width, joint="curve")
    for x, y in (curve[0], curve[-1]):
        rr = width / 2
        draw.ellipse([x - rr, y - rr, x + rr, y + rr], fill=INK_RGB)

    return img.resize((px, px), Image.LANCZOS)


def main() -> None:
    root = Path(__file__).resolve().parent.parent
    out = root / "public"
    (out / "favicon.svg").write_text(SVG, encoding="utf-8")
    for name, px in (("favicon-32.png", 32), ("favicon-192.png", 192), ("apple-touch-icon.png", 180)):
        render(px).save(out / name)
    render(512).save(out / "icon-512.png")
    render(512, rounded=False, scale=MASKABLE_SCALE).save(out / "icon-maskable-512.png")
    render(256).save(out / "favicon.ico", sizes=[(32, 32), (48, 48), (64, 64), (256, 256)])
    print("icons written to", out)


if __name__ == "__main__":
    main()

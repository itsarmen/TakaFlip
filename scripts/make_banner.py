#!/usr/bin/env python3
"""Generate the README banner for TakaFlip.

Usage: python scripts/make_banner.py
Output: assets/banner.png
"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H = 1280, 400
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "banner.png"

TEAL = (20, 184, 166)
BLUE = (37, 99, 235)
FONT_DIR = Path("C:/Windows/Fonts")

TAKA = "\u09F3"      # ৳
ARROW = "\u2192"     # →


def load_font(names, size):
    for name in names:
        path = FONT_DIR / name
        if path.exists():
            return ImageFont.truetype(str(path), size)
    return ImageFont.load_default()


def gradient(width, height, c1, c2):
    img = Image.new("RGB", (width, height))
    draw = ImageDraw.Draw(img)
    for x in range(width):
        t = x / (width - 1)
        color = (
            round(c1[0] + (c2[0] - c1[0]) * t),
            round(c1[1] + (c2[1] - c1[1]) * t),
            round(c1[2] + (c2[2] - c1[2]) * t),
        )
        draw.line([(x, 0), (x, height)], fill=color)
    return img


def glow(width, height, cx, cy, radius, color):
    layer = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    steps = 60
    for i in range(steps, 0, -1):
        r = radius * i / steps
        alpha = int(color[3] * (1 - i / steps) ** 2)
        draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(*color[:3], alpha))
    return layer.filter(ImageFilter.GaussianBlur(45))


def main():
    base = gradient(W, H, TEAL, BLUE).convert("RGBA")
    base = Image.alpha_composite(base, glow(W, H, 170, 170, 320, (255, 255, 255, 70)))
    base = Image.alpha_composite(base, glow(W, H, 1120, 60, 300, (255, 255, 255, 30)))

    mask = Image.new("L", (W, H), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, W - 1, H - 1], radius=40, fill=255)
    base.putalpha(mask)

    draw = ImageDraw.Draw(base)

    # Taka badge
    draw.ellipse([80, 100, 300, 320], fill=(255, 255, 255, 26), outline=(255, 255, 255, 90), width=3)
    symbol_font = load_font(["NirmalaB.ttf", "Nirmala.ttf", "seguisym.ttf"], 150)
    bbox = draw.textbbox((0, 0), TAKA, font=symbol_font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    draw.text((190 - tw / 2 - bbox[0], 210 - th / 2 - bbox[1]), TAKA,
              font=symbol_font, fill=(255, 255, 255, 245))

    # Title and subtitle
    title_font = load_font(["segoeuib.ttf", "seguisb.ttf", "arialbd.ttf"], 118)
    draw.text((340, 88), "TakaFlip", font=title_font, fill=(255, 255, 255, 255))

    sub_font = load_font(["segoeui.ttf", "arial.ttf"], 34)
    draw.text((344, 234), f"Bikroy BDT {ARROW} USD / GEL price converter",
              font=sub_font, fill=(255, 255, 255, 220))

    # Feature pills
    pill_font = load_font(["segoeui.ttf", "arial.ttf"], 24)
    labels = [f"BDT {ARROW} USD", f"BDT {ARROW} GEL", "one-click"]
    x, y, height, pad = 344, 304, 44, 18
    for label in labels:
        b = draw.textbbox((0, 0), label, font=pill_font)
        text_w, text_h = b[2] - b[0], b[3] - b[1]
        width = text_w + pad * 2
        draw.rounded_rectangle([x, y, x + width, y + height], radius=height / 2,
                               fill=(255, 255, 255, 34), outline=(255, 255, 255, 80), width=2)
        draw.text((x + pad, y + (height - text_h) / 2 - b[1]), label,
                  font=pill_font, fill=(255, 255, 255, 235))
        x += width + 12

    # Footer
    footer_font = load_font(["segoeui.ttf", "arial.ttf"], 20)
    footer = "github.com/itsarmen/TakaFlip"
    fb = draw.textbbox((0, 0), footer, font=footer_font)
    draw.text((W - 64 - (fb[2] - fb[0]), H - 40), footer,
              font=footer_font, fill=(255, 255, 255, 170))

    OUT.parent.mkdir(parents=True, exist_ok=True)
    base.save(OUT, "PNG")
    print(f"Wrote {OUT} ({W}x{H})")


if __name__ == "__main__":
    main()

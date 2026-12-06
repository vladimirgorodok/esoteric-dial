#!/usr/bin/env python3
"""Качественная графика Android: adaptive-значки, themed-icon, круглый значок,
сплэши с логотипом и названием.

Использование:
  python3 make_graphics.py <res-dir> <assets-dir> <bgHex> [title]

Логика foreground:
  - если assets/foreground.png прозрачный по краям → знак кладётся в safe zone (66/108);
  - иначе (фон непрозрачный) → используется full-bleed: иконка целиком на весь canvas.
"""
import os, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

RES = sys.argv[1]
ASSETS = sys.argv[2]
BG = sys.argv[3] if len(sys.argv) > 3 else "#8b5cf6"
TITLE = sys.argv[4] if len(sys.argv) > 4 else ""

DENS = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
ADAPT = {k: int(round(v / 48 * 108)) for k, v in DENS.items()}

SPLASH = {
    "drawable": (480, 320),
    "drawable-land-mdpi": (480, 320), "drawable-land-hdpi": (800, 480),
    "drawable-land-xhdpi": (1280, 720), "drawable-land-xxhdpi": (1600, 960),
    "drawable-land-xxxhdpi": (1920, 1280),
    "drawable-port-mdpi": (320, 480), "drawable-port-hdpi": (480, 800),
    "drawable-port-xhdpi": (720, 1280), "drawable-port-xxhdpi": (960, 1600),
    "drawable-port-xxxhdpi": (1280, 1920),
}


def hex2rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def luminance(rgb):
    r, g, b = [c / 255 for c in rgb]
    lin = [c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4 for c in (r, g, b)]
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]


def load_font(size):
    for path in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
                 "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"):
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def contain(img, box, pad=0.0):
    inner = max(1, int(box * (1 - 2 * pad)))
    w, h = img.size
    scale = inner / max(w, h)
    nw, nh = max(1, int(w * scale)), max(1, int(h * scale))
    r = img.resize((nw, nh), Image.LANCZOS)
    c = Image.new("RGBA", (box, box), (0, 0, 0, 0))
    c.alpha_composite(r, ((box - nw) // 2, (box - nh) // 2))
    return c


def corners_opaque(img):
    w, h = img.size
    px = img.load()
    return max(px[2, 2][3], px[w - 3, 2][3], px[2, h - 3][3], px[w - 3, h - 3][3]) > 10


def build():
    bg_rgb = hex2rgb(BG)
    dark_bg = luminance(bg_rgb) < 0.5
    icon = Image.open(os.path.join(ASSETS, "icon.png")).convert("RGBA")
    fg_path = os.path.join(ASSETS, "foreground.png")
    fg = Image.open(fg_path).convert("RGBA") if os.path.exists(fg_path) else icon
    full_bleed = corners_opaque(fg)

    for dens, size in DENS.items():
        d = os.path.join(RES, f"mipmap-{dens}")
        os.makedirs(d, exist_ok=True)

        leg = icon.resize((size, size), Image.LANCZOS)
        leg.save(os.path.join(d, "ic_launcher.png"))

        sq = leg.copy()
        mask = Image.new("L", (size, size), 0)
        ImageDraw.Draw(mask).ellipse((0, 0, size - 1, size - 1), fill=255)
        sq.putalpha(mask)
        sq.save(os.path.join(d, "ic_launcher_round.png"))

        a = ADAPT[dens]
        if full_bleed:
            # иконка целиком на весь canvas; углы срежет маска системы
            canvas = icon.resize((a, a), Image.LANCZOS)
        else:
            canvas = contain(fg, a, pad=(1 - 66 / 108) / 2)
        canvas.save(os.path.join(d, "ic_launcher_foreground.png"))

        # monochrome: только для прозрачного знака (иначе теряет смысл)
        if not full_bleed:
            mono = contain(fg, a, pad=(1 - 66 / 108) / 2)
            alpha = mono.split()[3].point(lambda v: 255 if v > 40 else 0)
            solid = Image.new("RGBA", mono.size, (255, 255, 255, 255))
            solid.putalpha(alpha)
            solid.save(os.path.join(d, "ic_launcher_monochrome.png"))

    anydpi = os.path.join(RES, "mipmap-anydpi-v26")
    os.makedirs(anydpi, exist_ok=True)
    mono_line = "" if full_bleed else '    <monochrome android:drawable="@mipmap/ic_launcher_monochrome"/>\n'
    xml = ('<?xml version="1.0" encoding="utf-8"?>\n'
           '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
           '    <background android:drawable="@drawable/ic_launcher_background"/>\n'
           '    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n'
           + mono_line +
           '</adaptive-icon>\n')
    open(os.path.join(anydpi, "ic_launcher.xml"), "w").write(xml)
    open(os.path.join(anydpi, "ic_launcher_round.xml"), "w").write(xml)

    dr = os.path.join(RES, "drawable")
    os.makedirs(dr, exist_ok=True)
    open(os.path.join(dr, "ic_launcher_background.xml"), "w").write(
        '<?xml version="1.0" encoding="utf-8"?>\n'
        '<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">\n'
        f'    <solid android:color="{BG}"/>\n</shape>\n')

    # ── сплэши ──
    text_color = (255, 255, 255, 255) if dark_bg else (30, 30, 40, 255)
    splash_mark = fg if not full_bleed else icon
    for folder, (w, h) in SPLASH.items():
        od = os.path.join(RES, folder)
        os.makedirs(od, exist_ok=True)
        canvas = Image.new("RGBA", (w, h), bg_rgb + (255,))
        cx, cy = w // 2, int(h * 0.42)
        gr = int(min(w, h) * 0.42)
        glow = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        ImageDraw.Draw(glow).ellipse((cx - gr, cy - gr, cx + gr, cy + gr),
                                     fill=(255, 255, 255, 26 if dark_bg else 90))
        canvas.alpha_composite(glow.filter(ImageFilter.GaussianBlur(gr * 0.35)))

        box = int(min(w, h) * 0.40)
        logo = contain(splash_mark, box)
        canvas.alpha_composite(logo, (cx - box // 2, cy - box // 2))

        if TITLE:
            max_w = int(w * 0.82)
            fs = int(min(w, h) * 0.062)
            font = load_font(fs)
            tb = ImageDraw.Draw(canvas).textbbox((0, 0), TITLE, font=font)
            while (tb[2] - tb[0]) > max_w and fs > 10:
                fs -= 1
                font = load_font(fs)
                tb = ImageDraw.Draw(canvas).textbbox((0, 0), TITLE, font=font)
            ImageDraw.Draw(canvas).text((cx - (tb[2] - tb[0]) // 2 - tb[0], cy + box // 2 + int(h * 0.05) - tb[1]),
                                        TITLE, font=font, fill=text_color)
        canvas.convert("RGB").save(os.path.join(od, "splash.png"))

    print("Готово:", RES, "| full-bleed:", full_bleed)


if __name__ == "__main__":
    build()

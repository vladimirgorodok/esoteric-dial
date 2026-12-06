#!/usr/bin/env python3
"""Генерирует растровые значки Android из двух PNG-заготовок:
   assets/icon.png (квадрат с фоном) и assets/foreground.png (символ на прозрачном).
Кладёт mipmap-* и рисует adaptive icon. Использование:
   python3 make_icons.py <android-res-dir> <assets-dir> [bg-hex]
"""
import os, sys
from PIL import Image, ImageDraw

RES = sys.argv[1]
ASSETS = sys.argv[2]
BG = sys.argv[3] if len(sys.argv) > 3 else "#8b5cf6"

# dp -> px для лаунчера и адаптивного слоя (108dp)
DENS = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
ADAPT = {k: int(round(v / 48 * 108)) for k, v in DENS.items()}

icon = Image.open(os.path.join(ASSETS, "icon.png")).convert("RGBA")
fg = Image.open(os.path.join(ASSETS, "foreground.png")).convert("RGBA")

def hex2rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))

bg_rgb = hex2rgb(BG)

for dens, size in DENS.items():
    d = os.path.join(RES, f"mipmap-{dens}")
    os.makedirs(d, exist_ok=True)
    # обычная иконка
    icon.resize((size, size), Image.LANCZOS).save(os.path.join(d, "ic_launcher.png"))
    # круглая
    sq = icon.resize((size, size), Image.LANCZOS).convert("RGBA")
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, size - 1, size - 1), fill=255)
    sq.putalpha(mask)
    sq.save(os.path.join(d, "ic_launcher_round.png"))
    # foreground (для adaptive)
    a = ADAPT[dens]
    fg.resize((a, a), Image.LANCZOS).save(os.path.join(d, "ic_launcher_foreground.png"))

# adaptive icon xml
anydpi = os.path.join(RES, "mipmap-anydpi-v26")
os.makedirs(anydpi, exist_ok=True)
xml = ('<?xml version="1.0" encoding="utf-8"?>\n'
       '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
       '    <background android:drawable="@drawable/ic_launcher_background"/>\n'
       '    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n'
       '</adaptive-icon>\n')
open(os.path.join(anydpi, "ic_launcher.xml"), "w").write(xml)
open(os.path.join(anydpi, "ic_launcher_round.xml"), "w").write(xml)

# background: сплошной цвет
dr = os.path.join(RES, "drawable")
os.makedirs(dr, exist_ok=True)
open(os.path.join(dr, "ic_launcher_background.xml"), "w").write(
    '<?xml version="1.0" encoding="utf-8"?>\n'
    '<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">\n'
    f'    <solid android:color="{BG}"/>\n'
    '</shape>\n')

print("icons written to", RES)

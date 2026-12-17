#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""레키 '말하는 중' 그림 교정 (v786 · 지시 #114820 · #114824)
   ① 입이 아예 없는 rekki-state-speak.png 에 같은 렌더의 greet 그림에서 «입» 만 그대로 옮겨 붙인다
      (두 그림은 픽셀 단위로 같고 입 자리만 다르다 — 확인: 다른 픽셀 bbox 151,236~247,298).
   ② 앞 범퍼의 뭉개진(모자이크) 자리를 부드럽게 정리하고 노란 번호판 1599-4984 를 선명하게 그린다.
"""
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont
import numpy as np

SRC = "/workspace/work/v786-ux/assets"
GREET = SRC + "/rekki-state-greet.png"
SPEAK = SRC + "/rekki-state-speak.png"
OUT = sys.argv[1] if len(sys.argv) > 1 else SRC + "/tmp786/rekki-state-speak-v786.png"
FONT = "/workspace/fonts/NotoSansKR-900.ttf"

greet = Image.open(GREET).convert("RGBA")
speak = Image.open(SPEAK).convert("RGBA")
W, H = speak.size
out = speak.copy()

# ── ① 입 — greet 에서 그대로 (경계가 부드럽게 섞이도록 살짝 큰 사각형 + 페더) ──
box = (140, 224, 264, 314)
mouth = greet.crop(box)
mask = Image.new("L", mouth.size, 0)
d = ImageDraw.Draw(mask)
d.rectangle((4, 4, mouth.size[0] - 5, mouth.size[1] - 5), fill=255)
mask = mask.filter(ImageFilter.GaussianBlur(2.0))
out.paste(mouth, box[:2], mask)

# ── ② (생략) 범퍼 뭉갠 자리는 번호판이 덮는다 — 따로 보정하지 않는다(회색 얼룩 방지)

# ── ③ 번호판 — 노란 바탕 + 검은 1599-4984, 범퍼 각도에 맞춰 살짝 기울임 ─────
PW, PH = 68, 20
plate = Image.new("RGBA", (PW, PH), (0, 0, 0, 0))
pd = ImageDraw.Draw(plate)
pd.rounded_rectangle((0, 0, PW - 1, PH - 1), radius=3, fill=(250, 205, 26, 255), outline=(120, 92, 6, 255), width=1)
# 위쪽 하이라이트(금속 느낌)
pd.rounded_rectangle((1, 1, PW - 2, PH // 2 - 2), radius=2, fill=(255, 229, 112, 255))
f = ImageFont.truetype(FONT, 12)
txt = "1599-4984"
tw = pd.textlength(txt, font=f)
pd.text(((PW - tw) / 2, (PH - 14) / 2 - 1), txt, font=f, fill=(20, 20, 20, 255))
plate = plate.rotate(-7, resample=Image.BICUBIC, expand=False)
# 바깥 사각형 밖은 투명하게
pm = Image.new("L", plate.size, 0)
ImageDraw.Draw(pm).rounded_rectangle((0, 0, PW - 1, PH - 1), radius=3, fill=255)
pm = pm.rotate(-7, resample=Image.BICUBIC, expand=False)
plate.putalpha(Image.composite(plate.getchannel("A"), Image.new("L", plate.size, 0), pm))

px, py = 168, 302
out.alpha_composite(plate, (px, py))

out.save(OUT)
print("saved", OUT, out.size)

# 확인용 — 범퍼·입 확대
z = out.crop((100, 210, 320, 360)).resize((220 * 3, 150 * 3), Image.LANCZOS)
z.save("/workspace/shots/v786-probe/speak-fixed-zoom.png")

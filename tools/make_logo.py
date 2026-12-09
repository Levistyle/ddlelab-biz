"""뜰랩 비즈 — 구조화 데이터용 로고 이미지 생성 (512x512)
실행: python3 tools/make_logo.py
"""
from PIL import Image, ImageDraw
import os

S = 512
BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

bg = (15, 46, 36)
mark = (20, 104, 74)
white = (245, 250, 247)

img = Image.new("RGB", (S, S), bg)
d = ImageDraw.Draw(img)

# 중앙 마크: 모서리 둥근 사각형 + 상승 막대 3개 (OG 커버의 브랜드 표시와 동일 모티프)
x0, y0, x1, y1 = 96, 96, 416, 416
d.rounded_rectangle([x0, y0, x1, y1], radius=56, fill=mark)

baseline = 330
bars = [(176, 250), (238, 210), (300, 170)]  # (left, top)
for left, top in bars:
    d.rounded_rectangle([left, top, left + 36, baseline], radius=12, fill=white)

out = os.path.join(BASE, "assets", "logo.png")
img.save(out, "PNG", optimize=True)
print("saved:", out, img.size)

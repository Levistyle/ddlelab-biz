"""뜰랩 비즈 — OG 공유 이미지 생성 (1200x630)
실행: python3 tools/make_og.py
"""
from PIL import Image, ImageDraw, ImageFont
import os

W, H = 1200, 630
BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONT_DIR = os.path.join(BASE, "..", "..", "build-common", "fonts")
BOLD = os.path.join(FONT_DIR, "NotoSansKR-Bold.ttf")
REG = os.path.join(FONT_DIR, "NotoSansKR-Regular.ttf")

ink = (14, 34, 27)
ink2 = (18, 53, 42)
mint = (159, 224, 192)
white = (245, 250, 247)
muted = (166, 193, 179)
line = (38, 74, 59)

img = Image.new("RGB", (W, H), ink)
d = ImageDraw.Draw(img)

# 세로 그라데이션
for y in range(H):
    t = y / H
    r = int(14 + (18 - 14) * t)
    g = int(34 + (53 - 34) * t)
    b = int(27 + (42 - 27) * t)
    d.line([(0, y), (W, y)], fill=(r, g, b))

# 은은한 그리드
for x in range(0, W, 56):
    d.line([(x, 0), (x, H)], fill=(24, 58, 45), width=1)
for y in range(0, H, 56):
    d.line([(0, y), (W, y)], fill=(24, 58, 45), width=1)

f_brand = ImageFont.truetype(BOLD, 24)
f_head = ImageFont.truetype(BOLD, 62)
f_sub = ImageFont.truetype(REG, 27)
f_foot = ImageFont.truetype(REG, 22)
f_score = ImageFont.truetype(BOLD, 86)
f_score_sub = ImageFont.truetype(REG, 22)
f_badge = ImageFont.truetype(BOLD, 22)

# 브랜드 표시
d.rounded_rectangle([72, 64, 104, 96], radius=10, fill=(20, 104, 74))
d.line([(80, 88), (80, 82)], fill=white, width=3)
d.line([(88, 88), (88, 76)], fill=white, width=3)
d.line([(96, 88), (96, 70)], fill=white, width=3)
d.text((116, 68), "뜰랩 비즈", font=f_brand, fill=white)
d.text((250, 70), "데이터 실무 스튜디오", font=ImageFont.truetype(REG, 21), fill=muted)

# 헤드라인
d.text((72, 176), "우리 가게 매출과 리뷰,", font=f_head, fill=white)
d.text((72, 254), "감으로만 보고", font=f_head, fill=white)
d.text((72 + 372, 254), "계신가요?", font=f_head, fill=mint)

# 구분선
d.line([(74, 372), (150, 372)], fill=mint, width=4)

# 서브 문구
d.text((72, 404), "5문항 1분 무료 진단으로 지금 손봐야 할 3가지와", font=f_sub, fill=(214, 229, 220))
d.text((72, 448), "AI에 바로 붙여넣는 맞춤 프롬프트를 받아보세요.", font=f_sub, fill=(214, 229, 220))

# 하단 브랜드 라인
d.text((72, 546), "소상공인 매출·리뷰 데이터 진단 · 분석 대행", font=f_foot, fill=muted)

# 오른쪽 결과 카드
cx, cy = 930, 320
d.rounded_rectangle([772, 158, 1128, 482], radius=26, fill=(20, 47, 38), outline=line, width=2)
# 링
box = [cx - 82, cy - 132, cx + 82, cy + 32]
d.arc(box, start=0, end=360, fill=(38, 74, 59), width=12)
d.arc(box, start=-90, end=-90 + int(360 * 0.68), fill=mint, width=12)
tw = d.textlength("68", font=f_score)
d.text((cx - tw / 2, cy - 118), "68", font=f_score, fill=white)
tw2 = d.textlength("/ 100", font=f_score_sub)
d.text((cx - tw2 / 2, cy - 22), "/ 100", font=f_score_sub, fill=muted)

# 배지
label = "데이터 잠재형"
twl = d.textlength(label, font=f_badge)
d.rounded_rectangle([cx - twl / 2 - 16, cy + 46, cx + twl / 2 + 16, cy + 84], radius=19, fill=(214, 236, 224))
d.text((cx - twl / 2, cy + 54), label, font=f_badge, fill=(13, 76, 54))

# 카드 상단 라벨
d.text((800, 184), "진단 결과 예시", font=ImageFont.truetype(REG, 20), fill=muted)

out = os.path.join(BASE, "assets", "og-cover.png")
img.save(out, "PNG", optimize=True)
print("saved:", out, img.size)

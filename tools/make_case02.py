#!/usr/bin/env python3
"""사례 2호 「동네 식당 리뷰·재방문 분석」 연습용 가상 데이터 생성기.

- 고정 시드(20261216)로 항상 같은 CSV가 나옵니다.
- 생성한 CSV에서 보고서에 쓰는 모든 수치를 다시 계산해 stats JSON으로 출력합니다.
- 실행: python3 tools/make_case02.py
"""
import csv
import datetime as dt
import json
import math
import random
from collections import defaultdict

SEED = 20261216
START = dt.date(2026, 9, 1)
END = dt.date(2026, 11, 29)          # 90일 (13주)
DAYS = (END - START).days + 1

CH_HALL, CH_TAKE = "매장", "포장"
DELIVERY = ("배민", "쿠팡이츠", "요기요")
CHANNELS = (CH_HALL, CH_TAKE) + DELIVERY

FIRST_CH_P = [(CH_HALL, 0.33), (CH_TAKE, 0.12), ("배민", 0.28), ("쿠팡이츠", 0.17), ("요기요", 0.10)]
# 채널별 첫 주문 고객 수 · 첫 주문 시점(월) 가중치 · 재주문 기대 횟수
CUSTOMER_SPEC = {
    CH_HALL: {"n": 185, "month_w": {(9,): 0.44, (10,): 0.33, (11,): 0.23}, "lam": 0.95},
    CH_TAKE: {"n": 70, "month_w": {(9,): 0.34, (10,): 0.33, (11,): 0.33}, "lam": 0.50},
    "배민": {"n": 220, "month_w": {(9,): 0.22, (10,): 0.34, (11,): 0.44}, "lam": 0.45},
    "쿠팡이츠": {"n": 140, "month_w": {(9,): 0.20, (10,): 0.36, (11,): 0.44}, "lam": 0.38},
    "요기요": {"n": 75, "month_w": {(9,): 0.26, (10,): 0.34, (11,): 0.40}, "lam": 0.42},
}
LAMBDA = {CH_HALL: 0.95, CH_TAKE: 0.50, "배민": 0.45, "쿠팡이츠": 0.38, "요기요": 0.42}
GAPS = {
    CH_HALL: ([5, 9, 13, 18, 24, 32, 44, 58], [12, 14, 14, 13, 12, 10, 8, 5]),
    CH_TAKE: ([8, 14, 21, 30, 42, 55], [14, 16, 16, 13, 10, 7]),
    "배민": ([7, 13, 21, 29, 40, 56], [12, 15, 16, 14, 10, 6]),
    "쿠팡이츠": ([9, 16, 24, 34, 47, 60], [12, 14, 15, 13, 9, 5]),
    "요기요": ([8, 15, 23, 33, 45, 58], [12, 14, 15, 13, 9, 5]),
}
# 채널별 1건 정가 평균(원) — 배달은 2인분 주문이 많아 조금 높습니다.
BASE_PRICE = {CH_HALL: 17600, CH_TAKE: 18400, "배민": 20700, "쿠팡이츠": 20900, "요기요": 19800}
# 월·채널별 할인율(정가 대비) — 10월 중순 리뷰 이벤트와 함께 배달 할인이 커집니다.
DISCOUNT = {
    9: {CH_HALL: 0.015, CH_TAKE: 0.03, "배민": 0.06, "쿠팡이츠": 0.08, "요기요": 0.05},
    10: {CH_HALL: 0.02, CH_TAKE: 0.03, "배민": 0.135, "쿠팡이츠": 0.165, "요기요": 0.085},
    11: {CH_HALL: 0.025, CH_TAKE: 0.035, "배민": 0.175, "쿠팡이츠": 0.205, "요기요": 0.115},
}
# 채널별 중개수수료율(부가세 포함, 정가 기준)과 결제 수수료율
BROKER = {"배민": 0.098 * 1.1, "쿠팡이츠": 0.098 * 1.1, "요기요": 0.125 * 1.1}
PAY_FEE = {CH_HALL: 0.015, CH_TAKE: 0.015, "배민": 0.030, "쿠팡이츠": 0.030, "요기요": 0.030}
RIDER = {"배민": 2500, "쿠팡이츠": 2900, "요기요": 2700}
PACK = {CH_HALL: 0, CH_TAKE: 1300, "배민": 1200, "쿠팡이츠": 1200, "요기요": 1200}
INGREDIENT = 0.335

REVIEW_EVENT_START = dt.date(2026, 10, 15)
REVIEW_RATE = {9: 0.22, 10: 0.34, 11: 0.40}          # 주문 대비 리뷰 작성률
REVIEW_RATE_HALL = {9: 0.10, 10: 0.17, 11: 0.21}     # 매장은 배달보다 낮습니다.
RATING_P = {  # (1점,2점,3점,4점,5점)
    9: (0.010, 0.020, 0.105, 0.225, 0.640),
    10: (0.005, 0.015, 0.060, 0.130, 0.790),
    11: (0.004, 0.012, 0.055, 0.119, 0.810),
}
COMPLAINT = {
    CH_HALL: [("대기·응대가 느림", 0.30), ("양이 적다", 0.26), ("가격 대비 아쉬움", 0.22),
              ("메뉴 온도·식감", 0.14), ("기타", 0.08)],
    CH_TAKE: [("포장 눅눅·식은 음식", 0.34), ("양이 적다", 0.30), ("대기·픽업 지연", 0.18),
              ("가격 대비 아쉬움", 0.12), ("기타", 0.06)],
    "배달": [("양이 적다", 0.38), ("배달 지연", 0.28), ("포장 눅눅·식은 음식", 0.18),
            ("가격 대비 아쉬움", 0.10), ("기타", 0.06)],
}
SLOTS = {
    CH_HALL: [("점심", 0.42), ("오후", 0.13), ("저녁", 0.40), ("야간", 0.05)],
    CH_TAKE: [("점심", 0.36), ("오후", 0.12), ("저녁", 0.40), ("야간", 0.12)],
    "배달": [("점심", 0.22), ("오후", 0.08), ("저녁", 0.44), ("야간", 0.26)],
}
SLOT_HOURS = {"점심": (11, 15), "오후": (15, 17), "저녁": (17, 21), "야간": (21, 24)}


def pick(pairs):
    r = random.random()
    acc = 0.0
    for value, p in pairs:
        acc += p
        if r <= acc:
            return value
    return pairs[-1][0]


def poisson(lam, cap=8):
    L = math.exp(-lam)
    k, p = 0, 1.0
    while True:
        k += 1
        p *= random.random()
        if p <= L:
            return min(k - 1, cap)


def month_of(day):
    return day.month


def first_day(ch):
    spec = CUSTOMER_SPEC[ch]
    month = pick([(9, spec["month_w"][(9,)]), (10, spec["month_w"][(10,)]), (11, spec["month_w"][(11,)])])
    if month == 9:
        start, end = dt.date(2026, 9, 1), dt.date(2026, 9, 30)
    elif month == 10:
        start, end = dt.date(2026, 10, 1), dt.date(2026, 10, 31)
    else:
        start, end = dt.date(2026, 11, 1), dt.date(2026, 11, 29)
    return start + dt.timedelta(days=random.randint(0, (end - start).days))


def make_time(channel):
    slot = pick(SLOTS[channel] if channel in (CH_HALL, CH_TAKE) else SLOTS["배달"])
    lo, hi = SLOT_HOURS[slot]
    hour = random.randint(lo, hi - 1)
    minute = random.choice([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55])
    return f"{hour:02d}:{minute:02d}", slot, hour


def price_for(channel):
    base = BASE_PRICE[channel] * random.uniform(0.72, 1.38)
    return int(round(base / 500.0) * 500)


def build_customers():
    orders = []
    cid = 0
    for ch, spec in CUSTOMER_SPEC.items():
        for _ in range(spec["n"]):
            cid += 1
            cid_s = f"G{cid:04d}"
            d0 = first_day(ch)
            seq_days = [d0]
            extra = poisson(spec["lam"])
            for _ in range(extra):
                gap_list, gap_w = GAPS[ch]
                gap = pick(list(zip(gap_list, [w / sum(gap_w) for w in gap_w])))
                nxt = seq_days[-1] + dt.timedelta(days=gap)
                if nxt > END:
                    break
                seq_days.append(nxt)
            for idx, day in enumerate(seq_days):
                use_ch = ch
                if idx > 0 and random.random() < 0.20:
                    use_ch = random.choice(CHANNELS)
                orders.append({"cid": cid_s, "day": day, "channel": use_ch, "first_ch": ch, "idx": idx})
    return orders


def main():
    random.seed(SEED)
    raw = build_customers()
    raw.sort(key=lambda o: (o["day"], o["idx"], o["cid"]))

    by_customer = defaultdict(list)
    for o in raw:
        by_customer[o["cid"]].append(o)
    for cid in by_customer:
        by_customer[cid].sort(key=lambda o: (o["day"], o["idx"]))

    rows = []
    for n, o in enumerate(raw, start=1):
        ch = o["channel"]
        day = o["day"]
        hhmm, slot, hour = make_time(ch)
        price = price_for(ch)
        if ch == CH_HALL and hour >= 22:
            price = int(price * 0.6)
        rate = DISCOUNT[month_of(day)][ch] * random.uniform(0.3, 1.35)
        if ch == CH_HALL and random.random() < 0.45:
            rate = 0.0
        discount = int(round(price * rate / 100.0) * 100)
        discount = min(discount, int(price * 0.35))
        paid = price - discount
        ingredient = int(round(price * INGREDIENT * random.uniform(0.94, 1.06) / 10.0) * 10)
        pack = PACK[ch]
        broker = int(round(price * BROKER[ch] / 10.0) * 10) if ch in DELIVERY else 0
        pay = int(round(paid * PAY_FEE[ch] / 10.0) * 10)
        rider = RIDER[ch] if ch in DELIVERY else 0
        event_cost = 0
        if ch in DELIVERY and day >= REVIEW_EVENT_START and random.random() < 0.92:
            event_cost = 900
        contrib = paid - ingredient - pack - broker - pay - rider - event_cost

        # 리뷰
        month = month_of(day)
        rate_review = REVIEW_RATE_HALL[month] if ch == CH_HALL else REVIEW_RATE[month]
        if slot == "야간":
            rate_review *= 0.9
        has_review = random.random() < rate_review
        rating = ""
        complaint = ""
        if has_review:
            rating = random.choices([1, 2, 3, 4, 5], weights=RATING_P[month])[0]
            if rating <= 4:
                pool = COMPLAINT[ch if ch != CH_TAKE else CH_TAKE] if ch in (CH_HALL, CH_TAKE) else COMPLAINT["배달"]
                complaint = pick(pool)
                if slot == "저녁" and complaint in ("배달 지연", "대기·픽업 지연") and random.random() < 0.5:
                    complaint = complaint  # 저녁 피크에 지연 불만이 몰립니다.
            else:
                complaint = "해당없음"
        else:
            rating = "미작성"
            complaint = "미작성"

        # 첫 주문 코호트 (재주문 여부)
        if o["idx"] == 0:
            customer_orders = by_customer[o["cid"]]
            later = [x["day"] for x in customer_orders[1:]]
            d21 = "미관측" if day + dt.timedelta(days=21) > END else ("Y" if any((x - day).days <= 21 for x in later) else "N")
            d60 = "미관측" if day + dt.timedelta(days=60) > END else ("Y" if any((x - day).days <= 60 for x in later) else "N")
            first_ch = o["first_ch"]
        else:
            d21 = d60 = "해당없음"
            first_ch = "-"

        rows.append({
            "주문번호": f"OG{n:06d}",
            "주문일": day.isoformat(),
            "주문시각": hhmm,
            "시간대": slot,
            "채널": ch,
            "고객ID": o["cid"],
            "고객구분": "신규" if o["idx"] == 0 else "재방문",
            "정가": price,
            "할인액": discount,
            "리뷰이벤트원가": event_cost,
            "실결제액": paid,
            "재료원가": ingredient,
            "포장부자재비": pack,
            "중개수수료": broker,
            "결제수수료": pay,
            "점주배달비": rider,
            "공헌이익": contrib,
            "별점": rating,
            "리뷰불만유형": complaint,
            "첫주문채널": first_ch,
            "D+21재주문여부": d21,
            "D+60재주문여부": d60,
        })

    cols = list(rows[0].keys())
    out = "files/case-02-local-store-sample.csv"
    with open(out, "w", newline="", encoding="utf-8-sig") as f:
        w = csv.DictWriter(f, fieldnames=cols, lineterminator="\r\n")
        w.writeheader()
        w.writerows(rows)

    # ---------- 집계 ----------
    def won(x):
        return int(round(x))

    stats = {"rows": len(rows), "customers": len({r["고객ID"] for r in rows}), "cols": len(cols)}
    tot_paid = sum(r["실결제액"] for r in rows)
    tot_price = sum(r["정가"] for r in rows)
    tot_disc = sum(r["할인액"] for r in rows)
    tot_contrib = sum(r["공헌이익"] for r in rows)
    stats["total"] = {
        "paid": won(tot_paid), "price": won(tot_price), "discount": won(tot_disc),
        "discount_rate": round(tot_disc / tot_price * 100, 1),
        "contrib": won(tot_contrib), "contrib_rate": round(tot_contrib / tot_paid * 100, 1),
        "orders": len(rows),
    }

    # 월별
    months = {}
    for m in (9, 10, 11):
        sel = [r for r in rows if int(r["주문일"][5:7]) == m]
        paid = sum(r["실결제액"] for r in sel)
        price = sum(r["정가"] for r in sel)
        disc = sum(r["할인액"] for r in sel)
        contrib = sum(r["공헌이익"] for r in sel)
        delivery_paid = sum(r["실결제액"] for r in sel if r["채널"] in DELIVERY)
        reviews = [r for r in sel if r["별점"] != "미작성"]
        ratings = [int(r["별점"]) for r in reviews]
        months[m] = {
            "orders": len(sel), "paid": won(paid), "discount": won(disc),
            "discount_rate": round(disc / price * 100, 1),
            "contrib": won(contrib), "contrib_rate": round(contrib / paid * 100, 1),
            "delivery_share": round(delivery_paid / paid * 100, 1),
            "reviews": len(reviews), "avg_rating": round(sum(ratings) / len(ratings), 2) if ratings else None,
            "review_rate": round(len(reviews) / len(sel) * 100, 1),
            "low_reviews": sum(1 for r in reviews if int(r["별점"]) <= 4),
        }
    stats["months"] = months

    # 채널별
    chans = {}
    for ch in CHANNELS:
        sel = [r for r in rows if r["채널"] == ch]
        paid = sum(r["실결제액"] for r in sel)
        price = sum(r["정가"] for r in sel)
        disc = sum(r["할인액"] for r in sel)
        contrib = sum(r["공헌이익"] for r in sel)
        chans[ch] = {
            "orders": len(sel), "paid": won(paid),
            "share": round(paid / tot_paid * 100, 1),
            "contrib": won(contrib),
            "contrib_share": round(contrib / tot_contrib * 100, 1),
            "contrib_rate": round(contrib / paid * 100, 1),
            "discount_rate": round(disc / price * 100, 1),
            "per_order": won(contrib / len(sel)),
            "avg_paid": won(paid / len(sel)),
        }
    stats["channels"] = chans
    del_paid = sum(chans[c]["paid"] for c in DELIVERY)
    del_contrib = sum(chans[c]["contrib"] for c in DELIVERY)
    stats["delivery_total"] = {
        "paid": del_paid, "share": round(del_paid / tot_paid * 100, 1),
        "contrib": del_contrib, "contrib_share": round(del_contrib / tot_contrib * 100, 1),
        "contrib_rate": round(del_contrib / del_paid * 100, 1),
    }

    # 리뷰: 3~4점 유형
    low = [r for r in rows if r["별점"] not in ("미작성",) and int(r["별점"]) <= 4]
    types = defaultdict(lambda: {"n": 0, "channels": defaultdict(int), "slots": defaultdict(int)})
    for r in low:
        t = types[r["리뷰불만유형"]]
        t["n"] += 1
        t["channels"][r["채널"]] += 1
        t["slots"][r["시간대"]] += 1
    stats["low_reviews"] = {
        "total": len(low),
        "types": sorted([{"type": k, "n": v["n"], "pct": round(v["n"] / len(low) * 100, 1),
                          "top_channel": max(v["channels"].items(), key=lambda x: x[1])[0] if v["channels"] else "",
                          "night_share": round((v["slots"].get("저녁", 0) + v["slots"].get("야간", 0)) / v["n"] * 100, 1)}
                         for k, v in types.items()], key=lambda x: -x["n"]),
    }
    all_reviews = [r for r in rows if r["별점"] != "미작성"]
    stats["reviews_total"] = len(all_reviews)
    stats["rating_all"] = round(sum(int(r["별점"]) for r in all_reviews) / len(all_reviews), 2)
    stats["review_rate_all"] = round(len(all_reviews) / len(rows) * 100, 1)

    # 첫 주문 코호트: 채널별 D+21/D+60
    firsts = [r for r in rows if r["고객구분"] == "신규"]
    coh = {}
    for key, label in [(CH_HALL, "매장"), (CH_TAKE, "포장"), ("배달", "배달 3사")]:
        sel = [r for r in firsts if (r["첫주문채널"] == key if key != "배달" else r["첫주문채널"] in DELIVERY)]
        obs21 = [r for r in sel if r["D+21재주문여부"] in ("Y", "N")]
        obs60 = [r for r in sel if r["D+60재주문여부"] in ("Y", "N")]
        coh[label] = {
            "customers": len(sel),
            "d21_obs": len(obs21), "d21": round(sum(1 for r in obs21 if r["D+21재주문여부"] == "Y") / len(obs21) * 100, 1) if obs21 else None,
            "d60_obs": len(obs60), "d60": round(sum(1 for r in obs60 if r["D+60재주문여부"] == "Y") / len(obs60) * 100, 1) if obs60 else None,
        }
    for ch in DELIVERY:
        sel = [r for r in firsts if r["첫주문채널"] == ch]
        obs60 = [r for r in sel if r["D+60재주문여부"] in ("Y", "N")]
        coh[ch] = {"customers": len(sel), "d60_obs": len(obs60),
                   "d60": round(sum(1 for r in obs60 if r["D+60재주문여부"] == "Y") / len(obs60) * 100, 1) if obs60 else None}
    stats["cohort"] = coh

    # 두 번째 주문 간격 → 세 번째 주문 지속률
    cust = defaultdict(list)
    for r in rows:
        cust[r["고객ID"]].append(r)
    gap_buckets = {"≤21": [0, 0], ">21": [0, 0]}
    gaps_all = []
    for cid, rs in cust.items():
        rs.sort(key=lambda r: r["주문일"])
        if len(rs) >= 2:
            d1 = dt.date.fromisoformat(rs[0]["주문일"])
            d2 = dt.date.fromisoformat(rs[1]["주문일"])
            g = (d2 - d1).days
            gaps_all.append(g)
            bucket = "≤21" if g <= 21 else ">21"
            gap_buckets[bucket][0] += 1
            if len(rs) >= 3:
                gap_buckets[bucket][1] += 1
    stats["second_order_gap"] = {
        "customers_with_2plus": len(gaps_all),
        "median": sorted(gaps_all)[len(gaps_all) // 2],
        "within21": gap_buckets["≤21"][0], "within21_third": gap_buckets["≤21"][1],
        "within21_rate": round(gap_buckets["≤21"][1] / gap_buckets["≤21"][0] * 100, 1) if gap_buckets["≤21"][0] else None,
        "over21": gap_buckets[">21"][0], "over21_third": gap_buckets[">21"][1],
        "over21_rate": round(gap_buckets[">21"][1] / gap_buckets[">21"][0] * 100, 1) if gap_buckets[">21"][0] else None,
    }

    # 첫 주문 할인 의존도 추세(채널 구성 참고용)
    buckets = [("0%", 0, 0), ("1~9%", 1, 9), ("10% 이상", 10, 100)]
    disc_coh = {}
    for label, lo, hi in buckets:
        sel = []
        for r in firsts:
            rate = r["할인액"] / r["정가"] * 100
            if (lo <= rate <= hi) if hi < 100 else (rate >= lo):
                sel.append(r)
        obs = [r for r in sel if r["D+60재주문여부"] in ("Y", "N")]
        disc_coh[label] = {"n": len(sel), "obs": len(obs),
                           "d60": round(sum(1 for r in obs if r["D+60재주문여부"] == "Y") / len(obs) * 100, 1) if obs else None}
    stats["discount_cohort"] = disc_coh

    # 리뷰 후 30일 내 재주문 — 별점 3~4점 vs 5점 (리뷰를 남긴 주문 이후 같은 고객의 추가 주문)
    orders_by_cust = defaultdict(list)
    for r in rows:
        orders_by_cust[r["고객ID"]].append(dt.date.fromisoformat(r["주문일"]))
    for k in orders_by_cust:
        orders_by_cust[k].sort()
    rev_after = {"3~4점": [0, 0], "5점": [0, 0]}
    for r in rows:
        if r["별점"] == "미작성":
            continue
        d = dt.date.fromisoformat(r["주문일"])
        if d + dt.timedelta(days=30) > END:
            continue
        key = "3~4점" if int(r["별점"]) <= 4 else "5점"
        again = any(0 < (x - d).days <= 30 for x in orders_by_cust[r["고객ID"]])
        rev_after[key][0] += 1
        if again:
            rev_after[key][1] += 1
    stats["review_after"] = {k: {"obs": v[0], "rate": round(v[1] / v[0] * 100, 1) if v[0] else None} for k, v in rev_after.items()}

    # 시간대별 주문 수와 리뷰 불만 집중도
    stats["slot_orders"] = {s: sum(1 for r in rows if r["시간대"] == s) for s in ("점심", "오후", "저녁", "야간")}
    stats["low_by_slot"] = {s: sum(1 for r in low if r["시간대"] == s) for s in ("점심", "오후", "저녁", "야간")}
    stats["low_by_channel"] = {ch: sum(1 for r in low if r["채널"] == ch) for ch in CHANNELS}
    stats["delivery_slot"] = {s: sum(1 for r in rows if r["채널"] in DELIVERY and r["시간대"] == s)
                              for s in ("점심", "오후", "저녁", "야간")}

    # 첫 주문 코호트 교차표: D+21 재주문 여부 → D+60 재주문 여부
    cross = {"매장": {}, "배달": {}}
    for key, sel_key in (("매장", (CH_HALL,)), ("배달", DELIVERY)):
        sel = [r for r in firsts if r["첫주문채널"] in sel_key]
        both = [r for r in sel if r["D+21재주문여부"] in ("Y", "N") and r["D+60재주문여부"] in ("Y", "N")]
        y21 = [r for r in both if r["D+21재주문여부"] == "Y"]
        n21 = [r for r in both if r["D+21재주문여부"] == "N"]
        cross[key] = {
            "obs": len(both),
            "n21_count": len(n21),
            "n21_later": sum(1 for r in n21 if r["D+60재주문여부"] == "Y"),
            "n21_later_rate": round(sum(1 for r in n21 if r["D+60재주문여부"] == "Y") / len(n21) * 100, 1) if n21 else None,
            "y21_count": len(y21),
            "y21_later": sum(1 for r in y21 if r["D+60재주문여부"] == "Y"),
            "y21_later_rate": round(sum(1 for r in y21 if r["D+60재주문여부"] == "Y") / len(y21) * 100, 1) if y21 else None,
        }
    stats["cross_tab"] = cross

    # 고객당 주문 수 (첫 주문 채널별)
    per_cust = defaultdict(list)
    for r in rows:
        per_cust[r["고객ID"]].append(r)
    first_channel_of = {cid: rs[0]["첫주문채널"] for cid, rs in per_cust.items()}
    stats["orders_per_customer"] = {
        "all": round(len(rows) / len(per_cust), 2),
        "매장첫주문": round(sum(1 for cid in per_cust if first_channel_of[cid] == CH_HALL and len(per_cust[cid]) >= 1) and
                           sum(len(per_cust[cid]) for cid in per_cust if first_channel_of[cid] == CH_HALL) /
                           sum(1 for cid in per_cust if first_channel_of[cid] == CH_HALL), 2),
        "배달첫주문": round(sum(len(per_cust[cid]) for cid in per_cust if first_channel_of[cid] in DELIVERY) /
                           sum(1 for cid in per_cust if first_channel_of[cid] in DELIVERY), 2),
    }
    stats["new_vs_repeat"] = {"신규": sum(1 for r in rows if r["고객구분"] == "신규"),
                              "재방문": sum(1 for r in rows if r["고객구분"] == "재방문")}

    with open("files/case-02-local-store-stats.json", "w", encoding="utf-8") as f:
        json.dump(stats, f, ensure_ascii=False, indent=2)
    print(json.dumps(stats, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()

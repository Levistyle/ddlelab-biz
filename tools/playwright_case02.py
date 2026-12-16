#!/usr/bin/env python3
"""Playwright 검증 — 오버플로·콘솔 오류·복사 버튼·다운로드 링크·내비게이션."""
import subprocess
import sys
import time
import os

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = "http://127.0.0.1:8765"
PAGES = [
    "/reports/case-02-local-store.html",
    "/report../magazine.html".replace("report../", ""),
    "/magazine.html",
    "/education.html",
    "/solutions.html",
    "/store-diagnosis.html",
    "/reports/case-01-ecommerce.html",
    "/",
]
WIDTHS = [(1280, 900), (390, 844)]
IGNORE = ("google-analytics", "googletagmanager", "cloudflareinsights", "workers.dev", "favicon")


def main():
    server = subprocess.Popen([sys.executable, "-m", "http.server", "8765"], cwd=ROOT,
                              stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1.2)
    problems = []
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            for w, h in WIDTHS:
                ctx = browser.new_context(viewport={"width": w, "height": h})
                page = ctx.new_page()
                msgs, errs, failed = [], [], []
                page.on("console", lambda m: msgs.append(m) if m.type == "error" else None)
                page.on("pageerror", lambda e: errs.append(str(e)))
                page.on("requestfailed", lambda r: failed.append(r.url))
                for path in PAGES:
                    msgs.clear()
                    errs.clear()
                    failed.clear()
                    page.goto(BASE + path, wait_until="load")
                    page.wait_for_timeout(400)
                    ov = page.evaluate("() => ({s: document.documentElement.scrollWidth, c: document.documentElement.clientWidth})")
                    if ov["s"] - ov["c"] > 1:
                        problems.append(f"[{w}px] {path}: horizontal overflow {ov['s'] - ov['c']}px")
                    for m in msgs:
                        txt = m.text
                        loc = (m.location or {}).get("url", "") if isinstance(m.location, dict) else ""
                        if any(k in txt for k in IGNORE) or any(k in loc for k in IGNORE):
                            continue
                        if "ERR_FAILED" in txt and all("127.0.0.1" not in u for u in failed):
                            continue  # 외부 리소스(GA·Cloudflare) 차단 — 환경 문제
                        problems.append(f"[{w}px] {path}: console error {txt[:200]} @ {loc}")
                    for e in errs:
                        problems.append(f"[{w}px] {path}: pageerror {e[:200]}")
                ctx.close()

            # 데스크톱에서 동작 검증
            ctx = browser.new_context(viewport={"width": 1280, "height": 900}, accept_downloads=True)
            page = ctx.new_page()
            page.goto(BASE + "/reports/case-02-local-store.html", wait_until="load")
            page.wait_for_timeout(500)

            # 프롬프트 복사 버튼 6개
            buttons = page.query_selector_all(".prompt-copy")
            if len(buttons) != 6:
                problems.append(f"prompt-copy 버튼 {len(buttons)}개 (6개 기대)")
            for btn in buttons:
                btn.scroll_into_view_if_needed()
                btn.click()
                page.wait_for_timeout(250)
                label = btn.inner_text().strip()
                if label not in ("복사됨", "복사 실패"):
                    problems.append(f"copy button label unexpected: {label}")
                elif label == "복사 실패":
                    problems.append("copy failed (fallback)")
                page.wait_for_timeout(1700)

            # CSV 다운로드
            with page.expect_download(timeout=8000) as dl:
                page.click('a[href="../files/case-02-local-store-sample.csv"]')
            d = dl.value
            fname = d.suggested_filename
            path = d.path()
            size = os.path.getsize(path) if path else 0
            if size < 10000:
                problems.append(f"CSV download too small: {fname} {size}")
            print("download:", fname, size, "bytes")

            # TXT 다운로드
            with page.expect_download(timeout=8000) as dl2:
                page.click('a[href="../files/case-02-local-store-prompts.txt"]')
            d2 = dl2.value
            print("download:", d2.suggested_filename, os.path.getsize(d2.path()))

            # 내부 이동: 교육 페이지 카드 → 사례 2호
            page.goto(BASE + "/education.html", wait_until="load")
            page.click('a.guide-card[href="reports/case-02-local-store.html"]')
            page.wait_for_load_state("load")
            if "case-02-local-store" not in page.url:
                problems.append(f"education card nav failed: {page.url}")

            # 매거진 카드 → 사례 2호
            page.goto(BASE + "/magazine.html#report", wait_until="load")
            page.wait_for_timeout(400)
            cards = page.query_selector_all(".mag-card[data-cat='report']")
            visible = [c for c in cards if c.is_visible()]
            print("report cards visible:", len(visible))
            page.click('a[href="reports/case-02-local-store.html"]')
            page.wait_for_load_state("load")
            if "case-02-local-store" not in page.url:
                problems.append(f"magazine card nav failed: {page.url}")

            # 댓글 위젯 로드 확인
            page.wait_for_timeout(800)
            has_comments = page.evaluate("() => !!document.querySelector('[data-comments] form')")
            if not has_comments:
                problems.append("comments form missing")

            page.screenshot(path=os.path.join(ROOT, "..", "browser", "ddlelab-case02-desktop.png"), full_page=False)
            ctx.close()

            ctx2 = browser.new_context(viewport={"width": 390, "height": 844})
            page2 = ctx2.new_page()
            page2.goto(BASE + "/reports/case-02-local-store.html", wait_until="load")
            page2.wait_for_timeout(500)
            page2.screenshot(path=os.path.join(ROOT, "..", "browser", "ddlelab-case02-mobile.png"), full_page=False)
            ctx2.close()
            browser.close()
    finally:
        server.terminate()
        server.wait(timeout=5)

    if problems:
        print("PROBLEMS:")
        for x in problems:
            print(" -", x)
        sys.exit(1)
    print("runtime checks OK")


if __name__ == "__main__":
    main()

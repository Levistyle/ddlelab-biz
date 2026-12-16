#!/usr/bin/env python3
"""사례 2호 페이지 검증 — 링크·구조·오버플로·콘솔·다운로드·복사 버튼."""
import json
import os
import re
import sys
from html.parser import HTMLParser
from urllib.parse import urlparse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES = [
    "index.html", "solutions.html", "education.html", "magazine.html",
    "store-diagnosis.html", "portfolio.html", "consulting.html", "contact.html",
    "reports/case-01-ecommerce.html", "reports/case-02-local-store.html",
]


class LinkParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
        self.ids = set()
        self.jsonld = []

    def handle_starttag(self, tag, attrs):
        d = dict(attrs)
        if "id" in d:
            self.ids.add(d["id"])
        for key in ("href", "src"):
            if key in d:
                self.links.append((tag, d[key]))
        if tag == "script" and d.get("type") == "application/ld+json":
            self._in_ld = True


errors = []


def check_page(rel):
    path = os.path.join(ROOT, rel)
    with open(path, encoding="utf-8") as f:
        text = f.read()
    p = LinkParser()
    p.feed(text)
    # JSON-LD
    for m in re.finditer(r'<script type="application/ld\+json">(.*?)</script>', text, re.S):
        try:
            json.loads(m.group(1))
        except Exception as e:
            errors.append(f"{rel}: JSON-LD parse error {e}")
    # links
    for tag, url in p.links:
        if not url or url.startswith(("mailto:", "tel:", "javascript:", "#")):
            continue
        u = urlparse(url)
        if u.scheme in ("http", "https"):
            continue
        target = url.split("#")[0].split("?")[0]
        if not target:
            # same-page anchor
            anchor = url.split("#")[1] if "#" in url else ""
            if anchor and anchor not in p.ids:
                errors.append(f"{rel}: missing anchor #{anchor}")
            continue
        base = os.path.dirname(path)
        resolved = os.path.normpath(
            os.path.join(base, target) if not target.startswith("/") else os.path.join(ROOT, target.lstrip("/"))
        )
        if not os.path.exists(resolved):
            errors.append(f"{rel}: broken link {url} -> {resolved}")
        if "#" in url:
            anchor = url.split("#")[1]
            if anchor and os.path.exists(resolved) and resolved.endswith(".html"):
                with open(resolved, encoding="utf-8") as f2:
                    if f'id="{anchor}"' not in f2.read():
                        errors.append(f"{rel}: missing anchor {url}")
    return text


def main():
    texts = {rel: check_page(rel) for rel in PAGES}
    raw = texts["reports/case-02-local-store.html"]
    # 필수 요소
    required = [
        ("GA4", "gtag/js?id=G-YQF623C0H5"),
        ("analytics.js", "../analytics.js?v=20261213b"),
        ("comments.js", "../comments.js?v=20261213"),
        ("comments widget", 'data-comments data-page="reports/case-02-local-store"'),
        ("cloudflare beacon", "static.cloudflareinsights.com/beacon.min.js"),
        ("beacon token", '2c3ef05287634153807d65bf2c7cd7b1'),
        ("canonical", '<link rel="canonical" href="https://ddlelab.com/reports/case-02-local-store.html">'),
        ("csv download", "../files/case-02-local-store-sample.csv"),
        ("prompt txt", "../files/case-02-local-store-prompts.txt"),
        ("report pdf", "../files/case-02-local-store-report.pdf"),
        ("kakao", "https://open.kakao.com/o/shuRn7Zi"),
        ("email", "datapd@ddlelab.com"),
        ("privacy footer", "진단·계산기 입력값을 서버로 보내지 않습니다. 댓글에 남긴 닉네임과 내용만 댓글 표시를 위해 저장하며, 개인정보는 받지 않습니다."),
    ]
    for name, needle in required:
        if needle not in raw:
            errors.append(f"case-02: missing {name}")
    # 금칙어 — 이번 회차에서 만들거나 고친 파일 기준
    bad = ["박경하", "18년차", "비전공자", "Maven", "pokoh@naver.com"]
    touched = ["reports/case-02-local-store.html"]
    for rel in touched:
        for b in bad:
            if b in texts[rel]:
                errors.append(f"FORBIDDEN {b} in {rel}")
    for f in ("files/case-02-local-store-prompts.txt",):
        with open(os.path.join(ROOT, f), encoding="utf-8") as fh:
            body = fh.read()
        for b in bad:
            if b in body:
                errors.append(f"FORBIDDEN {b} in {f}")
    # 사이트 전체 참고 확인 (오류 아님, 리포트용)
    legacy = []
    for rel, text in texts.items():
        for b in bad:
            if b in text and rel not in touched:
                legacy.append(f"{rel}:{b}")
    if legacy:
        print("legacy forbidden-word hits (기존 페이지, 참고):", ", ".join(sorted(set(legacy))))
    # CSV 헤더
    with open(os.path.join(ROOT, "files/case-02-local-store-sample.csv"), encoding="utf-8-sig") as f:
        header = f.readline().strip()
        rows = sum(1 for _ in f)
    print("CSV rows:", rows, "cols:", len(header.split(",")))
    if rows != 943:
        errors.append(f"CSV rows {rows} != 943")
    if len(header.split(",")) != 22:
        errors.append("CSV column count != 22")

    if errors:
        print("ERRORS:")
        for e in errors:
            print(" -", e)
        sys.exit(1)
    print("static checks OK")


if __name__ == "__main__":
    main()

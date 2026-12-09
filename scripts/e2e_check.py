#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""화면 실조작 검증 (Playwright) — 표본 → 점수 → 필터 → 정리된 표본 → 내보내기 → 영문판 → 모바일.

정적 서버를 이 프로세스 안에서 띄우고 실제 브라우저로 눌러 확인한다. 실패하면 종료코드 1.

사용법: python3 scripts/e2e_check.py [--headed] [--shots snapshots]
"""
from __future__ import annotations

import argparse
import functools
import http.server
import os
import pathlib
import re
import socketserver
import sys
import threading

ROOT = pathlib.Path(__file__).resolve().parents[1]
for cand in (pathlib.Path("/workspace/pwlibs"), pathlib.Path.home() / "pwlibs"):
    if cand.exists():
        os.environ["LD_LIBRARY_PATH"] = str(cand) + ":" + os.environ.get("LD_LIBRARY_PATH", "")

sys.path.insert(0, str(ROOT / "scripts"))
import sandbox_browser as sb  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

HANGUL = re.compile(r"[\uac00-\ud7af]")


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve(directory: pathlib.Path, port: int = 0):
    handler = functools.partial(Quiet, directory=str(directory))
    httpd = socketserver.TCPServer(("127.0.0.1", port), handler)
    httpd.allow_reuse_address = True
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--headed", action="store_true")
    ap.add_argument("--shots", default="")
    args = ap.parse_args()

    shots = pathlib.Path(args.shots) if args.shots else None
    if shots:
        shots.mkdir(parents=True, exist_ok=True)

    httpd = serve(ROOT)
    port = httpd.server_address[1]
    url = f"http://127.0.0.1:{port}/index.html"

    results: list[tuple[str, bool, str]] = []
    errors: list[str] = []

    def check(name: str, ok: bool, detail: str = "") -> None:
        results.append((name, bool(ok), detail))
        print(("  ✓ " if ok else "  ✗ ") + name + (f" — {detail}" if detail else ""))

    with sync_playwright() as p:
        browser = sb.launch(p)
        ctx = browser.new_context(viewport={"width": 1920, "height": 1080}, accept_downloads=True)
        page = ctx.new_page()
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))

        resp = page.goto(url, wait_until="load")
        page.wait_for_function("document.querySelector('#score').textContent.trim() !== '—'", timeout=25000)

        check("응답 200", resp is not None and resp.status == 200, str(resp.status if resp else "none"))
        check("h1 하나", page.locator("h1").count() == 1)
        check("입력 상태 — 선언/실제", "선언 8" in page.inner_text("#input-status"), page.inner_text("#input-status"))
        check("표본 점수 50.0", abs(float(page.inner_text("#score")) - 50.0) < 0.05, page.inner_text("#score"))
        check("등급 F", page.inner_text("#grade") == "F", page.inner_text("#grade"))
        check("발견 묶음 15건", page.locator("#findings li").count() == 15, str(page.locator("#findings li").count()))
        check("높음 3 · 보통 8", page.inner_text("#c-high") == "3" and page.inner_text("#c-med") == "8",
              f"{page.inner_text('#c-high')}/{page.inner_text('#c-med')}/{page.inner_text('#c-low')}")
        check("신호 막대 8개", page.locator("#signal-bars .axis").count() == 8)
        check("요건표 9행", page.locator("#checks-table tbody tr").count() == 9, str(page.locator("#checks-table tbody tr").count()))
        check("파일 대조 15행", page.locator("#files-table tbody tr").count() == 15, str(page.locator("#files-table tbody tr").count()))
        check("폴더 막대 9개", page.locator("#chart-body rect").count() == 9, str(page.locator("#chart-body rect").count()))
        check("보고서 문장 6개 이상", page.locator("#report-body li").count() >= 6, str(page.locator("#report-body li").count()))
        check("할 일 카드 3장", page.locator("#fix-cards .fixcard").count() == 3, str(page.locator("#fix-cards .fixcard").count()))
        check("KPI 넷", page.inner_text("#k-missing") == "1" and page.inner_text("#k-extra") == "7",
              f"{page.inner_text('#k-missing')}/{page.inner_text('#k-extra')}")

        if shots:
            page.screenshot(path=str(shots / "packcheck-01-defect-1920.png"), full_page=True)

        # 심각도 필터
        page.click('.seg[data-sev="high"]')
        high_n = page.locator("#findings li").count()
        check("높음 필터 3건", high_n == 3, str(high_n))
        page.click('.seg[data-sev="all"]')

        # 대조 필터
        page.click('.seg[data-file="missing"]')
        mis = page.locator("#files-table tbody tr").count()
        check("없는 파일 필터 1행", mis == 1, str(mis))
        page.click('.seg[data-file="extra"]')
        ext = page.locator("#files-table tbody tr").count()
        check("미선언 필터 7행", ext == 7, str(ext))
        page.click('.seg[data-file="all"]')

        # 정리된 패키지
        page.click("#sample-clean")
        page.wait_for_function("document.querySelector('#score').textContent.trim() === '100.0'", timeout=15000)
        check("정리된 패키지 100.0", page.inner_text("#score") == "100.0", page.inner_text("#score"))
        check("등급 A+", page.inner_text("#grade") == "A+", page.inner_text("#grade"))
        check("발견 없음 안내", "찾지 못했습니다" in page.inner_text("#findings"), page.inner_text("#findings")[:40])
        check("요건 9/9", page.inner_text("#checks-note").startswith("9 / 9"), page.inner_text("#checks-note"))

        # 내보내기
        page.click("#sample-defect-2")
        page.wait_for_function("document.querySelector('#score').textContent.trim() === '50.0'", timeout=15000)
        with page.expect_download() as dl:
            page.click("#export-csv")
        csv = pathlib.Path(dl.value.path()).read_text(encoding="utf-8-sig")
        check("CSV 내려받기", csv.splitlines()[0].startswith("경로") and len(csv.splitlines()) == 16, csv.splitlines()[0][:30])
        with page.expect_download() as dl2:
            page.click("#export-md")
        md = pathlib.Path(dl2.value.path()).read_text(encoding="utf-8")
        check("Markdown 내려받기", "패키지 제출 전 점검" in md, md[:40])
        page.click("#copy-report")
        page.wait_for_timeout(300)

        # 잘못된 JSON
        page.fill("#manifest-text", "{ name: ")
        page.click("#run-btn")
        page.wait_for_timeout(400)
        check("깨진 JSON 안내", "JSON" in page.inner_text("#input-status"), page.inner_text("#input-status")[:60])
        page.click("#sample-defect-2")
        page.wait_for_function("document.querySelector('#score').textContent.trim() === '50.0'", timeout=15000)

        # 영문판
        en = ctx.new_page()
        en.on("console", lambda m: errors.append("en:" + m.text) if m.type == "error" else None)
        en.goto(url + "?lang=en", wait_until="load")
        en.wait_for_function("document.querySelector('#score').textContent.trim() !== '—'", timeout=25000)
        check("영문 html lang", en.evaluate("document.documentElement.lang") == "en", en.evaluate("document.documentElement.lang"))
        en_txt = en.inner_text("body")
        ratio = len(HANGUL.findall(en_txt)) / max(1, len(re.findall(r"[A-Za-z\uac00-\ud7af]", en_txt)))
        check("영문판 한글 5% 미만", ratio < 0.05, f"{ratio:.3f}")
        check("영문 표본 점수", en.inner_text("#score") == "50.0", en.inner_text("#score"))
        en.click("#sample-clean")
        en.wait_for_function("document.querySelector('#score').textContent.trim() === '100.0'", timeout=15000)
        check("영문 정리된 패키지 100.0", en.inner_text("#score") == "100.0", en.inner_text("#score"))
        if shots:
            en.screenshot(path=str(shots / "packcheck-02-en-1920.png"), full_page=True)
        en.close()

        # 모바일
        mob = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
        mp = mob.new_page()
        mp.on("console", lambda m: errors.append("m:" + m.text) if m.type == "error" else None)
        mp.goto(url, wait_until="load")
        mp.wait_for_function("document.querySelector('#score').textContent.trim() !== '—'", timeout=25000)
        ow = mp.evaluate("Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth")
        check("390 가로 넘침 0", ow <= 1, f"{ow}px")
        small = mp.evaluate("""() => [...document.querySelectorAll('a,button,input,select,textarea,summary')]
            .filter(el => el.offsetParent !== null)
            .filter(el => Number(getComputedStyle(el).opacity) > 0.05)
            .filter(el => { const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2 && (r.height < 44 || r.width < 24); }).length""")
        check("390 터치 타겟 44px", small == 0, f"{small} small")
        if shots:
            mp.screenshot(path=str(shots / "packcheck-03-390.png"), full_page=True)
        mob.close()

        check("콘솔 오류 0", len(errors) == 0, "; ".join(errors[:3]))
        ctx.close()
        browser.close()

    passed = sum(1 for _, ok, _ in results if ok)
    print(f"\n{passed}/{len(results)} 통과")
    return 0 if passed == len(results) else 1


if __name__ == "__main__":
    sys.exit(main())

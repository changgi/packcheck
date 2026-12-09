#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Packcheck 아이콘·공유 카드(og.png 1200×630)를 만든다. 화면과 같은 팔레트, Pillow 만 사용.

실행: python3 scripts/make_og.py
"""
from __future__ import annotations

import pathlib

from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"

FONT_SANS = ["/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumGothic.ttf"]
FONT_SANS_B = ["/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Bold.otf", "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumGothicBold.ttf"]
FONT_SERIF_B = ["/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Bold.otf", "/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumMyeongjoBold.ttf"]
FONT_MONO = ["/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"]

PAPER = (245, 242, 233)
CARD = (255, 253, 247)
INK = (22, 29, 47)
INK2 = (42, 51, 71)
MUT = (74, 83, 102)
FAINT = (95, 89, 76)
RULE = (215, 210, 196)
NAVY = (34, 48, 77)
SIGNAL = (161, 63, 38)
AMBER = (125, 98, 8)


def _font(paths, size):
    for p in paths:
        if pathlib.Path(p).exists():
            try:
                return ImageFont.truetype(p, size)
            except OSError:
                continue
    return ImageFont.load_default()


def sans(size):
    return _font(FONT_SANS, size)


def sans_b(size):
    return _font(FONT_SANS_B, size)


def serif_b(size):
    return _font(FONT_SERIF_B, size)


def mono(size):
    return _font(FONT_MONO, size)


ROWS = [(0.0, True), (0.0, True), (0.0, False), (0.0, True)]


def icons() -> None:
    """왼쪽: 적어 둔 목록(3줄), 오른쪽: 실제 폴더(3줄+빠진 한 줄)."""
    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Packcheck">\n'
        '<rect width="64" height="64" rx="13" fill="#22304d"/>\n'
        '<rect x="12" y="16" width="16" height="4" rx="2" fill="#f6f3e9"/>\n'
        '<rect x="12" y="26" width="16" height="4" rx="2" fill="#f6f3e9"/>\n'
        '<rect x="12" y="36" width="16" height="4" rx="2" fill="#f6f3e9"/>\n'
        '<rect x="12" y="46" width="16" height="4" rx="2" fill="#f6f3e9"/>\n'
        '<rect x="36" y="16" width="16" height="4" rx="2" fill="#f6f3e9"/>\n'
        '<rect x="36" y="26" width="16" height="4" rx="2" fill="#f6f3e9"/>\n'
        '<rect x="36" y="36" width="16" height="4" rx="2" fill="#c45c3a"/>\n'
        '<rect x="36" y="46" width="16" height="4" rx="2" fill="#f6f3e9"/>\n'
        "</svg>\n"
    )
    (ASSETS / "favicon.svg").write_text(svg, encoding="utf-8")

    for size, name in [(32, "favicon-32.png"), (180, "apple-touch-icon.png"), (192, "icon-192.png"), (512, "icon-512.png")]:
        img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        d.rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * 13 / 64), fill=NAVY)
        s = size / 64
        for i in range(4):
            y = (16 + i * 10) * s
            d.rounded_rectangle([12 * s, y, 28 * s, y + 4 * s], radius=max(1, int(2 * s)), fill=(246, 243, 233))
            color = (196, 92, 58) if i == 2 else (246, 243, 233)
            d.rounded_rectangle([36 * s, y, 52 * s, y + 4 * s], radius=max(1, int(2 * s)), fill=color)
        img.save(ASSETS / name)


def og_card() -> None:
    W, H = 1200, 630
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)
    for x in range(0, W, 40):
        d.line([x, 0, x, H], fill=(238, 234, 224), width=1)
    for y in range(0, H, 40):
        d.line([0, y, W, y], fill=(238, 234, 224), width=1)
    d.rectangle([0, 0, W, 10], fill=NAVY)

    d.rounded_rectangle([64, 54, 118, 108], radius=12, fill=NAVY)
    for i in range(4):
        y = 68 + i * 10
        d.rectangle([76, y, 92, y + 3], fill=(246, 243, 233))
        d.rectangle([100, y, 116, y + 3], fill=(196, 92, 58) if i == 2 else (246, 243, 233))
    d.text((136, 58), "Packcheck", font=serif_b(40), fill=INK)
    d.text((138, 104), "패키지 제출 전 점검 · package check before shipping", font=sans(19), fill=MUT)

    d.text((64, 168), "적어 둔 파일과", font=serif_b(58), fill=INK)
    d.text((64, 240), "실제로 든 파일", font=serif_b(58), fill=INK)
    d.text((64, 330), "선언 누락 · 미선언 파일 · 비밀값 이름 · 파일 이름 위생 ·", font=sans(24), fill=INK2)
    d.text((64, 368), "제출 요건을 세어 고칠 순서를 남깁니다.", font=sans(24), fill=INK2)

    d.rounded_rectangle([788, 140, 1136, 486], radius=18, fill=CARD, outline=RULE, width=2)
    d.text((820, 166), "표본 · travel-plan-mvp-builder", font=sans_b(19), fill=INK)
    d.rounded_rectangle([820, 204, 892, 280], radius=12, fill=(248, 231, 224), outline=(161, 63, 38), width=2)
    d.text((842, 222), "F", font=serif_b(40), fill=SIGNAL)
    d.text((912, 212), "50.0", font=serif_b(54), fill=NAVY)
    d.text((1040, 242), "/ 100", font=mono(22), fill=FAINT)
    rows = [("선언했지만 없음", "1", SIGNAL), ("실재하지만 미선언", "7", SIGNAL), ("맞은 파일", "6", (28, 92, 70))]
    y = 312
    for k, v, c in rows:
        d.text((820, y), k, font=sans(20), fill=INK2)
        d.text((1064, y), v, font=sans_b(20), fill=c)
        d.line([820, y + 34, 1104, y + 34], fill=RULE, width=1)
        y += 48
    d.text((64, 536), "changgi.github.io/packcheck · MIT · no server", font=mono(19), fill=MUT)
    img.save(ROOT / "og.png")


if __name__ == "__main__":
    icons()
    og_card()
    print("icons + og.png written")

#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""표본 접속기록 2종(결함·정합)을 만들고 data/samples.js 로 묶는다.

실행: python3 scripts/build_samples.py
"""
from __future__ import annotations

import datetime as dt
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[1]
DATA = ROOT / "data"

KO_HEAD = "시각,사용자,행위,대상,결과,IP"
EN_HEAD = "time,user,action,target,result,ip"

KO_USERS = ["김서연", "박준호", "이하늘", "최민지", "정우진", "한지훈(퇴사)", "오세라", "admin"]
EN_USERS = ["Seoyeon Kim", "Junho Park", "Haneul Lee", "Minji Choi", "Woojin Jung", "Jihun Han (left)", "Sera Oh", "admin"]
KO_DOCS = ["2026-보존-0114", "2026-보존-0115", "2026-이관-0203", "2026-열람-0077", "2026-정리-0041", "2026-보존-0119"]
EN_DOCS = ["2026-ret-0114", "2026-ret-0115", "2026-transfer-0203", "2026-access-0077", "2026-sort-0041", "2026-ret-0119"]


def row(t: dt.datetime, user: str, action: str, target: str, result: str, ip: str) -> str:
    return f"{t:%Y-%m-%d %H:%M:%S},{user},{action},{target},{result},{ip}"


def busy(lang: str) -> str:
    users = KO_USERS if lang == "ko" else EN_USERS
    docs = KO_DOCS if lang == "ko" else EN_DOCS
    dl = "내려받기" if lang == "ko" else "download"
    view = "열람" if lang == "ko" else "view"
    login = "로그인" if lang == "ko" else "login"
    deny = "접근 거부" if lang == "ko" else "access denied"
    admin = "관리자 설정" if lang == "ko" else "admin change"
    delete = "삭제" if lang == "ko" else "delete"
    ok = "성공" if lang == "ko" else "ok"
    no = "거부" if lang == "ko" else "denied"
    out = [KO_HEAD if lang == "ko" else EN_HEAD]
    d = dt.datetime(2026, 11, 2, 9, 5, 0)

    # 평일 정상 업무 — 11-06~11-11 은 기록 공백으로 비워 둔다
    gaps = {dt.date(2026, 11, 6), dt.date(2026, 11, 7), dt.date(2026, 11, 8), dt.date(2026, 11, 9), dt.date(2026, 11, 10)}
    seq = 0
    for day in range(2, 31):
        date = dt.date(2026, 11, day)
        if date in gaps or date.weekday() >= 5:
            continue
        for i, user in enumerate(users[:5]):
            t = dt.datetime(date.year, date.month, date.day, 9 + (i % 4), 10 + (day * 3 + i * 7) % 40, 0)
            seq += 1
            out.append(row(t, user, login, "-", ok, f"10.20.{2 + i}.{11 + day}"))
            out.append(row(t + dt.timedelta(minutes=4), user, view, docs[(day + i) % len(docs)], ok, f"10.20.{2 + i}.{11 + day}"))
        t2 = dt.datetime(date.year, date.month, date.day, 14, 20 + (day * 7) % 30, 0)
        out.append(row(t2, users[day % 5], dl, docs[day % len(docs)], ok, f"10.20.{2 + day % 5}.{11 + day}"))

    # R1 이하늘 63건 내려받기
    for k in range(72):
        date = dt.date(2026, 11, 2 + (k % 28))
        if date in gaps:
            continue
        t = dt.datetime(date.year, date.month, date.day, 10 + (k % 6), (k * 7) % 60, 0)
        out.append(row(t, users[2], dl, docs[k % len(docs)], ok, "10.20.4.31"))

    # R3 박준호 접근 거부 24건
    for k in range(24):
        date = dt.date(2026, 11, 12 + (k % 15))
        t = dt.datetime(date.year, date.month, date.day, 11, (k * 3) % 60, 0)
        out.append(row(t, users[1], deny, docs[0], no, "10.20.3.44"))

    # R8 김서연 — 같은 IP에서 6회 연속 거부 뒤 성공 (11-20)
    for k in range(6):
        out.append(row(dt.datetime(2026, 11, 20, 13, 5 + k, 0), users[0], deny, docs[3], no, "10.20.9.77"))
    out.append(row(dt.datetime(2026, 11, 20, 13, 12, 0), users[0], login, "-", ok, "10.20.9.77"))

    # R4 퇴사 계정 한지훈 — 11-13~11-19 7건
    for k in range(7):
        date = dt.date(2026, 11, 13 + k)
        out.append(row(dt.datetime(date.year, date.month, date.day, 15, 10 + k, 0), users[5], view, docs[k % len(docs)], ok, "10.20.11.9"))

    # R5 오세라 — 12건 중 8건이 야간·주말
    night_slots = [(3, 23, 12), (4, 0, 40), (14, 22, 55), (15, 2, 15), (19, 23, 30), (20, 1, 5), (21, 22, 45), (25, 3, 20)]
    for k in range(8):
        day, hh, mm = night_slots[k]
        out.append(row(dt.datetime(2026, 11, day, hh, mm, 0), users[6], view, docs[k % 4], ok, "10.20.6.18"))
    for k in range(4):
        out.append(row(dt.datetime(2026, 11, 17 + k % 3, 10, 20 + k, 0), users[6], view, docs[k % 4], ok, "10.20.6.18"))

    # R7 최민지 삭제 2건 (낮)
    out.append(row(dt.datetime(2026, 11, 17, 16, 30, 0), users[3], delete, docs[4], ok, "10.20.5.12"))
    out.append(row(dt.datetime(2026, 11, 25, 15, 5, 0), users[3], delete, docs[1], ok, "10.20.5.12"))

    # R2 심야 관리자 작업 3건
    out.append(row(dt.datetime(2026, 11, 11, 3, 5, 0), users[7], admin, "권한 정책" if lang == "ko" else "permission policy", ok, "10.20.1.2"))
    out.append(row(dt.datetime(2026, 11, 18, 2, 14, 0), users[7], admin, "로그 보존기간" if lang == "ko" else "log retention", ok, "10.20.1.2"))
    out.append(row(dt.datetime(2026, 11, 24, 23, 40, 0), users[7], delete, docs[0], ok, "10.20.1.2"))

    # 읽지 못한 행 1개
    out.append("2026-13-40 99:99,알수없음,열람,-,성공,-" if lang == "ko" else "2026-13-40 99:99,unknown,view,-,ok,-")

    body = out[1:]
    body.sort(key=lambda line: line[:19])
    return out[0] + "\n" + "\n".join(body) + "\n"


def clean(lang: str) -> str:
    users = KO_USERS if lang == "ko" else EN_USERS
    docs = KO_DOCS if lang == "ko" else EN_DOCS
    dl = "내려받기" if lang == "ko" else "download"
    view = "열람" if lang == "ko" else "view"
    login = "로그인" if lang == "ko" else "login"
    ok = "성공" if lang == "ko" else "ok"
    out = [KO_HEAD if lang == "ko" else EN_HEAD]
    for day in range(2, 31):
        date = dt.date(2026, 11, day)
        if date.weekday() >= 5:
            continue
        for i in range(3):
            t = dt.datetime(date.year, date.month, date.day, 9 + i * 2, 15 + (day + i * 9) % 40, 0)
            user = users[(day + i) % 5]
            out.append(row(t, user, login, "-", ok, f"10.20.{2 + i}.{20 + day}"))
            out.append(row(t + dt.timedelta(minutes=3), user, view, docs[(day + i) % len(docs)], ok, f"10.20.{2 + i}.{20 + day}"))
            if i == 0:
                out.append(row(t + dt.timedelta(minutes=9), user, dl, docs[(day + i) % len(docs)], ok, f"10.20.{2 + i}.{20 + day}"))
    body = out[1:]
    body.sort(key=lambda line: line[:19])
    return out[0] + "\n" + "\n".join(body) + "\n"


def main() -> None:
    DATA.mkdir(exist_ok=True)
    pairs = {}
    for lang in ("ko", "en"):
        b = busy(lang)
        c = clean(lang)
        (DATA / f"sample-busy-{lang}.csv").write_text(b, encoding="utf-8")
        (DATA / f"sample-clean-{lang}.csv").write_text(c, encoding="utf-8")
        pairs[lang] = (b, c)
    js = ["/* 표본 접속기록 — data/sample-*-{ko,en}.csv 와 같은 내용. 브라우저가 파일을 읽지 않도록 묶었다. */", ""]
    for lang in ("ko", "en"):
        for name, text in zip(("BUSY", "CLEAN"), pairs[lang]):
            js.append(f"export const SAMPLE_{name}_{lang.upper()} = {text!r};".replace("'", "`") if "`" not in text else "")
    # 위 방식은 작은따옴표 포함 시 깨질 수 있어 JSON 문자열로 다시 만든다
    import json
    js = ["/* 표본 접속기록 — data/sample-*-{ko,en}.csv 와 같은 내용. 브라우저가 파일을 읽지 않도록 묶었다. */", ""]
    for lang in ("ko", "en"):
        for name, text in zip(("BUSY", "CLEAN"), pairs[lang]):
            js.append(f"export const SAMPLE_{name}_{lang.upper()} = {json.dumps(text, ensure_ascii=False)};")
    js.append("")
    js.append("export function sample(kind, lang) {")
    js.append("  const L = lang === 'en' ? 'EN' : 'KO';")
    js.append("  const K = kind === 'clean' ? 'CLEAN' : 'BUSY';")
    js.append("  return { BUSY_KO: SAMPLE_BUSY_KO, CLEAN_KO: SAMPLE_CLEAN_KO, BUSY_EN: SAMPLE_BUSY_EN, CLEAN_EN: SAMPLE_CLEAN_EN }[`${K}_${L}`];")
    js.append("}")
    (DATA / "samples.js").write_text("\n".join(js) + "\n", encoding="utf-8")
    print("samples written:", {k: (len(v[0].splitlines()), len(v[1].splitlines())) for k, v in pairs.items()})


if __name__ == "__main__":
    main()

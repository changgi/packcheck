#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""serve_threaded.py — design-17 감사용 로컬 서버(스레드). 단일 스레드 http.server 가
동시 요청에서 ERR_EMPTY_RESPONSE 를 내 감사 점수가 흔들리는 것을 막는다.

사용법: python3 scripts/serve_threaded.py [포트] [디렉터리]
"""
from __future__ import annotations

import functools
import http.server
import pathlib
import socketserver
import sys


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main() -> int:
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8191
    root = sys.argv[2] if len(sys.argv) > 2 else str(pathlib.Path(__file__).resolve().parents[1])
    handler = functools.partial(Quiet, directory=root)
    socketserver.ThreadingTCPServer.allow_reuse_address = True
    with socketserver.ThreadingTCPServer(("127.0.0.1", port), handler) as httpd:
        httpd.serve_forever()
    return 0


if __name__ == "__main__":
    sys.exit(main())

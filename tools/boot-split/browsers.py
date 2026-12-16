#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""브라우저 실행 재시도 도우미 — 이 환경은 프로세스/스레드 한도(256)가 빡빡해 다른 작업과 겹치면
pthread_create EAGAIN 으로 죽는다. 몇 번 쉬었다 다시 띄운다."""
import os, time
from playwright.sync_api import sync_playwright

ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}


def launch(p, tries=12, wait=10, args=None):
    args = args or []
    last = None
    for i in range(tries):
        try:
            return p.chromium.launch(env=ENV, args=[
                "--autoplay-policy=no-user-gesture-required",
                "--disable-gpu", "--disable-software-rasterizer",
                "--renderer-process-limit=1", "--js-flags=--max-old-space-size=384",
                "--disable-dev-shm-usage", "--mute-audio",
            ] + args)
        except Exception as e:
            last = e
            print(f"  [launch retry {i+1}/{tries}] {str(e)[:80]}", flush=True)
            time.sleep(wait)
    raise SystemExit(f"브라우저를 띄우지 못했다: {str(last)[:120]}")

# -*- coding: utf-8 -*-
"""playwright 실행 도우미 — 다른 작업과 같이 돌 때 브라우저 실행이 자주 막혀(스레드 부족) 재시도한다."""
import time
from playwright.sync_api import sync_playwright

def launch(p, tries=20, wait=20, args=None):
    a = args or ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"]
    last = None
    for i in range(tries):
        try:
            return p.chromium.launch(args=a)
        except Exception as e:
            last = e
            print("  ..launch retry %d: %s" % (i + 1, str(e)[:90]), flush=True)
            time.sleep(wait)
    raise last

#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""번들(assets/rkb-eager.{js,css}) 안의 '/* ── assets/FILE ── */' 구간을 실제 파일 내용으로 맞춘다.

  python3 tools/bundle_sync.py assets/rk-live-v652.js [assets/....]
  python3 tools/bundle_sync.py --check        # 어긋난 구간만 보고
"""
import os
import sys

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def sections(text):
    """[(name, start_of_marker, start_of_body, end_of_body)] — 다음 마커 앞까지."""
    out = []
    key = '/* ── assets/'
    i = text.find(key)
    while i >= 0:
        j = text.find(' ── */', i)
        if j < 0:
            break
        name = text[i + len(key):j]
        body_start = j + len(' ── */')
        nxt = text.find(key, body_start)
        out.append((name, i, body_start, nxt if nxt > 0 else len(text)))
        i = nxt
    return out


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    check = "--check" in sys.argv
    targets = []
    for a in args:
        targets.append(os.path.basename(a))
    files = ["assets/rkb-eager.js", "assets/rkb-eager.css"]
    bad = 0
    for bf in files:
        p = os.path.join(BASE, bf)
        text = open(p, encoding="utf-8").read()
        orig = text
        for (name, s, bs, be) in sections(text):
            if targets and name not in targets:
                continue
            src = os.path.join(BASE, "assets", name)
            if not os.path.exists(src):
                print("  ? 없는 파일:", name)
                continue
            body = open(src, encoding="utf-8").read()
            cur = text[bs:be]
            if cur.strip() == body.strip():
                continue
            bad += 1
            if check:
                print("  ≠ 어긋남:", bf, name)
            else:
                # 마커와 다음 마커 사이를 파일 내용으로 교체(구분 줄바꿈 유지)
                rep = "\n" + body.rstrip("\n") + "\n\n"
                text = text[:bs] + rep + text[be:]
                print("  = 맞춤:", bf, name)
        if text != orig and not check:
            open(p, "w", encoding="utf-8").write(text)
    if check and bad == 0:
        print("  ✓ 번들 모두 같음")
    return 0


if __name__ == "__main__":
    sys.exit(main())

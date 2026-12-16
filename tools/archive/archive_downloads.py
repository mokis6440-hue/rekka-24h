#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v688 — 작업 폴더(downloads)에 흩어진 «예전에 만든» 홍보영상·레키 이미지 구버전을
        downloads/_이전본_관리자보관/<날짜>/ 로 모으고 MAP.json 을 남긴다.

원칙
  · 오늘(2026-12-16) 만든 파일과, 청구·견적·세금·계약 같은 «업무 서류»는 건드리지 않는다.
  · 홍보영상·판플렛·레키/마스코트/생성 이미지 중 «오늘 이전» 파일만 옮긴다.
  · 옮긴 뒤에도 원래 경로를 MAP.json 에 남겨 언제든 되돌릴 수 있다.

  python3 tools/archive/archive_downloads.py plan
  python3 tools/archive/archive_downloads.py move
"""
import json
import os
import re
import shutil
import sys
import time

WS = '/workspace'
SRC = os.path.join(WS, 'downloads')
DST = os.path.join(SRC, '_이전본_관리자보관')
TODAY = '2026-12-16'
NAME_RE = re.compile(r'(promo|판플렛|pamphlet|mascot|rekki|레키|홍보|xcient|시네마|mini-tv|카카오|kakao)', re.I)
EXTS = ('.mp4', '.webm', '.mov', '.png', '.jpg', '.jpeg', '.gif', '.pdf')
SKIP_DIRS = ('_이전본_관리자보관',)


def scan():
    rows = []
    for dp, dn, fn in os.walk(SRC):
        if any(s in dp for s in SKIP_DIRS):
            continue
        for f in fn:
            p = os.path.join(dp, f)
            if os.path.splitext(f)[1].lower() not in EXTS:
                continue
            if not NAME_RE.search(f):
                continue
            st = os.stat(p)
            day = time.strftime('%Y-%m-%d', time.localtime(st.st_mtime))
            if day >= TODAY:
                continue                       # 오늘 만든 최신본은 그대로 둔다
            rows.append((day, p, st.st_size))
    rows.sort()
    return rows


def do_plan():
    rows = scan()
    for day, p, s in rows:
        print('%-12s %8.2fMB  %s' % (day, s / 1e6, os.path.relpath(p, SRC)))
    print('합계 %.1f MB · %d개' % (sum(r[2] for r in rows) / 1e6, len(rows)))


def do_move():
    rows = scan()
    mp = os.path.join(DST, 'MAP.json')
    old = {}
    if os.path.exists(mp):
        try:
            old = json.load(open(mp, encoding='utf-8'))
        except Exception:
            old = {}
    moved = old.get('moved', []) if isinstance(old, dict) else []
    done = {m['to'] for m in moved}
    for day, p, s in rows:
        rel = os.path.relpath(p, SRC)
        target_dir = os.path.join(DST, day)
        os.makedirs(target_dir, exist_ok=True)
        to = os.path.join(target_dir, os.path.basename(p))
        if to in done or os.path.exists(to):
            continue
        shutil.move(p, to)
        moved.append({'from': 'downloads/' + rel, 'to': 'downloads/' + os.path.relpath(to, SRC), 'size': s, 'day': day})
        print('MOVED', rel, '->', os.path.relpath(to, SRC))
    data = {
        'note': '렉카연대 24시 — 예전에 만든 홍보영상·레키/마스코트 이미지 보관(오늘 최신본·업무 서류는 제외). '
                '원래 경로는 from 에 그대로 남아 있어 되돌릴 수 있다.',
        'built': TODAY,
        'count': len(moved),
        'size': sum(m['size'] for m in moved),
        'moved': moved,
    }
    with open(mp, 'w', encoding='utf-8') as fh:
        json.dump(data, fh, ensure_ascii=False, indent=1)
    print('MAP', mp, len(moved), '건 %.1f MB' % (data['size'] / 1e6))


if __name__ == '__main__':
    {'plan': do_plan, 'move': do_move}[sys.argv[1] if len(sys.argv) > 1 else 'plan']()

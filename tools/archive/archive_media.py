#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v688 — 구버전 미디어 관리자 보관함(assets/admin-archive) 정리 도구

사용법
  python3 tools/archive/archive_media.py plan     # 옮길 목록·참조 확인만 (아무것도 안 바꿈)
  python3 tools/archive/archive_media.py move     # git mv 로 assets/admin-archive/<group>/ 로 옮김
  python3 tools/archive/archive_media.py thumbs   # 미리보기 썸네일 생성 (thumbs/)
  python3 tools/archive/archive_media.py manifest  # manifest.json 생성
  python3 tools/archive/archive_media.py check     # 현재 앱 코드가 보관함 파일을 아직 참조하는지 검사

원칙
  · 오늘 최종본(v18 올인원 홍보영상 · 안내영상 v4(01~21) · 판플렛 v770f · 대문/레키 v677 자산)은 절대 건드리지 않는다.
  · 옮긴 뒤에는 일반 고객 화면(대문 TV 순환·광고 기본영상·앱 안내)이 그 경로를 참조하지 않아야 한다.
"""
import json
import os
import subprocess
import sys

BASE = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ARC = 'assets/admin-archive'

# (그룹, 파일, 제목, 버전표기, 대체 최신본)
ITEMS = [
    # ── 홍보영상 구버전 ─────────────────────────────────────────────
    ('video', 'rekka-promo-allinone-v17.mp4', '올인원 홍보영상 v17', 'v17', 'assets/rekka-promo-allinone-v18-final.mp4'),
    ('video', 'rekka-promo-allinone-v16b.mp4', '올인원 홍보영상 v16b (레키)', 'v16b', 'assets/rekka-promo-allinone-v18-final.mp4'),
    ('video', 'rekka-promo-allinone-v14.mp4', '올인원 홍보영상 v14', 'v14', 'assets/rekka-promo-allinone-v18-final.mp4'),
    ('video', 'rekka-playstore-promo-v5.mp4', '플레이스토어 홍보영상 v5', 'v5', 'assets/rekka-promo-allinone-v18-final.mp4'),
    ('video', 'rekka-playstore-promo-v4.mp4', '플레이스토어 홍보영상 v4', 'v4', 'assets/rekka-promo-allinone-v18-final.mp4'),
    ('video', 'rekka-playstore-promo-v3.mp4', '플레이스토어 홍보영상 v3', 'v3', 'assets/rekka-promo-allinone-v18-final.mp4'),
    ('video', 'rekka-promo-v5-hero.mp4', '히어로 홍보영상 v5', 'v5', 'assets/rekka-promo-allinone-v18-final.mp4'),
    ('video', 'rekka-v612-onelink-clip.mp4', 'v612 원링크 레이더 클립', 'v612', 'assets/rekka-promo-allinone-v18-final.mp4'),

    # ── 시네마틱 · 계절(구) 영상 ───────────────────────────────────
    ('cinematic', 'rekki-night-drive.mp4', '레키 야간 주행 시네마틱', '12-15', ''),
    ('cinematic', 'rekki-bridge-hero.mp4', '레키 대교 히어로', '12-15', ''),
    ('cinematic', 'rekki-blockbuster-mobile.mp4', '레키 블록버스터 (모바일)', '12-15', ''),
    ('cinematic', 'rekki-tunnel-fog.mp4', '레키 터널 안개', '12-15', ''),
    ('cinematic', 'xcient-0-orbit-blue.mp4', '엑시언트 궤도 (블루)', '12-11', 'assets/xcient-0-orbit.mp4'),
    ('cinematic', 'xcient-1-dusk-blue.mp4', '엑시언트 새벽 (블루)', '12-11', 'assets/xcient-1-dusk.mp4'),
    ('cinematic', 'xcient-2-rain-blue.mp4', '엑시언트 비 (블루)', '12-11', 'assets/xcient-2-rain.mp4'),
    ('cinematic', 'xcient-3-spring-blue.mp4', '엑시언트 봄 (블루)', '12-11', 'assets/xcient-3-spring.mp4'),
    ('cinematic', 'xcient-4-summer-blue.mp4', '엑시언트 여름 (블루)', '12-11', 'assets/xcient-4-summer.mp4'),
    ('cinematic', 'xcient-5-autumn-blue.mp4', '엑시언트 가을 (블루)', '12-11', 'assets/xcient-5-autumn.mp4'),
    ('cinematic', 'xcient-6-winter-blue.mp4', '엑시언트 겨울 (블루)', '12-11', 'assets/xcient-6-winter.mp4'),
    ('cinematic', 'xcient-7-traffic-blue.mp4', '엑시언트 정체 (블루)', '12-11', 'assets/xcient-7-traffic.mp4'),
    ('cinematic', 'xcient-6-snow.mp4', '엑시언트 눈길 (구)', '12-11', 'assets/xcient-6-winter.mp4'),
    ('cinematic', 'xcient-blue-1-dusk.mp4', '엑시언트 노을 (블루 구)', '12-11', 'assets/xcient-1-dusk.mp4'),
    ('cinematic', 'xcient-blue-2-crane.mp4', '엑시언트 크레인 구난 (구)', '12-11', 'assets/xcient-2-rain.mp4'),
    ('cinematic', 'xcient-blue-3-rescue.mp4', '엑시언트 구난 작업 (구)', '12-11', 'assets/xcient-8-reverse.mp4'),
    ('cinematic', 'xcient-blue-4-wingbody.mp4', '엑시언트 윙바디 구난 (구)', '12-11', 'assets/xcient-8-reverse.mp4'),
    ('cinematic', 'xcient-blue-5-dawn-rain.mp4', '엑시언트 새벽 빗길 (구)', '12-11', 'assets/xcient-2-rain.mp4'),
    ('cinematic', 'xcient-mid-3trucks-drone.mp4', '엑시언트 3대 드론뷰 (구)', '12-11', 'assets/xcient-0-orbit.mp4'),

    # ── 판플렛 · 인쇄물 구버전 ─────────────────────────────────────
    ('pamphlet', 'rekka-pamphlet-v614-landscape.png', '판플렛 v614 가로형', 'v614', 'assets/rekka-pamphlet-v770f-landscape.png'),
    ('pamphlet', 'rekka-pamphlet-v614-portrait.png', '판플렛 v614 세로형', 'v614', 'assets/rekka-pamphlet-v770f-portrait.png'),
    ('pamphlet', 'rekka-pamphlet-v611-landscape.png', '판플렛 v611 가로형', 'v611', 'assets/rekka-pamphlet-v770f-landscape.png'),
    ('pamphlet', 'rekka-pamphlet-v611-portrait.png', '판플렛 v611 세로형', 'v611', 'assets/rekka-pamphlet-v770f-portrait.png'),
    ('pamphlet', 'rekka-pamphlet-v16-landscape.png', '판플렛 v16 가로형', 'v16', 'assets/rekka-pamphlet-v770f-landscape.png'),
    ('pamphlet', 'rekka-pamphlet-v16-portrait.png', '판플렛 v16 세로형', 'v16', 'assets/rekka-pamphlet-v770f-portrait.png'),
    ('pamphlet', '렉카연대-판플렛-v614-A4.pdf', '판플렛 v614 A4 인쇄본(PDF)', 'v614', 'assets/rekka-pamphlet-v770f-portrait.png'),
    ('pamphlet', 'rekka-ad-pamphlet-v546.png', '광고 판플렛 v546', 'v546', 'assets/rekka-pamphlet-v770f-landscape.png'),
    ('pamphlet', 'rekka-cctv-pamphlet.png', '도로 CCTV 안내 구판', '12-13', 'assets/cctv-pamphlet-portrait.png'),
    ('pamphlet', 'cctv-pamphlet-landscape.png', '도로 CCTV 안내 가로형(구)', '12-15', 'assets/cctv-pamphlet-portrait.png'),

    # ── 레키 · 생성 이미지 구버전 ──────────────────────────────────
    ('mascot', 'rekki-mascot-nohook.png', '레키 마스코트 (후크 없음)', '12-14', 'assets/rekki-mascot.png'),
    ('mascot', 'rekki-state-talk.png', '레키 표정 (말하기 구)', '12-14', 'assets/rekki-state-speak.png'),
    ('mascot', 'rekki-badge.png', '레키 배지 (구)', '12-14', 'assets/rekki-home-logo.png'),
    ('mascot', 'rekki-guide-front-v655.png', '레키 4면 안내 (앞) v655', 'v655', 'assets/rekki-3d-body.png'),
    ('mascot', 'rekki-guide-left-v655.png', '레키 4면 안내 (왼쪽) v655', 'v655', 'assets/rekki-3d-body.png'),
    ('mascot', 'rekki-guide-rear-v655.png', '레키 4면 안내 (뒤) v655', 'v655', 'assets/rekki-3d-body.png'),
    ('mascot', 'rekki-guide-right-v655.png', '레키 4면 안내 (오른쪽) v655', 'v655', 'assets/rekki-3d-body.png'),
    ('mascot', 'rekki-3d-empathy.webm', '레키 3D 공감 동작 (구)', '12-15', 'assets/rekki-3d-speaking.webm'),
    ('mascot', 'greet-arrival.jpg', '첫 화면 도착 인사 이미지 (구)', '12-11', 'assets/rekki-3d-base.png'),
    ('mascot', 'tv-poster.jpg', '모니터 포스터 (구)', '12-11', 'assets/rekka-promo-poster-v1.jpg'),
]

GROUPS = {
    'video': '홍보영상 (구버전)',
    'cinematic': '시네마틱 · 계절 영상 (구)',
    'pamphlet': '판플렛 · 인쇄물 (구버전)',
    'mascot': '레키 · 생성 이미지 (구버전)',
}


def sh(cmd, cwd=BASE):
    return subprocess.run(cmd, cwd=cwd, shell=True, capture_output=True, text=True)


def git_date(path):
    # «처음 만든 날» = 그 파일 이력에서 가장 오래된 커밋 날짜(옮긴 커밋까지 --follow 로 따라간다)
    r = sh('git log --follow --date=format:%Y-%m-%d --format=%ad -- "' + path + '"')
    lines = [x.strip() for x in (r.stdout or '').splitlines() if x.strip()]
    return lines[-1][:10] if lines else ''


def do_plan():
    total = 0
    for g, f, title, ver, sup in ITEMS:
        src = 'assets/' + f
        dst = '%s/%s/%s' % (ARC, g, f)
        st = 'MISSING'
        size = 0
        if os.path.exists(src):
            size = os.path.getsize(src); st = 'src'
        elif os.path.exists(dst):
            size = os.path.getsize(dst); st = 'moved'
        total += size
        print('%-10s %-9s %9.2fMB  %s' % (st, g, size / 1e6, f))
    print('합계 %.1f MB · %d개' % (total / 1e6, len(ITEMS)))


def do_move():
    for g, f, title, ver, sup in ITEMS:
        src = 'assets/' + f
        dst = '%s/%s/%s' % (ARC, g, f)
        if os.path.exists(dst) and not os.path.exists(src):
            continue
        if not os.path.exists(src):
            print('SKIP 없음', src)
            continue
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        r = sh('git mv "%s" "%s"' % (src, dst))
        if r.returncode != 0:
            print('FAIL', src, r.stderr.strip()[:200])
        else:
            print('MOVED', src, '->', dst)


def ffprobe(path):
    r = sh('ffprobe -v error -select_streams v:0 -show_entries stream=width,height -show_entries format=duration -of json "%s"' % path)
    try:
        d = json.loads(r.stdout or '{}')
        st = (d.get('streams') or [{}])[0]
        dur = float((d.get('format') or {}).get('duration') or 0)
        return st.get('width'), st.get('height'), round(dur, 1)
    except Exception:
        return None, None, 0


def do_thumbs():
    out = os.path.join(BASE, ARC, 'thumbs')
    os.makedirs(out, exist_ok=True)
    for i, (g, f, title, ver, sup) in enumerate(ITEMS, 1):
        src = os.path.join(BASE, ARC, g, f)
        if not os.path.exists(src):
            print('SKIP', src); continue
        dst = os.path.join(out, '%02d.jpg' % i)
        if os.path.exists(dst):
            continue
        if f.lower().endswith(('.mp4', '.webm', '.mov')):
            # 영상: 1/4 지점 프레임 (첫 장면이 검은 화면인 경우가 많다)
            w, h, dur = ffprobe(src)
            at = max(0.3, (dur or 2) * 0.25)
            r = sh('ffmpeg -y -v error -ss %.2f -i "%s" -frames:v 1 -vf "scale=480:-2" -q:v 4 "%s"' % (at, src, dst))
        else:
            r = sh('ffmpeg -y -v error -i "%s" -frames:v 1 -vf "scale=480:-2" -q:v 4 "%s"' % (src, dst))
        if r.returncode != 0:
            print('THUMB FAIL', f, r.stderr.strip()[:160])
        else:
            print('THUMB', f)


def workspace_summary():
    out = {}
    # downloads — 옮긴 목록(MAP.json)
    mp = '/workspace/downloads/_이전본_관리자보관/MAP.json'
    if os.path.exists(mp):
        try:
            d = json.load(open(mp, encoding='utf-8'))
            out['downloads'] = {'count': d.get('count', 0), 'size': d.get('size', 0),
                                'folder': 'downloads/_이전본_관리자보관/', 'map': 'downloads/_이전본_관리자보관/MAP.json'}
        except Exception:
            pass
    # work — 쌓인 작업용 미디어(배포되지 않는 폴더) 개수·용량만 센다
    n = 0
    size = 0
    for dp, dn, fn in os.walk('/workspace/work'):
        if '.git' in dp:
            continue
        for f in fn:
            if f.lower().endswith(('.mp4', '.webm', '.mov', '.png', '.jpg', '.jpeg', '.webp')):
                try:
                    n += 1
                    size += os.path.getsize(os.path.join(dp, f))
                except Exception:
                    pass
    out['work'] = {'count': n, 'size': size, 'note': '배포되지 않는 작업 폴더(work/) — 서비스 화면과 무관해 파일은 그대로 둔다'}
    return out


def do_manifest(moved_downloads=None):
    items = []
    for i, (g, f, title, ver, sup) in enumerate(ITEMS, 1):
        src = os.path.join(BASE, ARC, g, f)
        if not os.path.exists(src):
            print('MISSING', g, f); continue
        size = os.path.getsize(src)
        if f.lower().endswith(('.mp4', '.webm', '.mov')):
            kind = 'video'
        elif f.lower().endswith('.pdf'):
            kind = 'pdf'
        else:
            kind = 'image'
        w = h = None
        dur = None
        if kind == 'video':
            w, h, dur = ffprobe(src)
        items.append({
            'id': '%02d' % i,
            'kind': kind,
            'group': GROUPS.get(g, g),
            'title': title,
            'ver': '' if (ver and __import__('re').match(r'^\d{2}-\d{2}$', ver)) else ver,
            'path': '%s/%s/%s' % (ARC, g, f),
            'file': f,
            'size': size,
            'sizeText': ('%.1f MB' % (size / 1e6)) if size >= 1e6 else ('%d KB' % (size / 1024)),
            'date': git_date('%s/%s/%s' % (ARC, g, f)) or '',
            'thumb': ('%s/thumbs/%02d.jpg' % (ARC, i)) if os.path.exists(os.path.join(BASE, ARC, 'thumbs', '%02d.jpg' % i)) else '',
            'w': w, 'h': h, 'dur': dur,
            'supersededBy': sup,
        })
    data = {
        'v': 1,
        'built': '2026-12-16',
        'base': ARC + '/',
        'note': '렉카연대 24시 앱 — 사장님(관리자 4984) 전용 이전 제작 영상·이미지 보관함. '
                '일반 고객 화면·대문 TV·광고 기본영상은 이 경로를 쓰지 않는다(오늘 최종본만 노출). '
                '보관함은 관리자 잠금(4984)을 푼 뒤 [이전 제작 보관함] 탭에서만 열린다.',
        'current': [
            {'path': 'assets/rekka-promo-allinone-v18-final.mp4', 'title': '올인원 홍보영상 v18 (오늘 최종본)'},
            {'path': 'assets/rekka-pamphlet-v770f-portrait.png', 'title': '판플렛 v770f 세로형 (오늘 최종본)'},
            {'path': 'assets/rekka-pamphlet-v770f-landscape.png', 'title': '판플렛 v770f 가로형 (오늘 최종본)'},
            {'path': 'assets/guide-videos/01.mp4~21.mp4', 'title': '20개 메뉴 안내영상 v4 + 2·3·4분할 안내 (오늘 최종본)'},
            {'path': 'assets/rekki-crane-v677.png 외', 'title': '레키 v677 부품 자산 (오늘 최종본)'},
        ],
        'count': len(items),
        'size': sum(x['size'] for x in items),
        'items': items,
    }
    ws = workspace_summary()
    if ws:
        data['workspace'] = ws
    if moved_downloads:
        data['downloads'] = moved_downloads
    p = os.path.join(BASE, ARC, 'manifest.json')
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf-8') as fh:
        json.dump(data, fh, ensure_ascii=False, indent=1)
    print('WROTE', p, len(items), 'items, %.1f MB' % (data['size'] / 1e6))


def do_check():
    """앱 코드(index.html·assets/*.js·css·sw.js)가 보관함으로 옮긴 파일을 아직 참조하는지."""
    names = [f for g, f, t, v, s in ITEMS]
    hits = []
    targets = []
    for dp, dn, fn in os.walk(BASE):
        if any(x in dp for x in ('.git', ARC, 'node_modules', 'tools/archive')):
            continue
        for f in fn:
            if f == 'manifest.json' and dp.endswith('assets/boot'):
                continue      # 빌드 기록물(실행에 쓰이지 않음) — boot-split/build.py 가 다시 만들 때 갱신된다
            if f.endswith(('.js', '.html', '.css', '.json', '.webmanifest', '.xml', '.txt')):
                targets.append(os.path.join(dp, f))
    for p in targets:
        try:
            tx = open(p, encoding='utf-8', errors='ignore').read()
        except Exception:
            continue
        for n in names:
            if n in tx:
                rel = os.path.relpath(p, BASE)
                # 관리자 보관함 목록(admin-v611)에서 보관 경로로 적은 것은 정상
                idx = tx.find(n)
                ctxs = []
                start = 0
                while True:
                    i2 = tx.find(n, start)
                    if i2 < 0:
                        break
                    ctx = tx[max(0, i2 - 60):i2 + len(n) + 5]
                    if ARC + '/' not in ctx:
                        ctxs.append(ctx.replace('\n', ' '))
                    start = i2 + len(n)
                if ctxs:
                    hits.append((rel, n, ctxs[:2]))
    if not hits:
        print('OK 보관함 파일을 참조하는 앱 코드 없음')
        return 0
    for rel, n, c in hits:
        print('REF', rel, '->', n)
        for x in c:
            print('     ', x[:150])
    return 1


if __name__ == '__main__':
    mode = sys.argv[1] if len(sys.argv) > 1 else 'plan'
    {'plan': do_plan, 'move': do_move, 'thumbs': do_thumbs, 'manifest': do_manifest, 'check': do_check}[mode]()

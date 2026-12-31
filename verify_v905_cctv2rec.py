# -*- coding: utf-8 -*-
"""verify_v905_cctv2rec.py — 도로 CCTV 2채널 동시 녹화 수리 검증 (로컬 전용 · 배포 0)

  6규격(412×915 · 360×700 · 393×852 · 430×932 · 1280×720 · 1920×1080):
    시작 → 2칸 REC 배지 동시 → 3번째 차단 토스트 → 1탭 교대(녹화 따라감·재로딩 0)
    → ⤢ 확대/닫기 중 녹화 계속 → 2개 정지 → Blob 2개(video/webm) → 자체 보관함 2건 저장(파일명 칸 구분)
  산출물: /workspace/shots/v905_cctv2rec/  (스크린샷 + report_v905_cctv2rec.json)
"""
import io, os, re, sys, json, time, base64, threading, functools, http.server, socketserver
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu')
HERE = '/workspace/tmp/wt-v905-cctv2rec'; os.chdir(HERE)
from playwright.sync_api import sync_playwright

OUT = '/workspace/shots/v905_cctv2rec'; os.makedirs(OUT, exist_ok=True)
RESULT = {}
FAILS = []
PNG1 = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=')
MOCKCAM = io.open('/workspace/work/wt-v804/_v860v_mockcam.webm', 'rb').read()
CAM = 'https://mockcam.test/_v860v_mockcam.webm'
PORT = 0
EMPTY_MSG = '이 구간은 영상이 없어요.'
REC_MSG = '최대 2칸까지 동시 녹화할 수 있어요.'
VIEWPORTS = [(412, 915, 'phone412'), (360, 700, 'phone360'), (393, 852, 'phone393'),
             (430, 932, 'phone430'), (1280, 720, 'pc1280'), (1920, 1080, 'tv1920')]


def check(name, cond, ex=''):
    ok = bool(cond)
    RESULT[name] = {'ok': ok, 'ex': ('' if ok else str(ex)[:500])}
    if not ok: FAILS.append(name)
    print(('  PASS ' if ok else '  FAIL ') + name + ('' if ok else ' :: ' + str(ex)[:400]), flush=True)
    return ok


def start_server():
    global PORT
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    h = functools.partial(Q, directory=HERE)
    srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), h)
    srv.daemon_threads = True
    PORT = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()


def hw_items(n=6):
    names = [('[서해안선] 목감휴게소_목포', 0.6), ('[수원광명선] 양달2교', 0.6), ('[서해안선] 조남분기점', 1.2),
             ('[영동선] 수원IC', 2.8), ('[제2경인선] 안산JC', 3.6), ('[수원광명고속도로] 매송IC', 4.4)]
    out = []
    for i, (nm, km) in enumerate(names[:n]):
        out.append({'id': 'h%d' % i, 'name': nm, 'shortName': nm, 'road': '고속도로', 'kind': 'mp4', 'distKm': km,
                    'lat': 37.40 + i * 0.01, 'lng': 126.86 + i * 0.01, 'stream': CAM, 'url': CAM, 'live': True})
    return out


def mk_ctx(br, w, h):
    ITEMS = hw_items()
    opts = dict(viewport={'width': w, 'height': h}, device_scale_factor=1, has_touch=(w < 700), is_mobile=(w < 700),
                geolocation={'latitude': 37.3868, 'longitude': 126.8637}, permissions=['geolocation'],
                timezone_id='Asia/Seoul', locale='ko-KR')
    ctx = br.new_context(**opts)
    def generic(r):
        u = r.request.url
        if '/api/cctv?' in u:
            return r.fulfill(status=200, content_type='application/json; charset=utf-8',
                             body=json.dumps({'ok': True, 'items': ITEMS, 'total': len(ITEMS)}, ensure_ascii=False))
        return r.fulfill(status=200, content_type='application/json; charset=utf-8',
                         body=json.dumps({'ok': True, 'fallback': False, 'reply': '모의 답변', 'intent': 'chat', 'command': '', 'params': {}}, ensure_ascii=False))
    ctx.route('https://rekka-ai-proxy.mokis6440.workers.dev/**', generic)
    ctx.route('https://rekka-fleet.mokis6440.workers.dev/**', lambda r: r.fulfill(status=200, content_type='application/json; charset=utf-8', body=json.dumps({'ok': True, 'city': '경기', 'gu': '시흥시', 'name': '목감동'}, ensure_ascii=False)))
    ctx.route('**/api/intent*', lambda r: r.fulfill(status=200, content_type='application/json; charset=utf-8', body=json.dumps({'ok': True, 'corrected': '', 'intent': 'chat', 'tool': 'chat', 'command': '', 'params': {}, 'confidence': 0.8, 'needs_confirm': False, 'candidates': []}, ensure_ascii=False)))
    ctx.route('**/api/chat-log*', lambda r: r.fulfill(status=200, content_type='application/json; charset=utf-8', body='{"ok":true,"stored":1,"seq":1}'))
    ctx.route('**/api/mem*', lambda r: r.fulfill(status=200, content_type='application/json; charset=utf-8', body='{"ok":true}'))
    ctx.route('**/api/tts*', lambda r: r.fulfill(status=200, content_type='audio/mpeg', body=b''))
    ctx.route('**/api/cctv?*', lambda r: r.fulfill(status=200, content_type='application/json; charset=utf-8', body=json.dumps({'ok': True, 'items': ITEMS, 'total': len(ITEMS)}, ensure_ascii=False)))
    ctx.route('**/api/cctv/stream*', lambda r: r.abort())
    ctx.route('**/_v860v_mockcam.webm*', lambda r: r.fulfill(status=200, content_type='video/webm', headers={'Access-Control-Allow-Origin': '*'}, body=MOCKCAM))
    ctx.route('https://nominatim.openstreetmap.org/**', lambda r: r.fulfill(status=200, content_type='application/json; charset=utf-8', body='[]'))
    ctx.route('https://router.project-osrm.org/**', lambda r: r.fulfill(status=200, content_type='application/json; charset=utf-8', body='{"code":"NoRoute","routes":[]}'))
    ctx.route('**/tile.openstreetmap.org/**', lambda r: r.fulfill(status=200, content_type='image/png', body=PNG1))
    ctx.route('**/basemaps.cartocdn.com/**', lambda r: r.fulfill(status=200, content_type='image/png', body=PNG1))
    ctx.route('**/map.kakao.com/**', lambda r: r.fulfill(status=200, content_type='text/html', body=''))
    ctx.add_init_script("window.__vEv={loadstart:0,emptied:0};function __c(ev){var t=ev.target;if(t&&t.tagName==='VIDEO'&&t.closest&&t.closest('#rk869Snap'))window.__vEv[ev.type]++;}document.addEventListener('loadstart',function(e){__c(e);},true);document.addEventListener('emptied',function(e){__c(e);},true);")
    pg = ctx.new_page()
    errs = []; cerrs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: cerrs.append(m.text) if m.type == 'error' else None)
    return ctx, pg, errs, cerrs


def st(pg): return pg.evaluate("()=>window.__rk869.state()")
def recsel(slot): return '#rk869Snap .rk869-sec[data-rk869-sec="hw"] .rk869-tile[data-rk869-slot="%d"] [data-rk869-recbtn]' % slot
def tilesel(slot): return '#rk869Snap .rk869-sec[data-rk869-sec="hw"] .rk869-tile[data-rk869-slot="%d"]' % slot


def flow(br, w, h, tag, attempt):
    P = '[%s] ' % tag
    ctx, pg, errs, cerrs = mk_ctx(br, w, h)
    try:
        pg.goto('http://127.0.0.1:%d/talk.html?v=904&dev=4984' % PORT, wait_until='domcontentloaded')
        pg.wait_for_function('()=>!!window.__talk && !!window.__rk869 && !!window.__rk101', timeout=40000)
        pg.wait_for_timeout(1200)
        # 도로 CCTV 진입 (앱 경로: openView)
        pg.evaluate("()=>{ window.__talk.openView('cctv', {raw:''}); }")
        pg.wait_for_function("()=>window.__rk869.state().on", timeout=8000)
        pg.wait_for_function("()=>{ const s=window.__rk869.state(); return !s.loading && s.tiles.hw.length===5 && s.tiles.hw.filter(t=>t.ready).length>=4; }", timeout=20000)
        pg.wait_for_timeout(500)
        s0 = st(pg)
        root_rect = pg.evaluate("()=>{const r=document.getElementById('rk869Root').getBoundingClientRect(); return {w:Math.round(r.width),h:Math.round(r.height),top:Math.round(r.top)};}")
        check(P + 'A1 도로 CCTV 5분할 켜짐 · 화면 꽉(%dx%d) · 5칸 중 4칸+ 준비' % (w, h),
              s0['on'] and root_rect['w'] == w and root_rect['h'] == h and root_rect['top'] == 0
              and s0['tiles']['hw'][0]['name'].startswith('[서해안선]') ,
              (s0['on'], root_rect, [t['ready'] for t in s0['tiles']['hw']]))

        # ── 1) 1채널(메인) 녹화 시작
        pg.click(recsel(0))
        pg.wait_for_function("()=>window.__rk869.state().recCount===1", timeout=5000)
        pg.wait_for_timeout(300)
        s1 = st(pg)
        r1 = s1['recs'][0] if s1['recs'] else {}
        check(P + 'B1 메인(1채널) ● → MediaRecorder 실제 recording · REC 배지 · 첫 chunk 도착',
              s1['recCount'] == 1 and r1.get('mrLive') is True and r1.get('mrState') == 'recording'
              and r1.get('ch') == 1 and s1['tiles']['hw'][0]['recBadgeHidden'] is False
              and re.match(r'^REC 00:0\d$', s1['tiles']['hw'][0]['recText'] or '') is not None,
              (r1, s1['tiles']['hw'][0]['recText']))

        # ── 2) 2채널(작은 칸 1) 녹화 동시 시작
        pg.click(recsel(1))
        pg.wait_for_function("()=>window.__rk869.state().recCount===2", timeout=5000)
        pg.wait_for_function("()=>window.__rk869.state().recs.filter(r=>r.mrLive && r.chunks>0).length===2", timeout=6000)
        pg.wait_for_timeout(700)
        s2 = st(pg)
        t2 = s2['tiles']['hw']
        rs2 = sorted(s2['recs'], key=lambda r: r['ch'])
        chk2 = (s2['recCount'] == 2 and len(rs2) == 2 and rs2[0]['mrLive'] and rs2[1]['mrLive']
                and rs2[0]['mrState'] == 'recording' and rs2[1]['mrState'] == 'recording'
                and rs2[0]['chunks'] > 0 and rs2[1]['chunks'] > 0
                and t2[0]['recBadgeHidden'] is False and t2[1]['recBadgeHidden'] is False
                and t2[0]['rec'] is True and t2[1]['rec'] is True
                and t2[0]['paused'] is False and t2[1]['paused'] is False)
        check(P + 'B2 두 번째 칸 ● → 2채널 동시 녹화 (MediaRecorder 2개 모두 recording · chunk 2/2 · REC 배지 2개 · 두 영상 재생)',
              chk2, ([rs2[0].get('mrState'), rs2[1].get('mrState'), rs2[0].get('chunks'), rs2[1].get('chunks')],
                      [t2[0]['recText'], t2[1]['recText']], [t2[0]['paused'], t2[1]['paused']]))
        pg.screenshot(path=OUT + '/01_two_rec_%s.png' % tag)
        check(P + '01 스크린샷 저장', os.path.exists(OUT + '/01_two_rec_%s.png' % tag))

        # ── 3) 3번째 칸 차단 토스트
        pg.click(recsel(2))
        pg.wait_for_function("()=>window.__rk869.state().recBlocked>=1", timeout=4000)
        pg.wait_for_timeout(250)
        s3 = st(pg)
        check(P + 'C1 3번째 칸 ● → 시작 막힘(recCount 2 유지) · «' + REC_MSG + '» 토스트 · 3번 칸 배지 없음',
              s3['recCount'] == 2 and s3['recBlocked'] == 1 and s3['tiles']['hw'][2]['rec'] is False
              and s3['tiles']['hw'][2]['recBadgeHidden'] is True
              and s3['toast']['on'] is True and s3['toast']['text'] == REC_MSG,
              (s3['recCount'], s3['toast'], s3['tiles']['hw'][2]['rec']))
        pg.screenshot(path=OUT + '/02_block_toast_%s.png' % tag)

        # ── 4) 녹화 중 1탭 교대(작은 2번 슬롯 → 메인) — 영상 요소는 그대로, 재생·녹화 끊김 0
        before = st(pg)
        before_names = {r['ch']: r['name'] for r in before['recs']}
        ev_before = pg.evaluate("()=>Object.assign({}, window.__vEv)")
        pg.click(tilesel(2))
        pg.wait_for_function("()=>window.__rk869.state().rotates>=1", timeout=4000)
        pg.wait_for_timeout(1200)
        s4 = st(pg)
        tilt4 = {t['slot']: t for t in s4['tiles']['hw']}
        ev_after = pg.evaluate("()=>Object.assign({}, window.__vEv)")
        dom4 = pg.evaluate("()=>[...document.querySelectorAll('#rk869Snap .rk869-sec[data-rk869-sec=\"hw\"] video')].map(v=>({paused:v.paused, rs:v.readyState, vw:v.videoWidth}))")
        rec_names4 = sorted([r['name'] for r in s4['recs']])
        moved = sorted(before_names.values()) == rec_names4
        alive = s4['recCount'] == 2 and all(r['mrLive'] and r['mrState'] == 'recording' for r in s4['recs'])
        no_reload = (ev_after['loadstart'] == ev_before['loadstart'] and ev_after['emptied'] == ev_before['emptied'])
        all_playing = all(d['paused'] is False and d['rs'] >= 2 and d['vw'] > 0 for d in dom4) and len(dom4) == 5
        ch_by_name = {r['name']: r['ch'] for r in before['recs']}
        ch_same = all(ch_by_name.get(r['name']) == r['ch'] for r in s4['recs'])
        check(P + 'D1 녹화 중 작은 칸 1탭 교대 → 녹화 2개 그대로(카메라·채널 번호 따라감 · recording) · 5칸 영상 재로딩 0(loadstart 변화 0 · 모두 재생)',
              alive and moved and s4['orders']['hw'] == [2, 1, 0, 3, 4] and no_reload and all_playing and ch_same and s4['rotates'] == 1,
              (alive, moved, s4['orders']['hw'], ev_before, ev_after, all_playing, ch_same, [(r['ch'], r['name'], r['slot']) for r in s4['recs']]))
        # 교대 후 REC 배지가 «녹화 중인 칸»(이동한 슬롯)에 붙어 있는지
        rec_slots = sorted(r['slot'] for r in s4['recs'])
        badge_ok = all((tilt4[sl]['rec'] is True and tilt4[sl]['recBadgeHidden'] is False) for sl in rec_slots) \
                   and all(tilt4[sl]['rec'] is False and tilt4[sl]['recBadgeHidden'] is True for sl in range(5) if sl not in rec_slots)
        check(P + 'D2 교대 후 REC 배지가 녹화 중인 칸(슬롯 ' + str(rec_slots) + ')에 그대로 · 나머지 칸 배지 없음', badge_ok,
              [(t['slot'], t['rec'], t['recBadgeHidden'], t['name']) for t in s4['tiles']['hw']])
        # 교대 후 화면 배치: 메인(슬롯0) = 교대한 카메라(옛 슬롯2 이름) · 슬롯2 = 옛 메인 이름
        check(P + 'D3 교대 후 배치 — 메인(0) = 옛 2번 카메라 · 2번 = 옛 메인 카메라 (좌표로 확인)',
              tilt4[0]['name'] == before['tiles']['hw'][2]['name'] and tilt4[2]['name'] == before['tiles']['hw'][0]['name'],
              (tilt4[0]['name'], tilt4[2]['name']))
        geo4 = pg.evaluate("""()=>{ const R=s=>{const e=document.querySelector('#rk869Snap .rk869-sec[data-rk869-sec="hw"] .rk869-tile[data-rk869-slot="'+s+'"]'); const r=e.getBoundingClientRect(); return {l:Math.round(r.left),t:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height)};}; return {0:R(0),1:R(1),2:R(2),3:R(3),4:R(4)}; }""")
        g4 = geo4
        check(P + 'D4 교대 후 5분할 배치 유지 — 메인(0) 가로 꽉(≈2배 폭) · 작은 4칸 2열 2행 · 겹침 0',
              g4['0']['w'] >= g4['1']['w'] * 1.8 and abs(g4['1']['t'] - g4['2']['t']) <= 1 and abs(g4['3']['t'] - g4['4']['t']) <= 1
              and g4['3']['t'] > g4['1']['t'] + 30 and abs(g4['1']['l'] - g4['3']['l']) <= 1 and g4['2']['l'] > g4['1']['l'] + 30,
              g4)
        pg.screenshot(path=OUT + '/03_after_rotate_%s.png' % tag)

        # ── 5) ⤢ 확대 → 닫기 중 녹화 계속 (녹화 중인 칸 영상은 확대 중에도 재생)
        pg.click(tilesel(0) + ' [data-rk869-expand]')
        pg.wait_for_function("()=>window.__rk869.state().fs.open===true", timeout=4000)
        pg.wait_for_timeout(900)
        s5a = st(pg)
        f5 = pg.evaluate("()=>({v: (function(){var v=document.getElementById('rk869FsVid'); return v? !v.paused : null;})()})")
        rec_slots5 = sorted(r['slot'] for r in s5a['recs'])
        recPlay5 = all(s5a['tiles']['hw'][sl]['paused'] is False for sl in rec_slots5)
        frames5a = {r['key']: r['frames'] for r in s5a['recs']}
        pg.wait_for_timeout(900)
        s5b = st(pg)
        frames5b = {r['key']: r['frames'] for r in s5b['recs']}
        grew5 = all(frames5b[k] > frames5a[k] for k in frames5a) and len(frames5a) == 2
        check(P + 'E1 ⤢ 확대 중에도 2채널 녹화 계속 — MediaRecorder 2개 recording · 녹화 칸 영상 재생 유지 · 그리는 프레임 증가',
              s5b['fs']['open'] is True and s5b['recCount'] == 2 and all(r['mrLive'] for r in s5b['recs'])
              and recPlay5 and grew5,
              (recPlay5, frames5a, frames5b, [(t['slot'], t['paused']) for t in s5b['tiles']['hw']]))
        pg.screenshot(path=OUT + '/04_fullscreen_%s.png' % tag)
        pg.click('#rk869FsClose')
        pg.wait_for_function("()=>window.__rk869.state().fs.open===false", timeout=4000)
        pg.wait_for_timeout(400)
        s5c = st(pg)
        check(P + 'E2 확대 닫아도 녹화 2개 유지(recCount 2 · recording)', s5c['recCount'] == 2 and all(r['mrLive'] for r in s5c['recs']) and s5c['fs']['open'] is False)

        # ── 6) 개별 정지 → Blob 2개(video/webm) → 자체 보관함 2건 저장(파일명 칸 구분)
        for r in s5c['recs']:
            pg.evaluate("(r)=>window.__rk869.toggleRec(r.sec, r.slot)", r)
        pg.wait_for_function("()=>{const s=window.__rk869.state(); return s.recCount===0 && s.recSavedOk>=2;}", timeout=10000)
        pg.wait_for_timeout(1200)
        s6 = st(pg)
        saved = sorted((s6['recSaved'][-2:] if len(s6['recSaved']) >= 2 else s6['recSaved']), key=lambda x: x['ch'])
        chs = [x['ch'] for x in saved]
        files = [x['file'] for x in saved]
        magic = pg.evaluate("()=>Promise.all([0,1].map(i=>window.__rk869.blobBytes(i,8)))")
        vault = pg.evaluate("()=>{ const v=window.__rk101.state(); return {n:v.vault.totalCount, used:v.vault.used}; }")
        vids = pg.evaluate("""(ids)=>ids.map(id=>{ const it=window.__rk101.getItem(id); return it ? {name:it.name, bytes:it.bytes, mime:it.mime, dur:it.dur, note:it.note, hasBlob: !!it.blob, kind: it.kind} : null; })""", [x.get('archId','') for x in saved])
        check(P + 'F1 두 칸 개별 정지 → 녹화 2건 저장 완료 (recCount 0 · recSavedOk 2 · 자체 보관함 +2건)',
              s6['recCount'] == 0 and s6['recSavedOk'] == 2 and len(saved) == 2 and vault['n'] == 2 and vault['used'] > 0,
              (s6['recCount'], s6['recSavedOk'], vault, [(x['ch'], x['store'], x['saved'], x['size'], x['archId']) for x in saved]))
        check(P + 'F2 저장 파일명이 칸 구분 — 1채널·2채널 서로 다른 이름 · «N채널»·.webm 포함 · mime video/webm · 크기 > 0',
              chs == [1, 2] and len(set(files)) == 2
              and all(re.search(r'_%d채널_' % c, f) and f.endswith('.webm') for c, f in zip(chs, files))
              and all(('video/webm' in (x['mime'] or '')) and x['size'] > 0 for x in saved),
              (chs, files, [(x['mime'], x['size']) for x in saved]))
        check(P + 'F3 Blob 이 실제 video/webm (EBML 매직 1a45dfa3 2/2)',
              len(magic) == 2 and all(m.startswith('1a45dfa3') for m in magic), magic)
        check(P + 'F4 자체 보관함 항목 2건 — 종류 video · 이름 «도로CCTV N채널 …» · 파일명 note · blob 보관',
              len(vids) == 2 and all(v and v['kind'] == 'video' and v['hasBlob'] and v['bytes'] > 0 and v['mime'].startswith('video/webm')
                                     and '도로CCTV ' in v['name'] and '채널' in v['name'] and '도로CCTV_' in (v['note'] or '') and (v['note'] or '').endswith('.webm')
                                     for v in vids)
              and len(set(v['name'] for v in vids if v)) == 2,
              vids)
        toast_txt = s6['toast']['text'] if s6['toast'] else ''
        check(P + 'F5 «녹화 저장됨» 토스트에 1채널·2채널 저장 함께 표시', ('녹화 저장됨' in toast_txt) and ('1채널' in toast_txt) and ('2채널' in toast_txt),
              toast_txt)
        check(P + 'F6 정지 후 배지 숨김 · 버튼 원복 · recCount 0',
              all(t['rec'] is False and t['recBadgeHidden'] is True for t in s6['tiles']['hw']) and s6['recCount'] == 0)
        pg.screenshot(path=OUT + '/05_saved_%s.png' % tag)
        check(P + 'G1 pageerror 0 · console.error 0', len(errs) == 0 and len(cerrs) == 0, (errs[:3], cerrs[:3]))
    finally:
        try: ctx.close()
        except Exception: pass


def main():
    t0 = time.time()
    print('\n■ 0. 정적 점검', flush=True)
    js = io.open(HERE + '/assets/rk-v869-cctv-snap.js', encoding='utf-8').read()
    check('S1 소스 — MAX_REC=2 · makeRecorder 폴백 · addVideoBlob(자체 보관함) 저장 · 칸별 파일명 «N채널» · 동적 그리기(교대 따라감)',
          'MAX_REC = 2' in js and 'function makeRecorder' in js and 'addVideoBlob' in js
          and "'도로CCTV_' + ch + '채널_'" in js and "tkr.setAttribute('data-rk869-slot', '0')" in js and 'moveRecOnRotate' in js
          and 'Object.keys(S.rec).length >= MAX_REC' in js)
    check('S2 소스 — 두 채널 같은 옵션(420kbps) · 두 번째 채널 전용 저비트레이트 분기 제거',
          '420000' in js and 'second ? 220000' not in js)
    start_server()

    def with_retry(br, fn, n=5):
        last = None
        for ai in range(n):
            try:
                return fn(br, ai + 1)
            except Exception as e:
                msg = str(e)
                if ('crash' not in msg.lower() and 'TargetClosed' not in msg and 'closed' not in msg.lower()):
                    raise
                print('  !! 페이지 크래시(로컬 부하) — 새 컨텍스트로 재시도 %d/%d :: %s' % (ai + 1, n, msg[:100]), flush=True)
                last = e
                time.sleep(2)
        raise last

    with sync_playwright() as p:
        br = p.chromium.launch(args=['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream',
                                     '--autoplay-policy=no-user-gesture-required', '--disable-dev-shm-usage'])
        try:
            only = [a for a in sys.argv[1:] if a]
            for (w, h, tag) in [v for v in VIEWPORTS if (not only or v[2] in only)]:
                print('\n■ 규격 %s — %dx%d' % (tag, w, h), flush=True)
                with_retry(br, lambda b, a, w=w, h=h, tag=tag: flow(b, w, h, tag, a))
        finally:
            try: br.close()
            except Exception: pass

    passed = sum(1 for v in RESULT.values() if v['ok'])
    total = len(RESULT)
    rep = {'at': time.strftime('%Y-%m-%d %H:%M:%S'), 'pass': passed, 'total': total, 'fail': FAILS[:], 'result': RESULT}
    suffix = ('_' + '-'.join(sys.argv[1:])) if sys.argv[1:] else ''
    io.open(OUT + '/report_v905_cctv2rec%s.json' % suffix, 'w', encoding='utf-8').write(json.dumps(rep, ensure_ascii=False, indent=1))
    print('\n════════ 결과: PASS %d / %d · FAIL %d · %.0fs' % (passed, total, len(FAILS), time.time() - t0), flush=True)
    if FAILS:
        print('FAIL:', FAILS, flush=True)
        sys.exit(1)


if __name__ == '__main__':
    main()

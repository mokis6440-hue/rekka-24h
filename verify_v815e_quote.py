# -*- coding: utf-8 -*-
"""v815e 검증 — 24시 고객 앱(talk.html) 견적 엔진 3줄 원칙 · 시간계산 의무 · 크레인 분리
  20개 자동 채점 테스트(#564·#565·#566 + 순서 뒤바뀜·붙여쓰기·구어체 + 봉담→비봉·매송→비봉·양산→상주·천안IC→봉동·양평IC
  + 주간/야간/심야/일요일(주말) 의무 + 문장 우선(야간/주간) + 기상·고속도로 합산 + 특장 마스터 전수 + 크레인 분리·동의어 트리거)
  · 로컬 Playwright 412×900 · 지도/OSRM·Nominatim 모의 응답(실좌표·실거리 2026-12-21 확인)
  · 대표 캡처 3장 → /workspace/shots/v815e_preview/ (#564·#565·#566)
  사용: python3 verify_v815e_quote.py          (로컬)
        LIVE=1 python3 verify_v815e_quote.py   (실서버 재생 + LIVE CDN sha256 talk.html·talk-mode.js·sw.js + live 캡처)
"""
import os, sys, re, json, time, math, threading, functools, urllib.parse, hashlib, urllib.request, shutil
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import verify_v807i as base
import _pw

ROOT = os.path.dirname(os.path.abspath(__file__))
SHOTS = '/workspace/shots/v815e'
PREV = '/workspace/shots/v815e_preview'
os.makedirs(SHOTS, exist_ok=True)
os.makedirs(PREV, exist_ok=True)
PORT = 8899
LIVE = os.environ.get('LIVE') == '1'
URL = 'http://127.0.0.1:%d/talk.html?v=815e&dev=4984' % PORT
LIVE_URL = 'https://rekka24h.kr/rekka-24h/talk.html?v=815e&dev=4984'

fails = []
rows = []


def check(name, cond, extra=''):
    print(('  OK  ' if cond else '  FAIL') + ' ' + name + ((' — ' + str(extra)[:600]) if extra not in ('', None) else ''), flush=True)
    if not cond:
        fails.append(name)


def hav_km(a, b):
    R = 6371.0; p = math.pi / 180
    dLa = (b[1] - a[1]) * p; dLn = (b[0] - a[0]) * p
    s = math.sin(dLa / 2) ** 2 + math.cos(a[1] * p) * math.cos(b[1] * p) * math.sin(dLn / 2) ** 2
    return 2 * R * math.atan2(math.sqrt(s), math.sqrt(1 - s))


# 실좌표·실거리(OSRM 2026-12-21 조회): (경도, 위도)
OSRM_FIX = [
    ((126.9273004, 37.3227536), (127.0982387, 37.5114987), 30.2, 29),   # 남군포IC → 롯데월드
    ((126.8189000, 37.6577000), (126.9470192, 37.2131224), 62.0, 61),   # 고양IC → 장안대학교(봉담)
    ((127.4770360, 37.0905650), (127.2026173, 37.2919736), 49.6, 45),   # 일죽면 행정복지센터 → 에버랜드
    ((126.9428800, 37.1948200), (126.8889023, 37.2445116), 10.8, 14),   # 봉담 → 비봉
    ((126.8974570, 37.2777355), (126.8889023, 37.2445116), 8.0, 8),     # 매송 → 비봉
    ((129.0370582, 35.3349979), (128.1590614, 36.4104478), 189.7, 144), # 양산시 → 상주시
    ((127.1679690, 36.8250126), (127.1659737, 35.9419155), 110.0, 83),  # 천안IC → 봉동읍 행정복지센터
    ((127.4439099, 37.5235127), (128.5919680, 38.2073220), 150.0, 100), # 양평IC → 속초시
]
NOMI_DB = {
    '봉동읍 행정복지센터': [(35.9419155, 127.1659737, '봉동읍 행정복지센터, 봉동읍, 완주군, 전북특별자치도', 'amenity', 'government')],
    '일죽면 행정복지센터': [(37.090565, 127.477036, '일죽면 행정복지센터, 일죽면, 안성시, 경기도', 'amenity', 'government')],
    '에버랜드': [(37.2919736, 127.2026173, '에버랜드, 에버랜드로, 포곡읍, 처인구, 용인시, 경기도', None, 'theme_park')],
    '장안대학교': [(37.2131224, 126.9470192, '장안대학교, 봉담읍, 화성시, 경기도', None, 'university')],
    '롯데월드': [(37.5114987, 127.0982387, '롯데월드, 올림픽로, 잠실3동, 송파구, 서울특별시', None, 'theme_park')],
}


def main():
    httpd = None
    if not LIVE:
        httpd = base.TS(('127.0.0.1', PORT), functools.partial(base.H, directory=ROOT))
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base_url = LIVE_URL if LIVE else URL
    print('URL', base_url, 'LIVE' if LIVE else 'LOCAL', flush=True)
    st = {'osrm': [], 'nomi': [], 'intent': [], 'chat': []}
    CORS_H = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'}
    base_route = base.make_routes(st)

    def h(route):
        u = route.request.url
        if route.request.method == 'OPTIONS':
            route.fulfill(status=204, headers=CORS_H, body=''); return
        if 'router.project-osrm.org' in u:
            st['osrm'].append(u)
            part = u.split('/driving/')[1].split('?')[0]
            coords = [(float(x.split(',')[0]), float(x.split(',')[1])) for x in part.split(';')]
            o, d = coords[0], coords[-1]
            dist_km = None; mins = None
            for (a, b, km, mn) in OSRM_FIX:
                if hav_km(o, a) < 1.2 and hav_km(d, b) < 1.2:
                    dist_km, mins = km, mn; break
            if dist_km is None:
                dist_km = round(sum(hav_km(coords[i], coords[i + 1]) for i in range(len(coords) - 1)) * 1.22, 1); mins = max(1, int(dist_km / 1.4))
            j = {'code': 'Ok', 'routes': [{'distance': dist_km * 1000, 'duration': mins * 60, 'geometry': {'coordinates': [list(c) for c in coords], 'type': 'LineString'}, 'legs': []}],
                 'waypoints': [{'location': list(c)} for c in coords]}
            route.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps(j)); return
        if 'nominatim.openstreetmap.org' in u:
            st['nomi'].append(u)
            qs = urllib.parse.parse_qs(urllib.parse.urlparse(u).query)
            q = (qs.get('q') or [''])[0]
            arr = []
            for (la, ln, dn, cl, ty) in NOMI_DB.get(q, []):
                arr.append({'lat': str(la), 'lon': str(ln), 'display_name': dn, 'class': cl or 'place', 'type': ty or 'place', 'name': dn.split(',')[0]})
            route.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps(arr, ensure_ascii=False)); return
        if 'rekka-ai-proxy.mokis6440.workers.dev' in u and urllib.parse.urlparse(u).path in ('', '/', '/api/chat'):
            st['chat'].append(urllib.parse.urlparse(u).path)
            route.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps({'ok': True, 'reply': '네, 알겠습니다.', 'intent': 'chat', 'followups': [], 'items': []}, ensure_ascii=False)); return
        if '/api/intent' in u:
            st['intent'].append(u)
            route.fulfill(status=200, headers=CORS_H, content_type='application/json', body=json.dumps({'ok': True, 'intent': 'chat', 'command': ''}, ensure_ascii=False)); return
        base_route(route)

    with sync_playwright() as p:
        br = _pw.launch(p, args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
        ctx = br.new_context(viewport={'width': 412, 'height': 900}, device_scale_factor=2, is_mobile=True, has_touch=True,
                             permissions=['geolocation'], geolocation={'latitude': 37.3345, 'longitude': 126.8636}, timezone_id='Asia/Seoul',
                             user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36')
        pats = ['https://rekka-ai-proxy.mokis6440.workers.dev/**', 'https://rekka-fleet.mokis6440.workers.dev/**', 'https://www.youtube.com/**',
                'https://www.youtube-nocookie.com/**', 'https://i.ytimg.com/**', 'https://ytimg.com/**', 'https://api.open-meteo.com/**',
                'https://air-quality-api.open-meteo.com/**', 'https://tile.openstreetmap.org/**', 'https://router.project-osrm.org/**',
                'https://nominatim.openstreetmap.org/**', 'https://cctv.mock.local/**']
        for pat in pats:
            ctx.route(pat, h)
        ctx.add_init_script(base.INIT_JS)
        pg = ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        pg.goto(base_url + '&t=%d' % int(time.time()), wait_until='domcontentloaded', timeout=60000)
        pg.wait_for_timeout(2600)
        pg.evaluate("() => { try { localStorage.setItem('rk_prelaunch_ok', '4984'); } catch (e) {} }")

        def clear(pgx):
            pgx.evaluate("() => { window.__talkQuoteLast = null; try { document.querySelectorAll('#bubbles .tr-msg').forEach(function(e){ e.remove(); }); } catch (e) {} }")

        def set_now(pgx, y, m, d, hh, mm):
            pgx.evaluate("(f) => { window.__talkFakeNow = f; }", {'y': y, 'm': m, 'd': d, 'h': hh, 'min': mm})

        def ask(pgx, text, wait_ms=12000):
            clear(pgx)
            pgx.evaluate("(t) => window.__talk.handleUserText(t)", text)
            try:
                pgx.wait_for_function("() => !!window.__talkQuoteLast", timeout=wait_ms)
            except Exception:
                pass
            pgx.wait_for_timeout(350)
            return pgx.evaluate("""() => {
              var out = { last: null, bubble: '', route: null, view: window.__talk.state.view, busy: window.__talk.state.busy };
              try { var ms = document.querySelectorAll('#bubbles .tr-msg'); var last = ms[ms.length - 1]; out.bubble = last ? last.innerText : ''; } catch (e) {}
              var L = window.__talkQuoteLast;
              if (L) {
                out.last = { reply: L.reply, via: L.via || '', followup: !!L.followup,
                  q: { ton: L.q && L.q.ton, load: L.q && L.q.load, km: L.q && L.q.km, from: L.q && L.q.from, dest: L.q && L.q.dest,
                       specialPct: L.q && L.q.specialPct, specialLabels: (L.q && L.q.specialLabels) || [], craneEquip: !!(L.q && L.q.craneEquip), craneVehicle: !!(L.q && L.q.craneVehicle), craneOnly: !!(L.q && L.q.craneOnly) },
                  slots: L.slots ? { vt: L.slots.vehicleTon, ct: L.slots.cargoTon, sp: (L.slots.specialTypes || []).map(function(x){return x.label;}), spWords: (L.slots.specialTypes || []).map(function(x){return x.word;}), o: L.slots.origin, d: L.slots.dest, km: L.slots.km, cond: L.slots.conditions, time: L.slots.timeMode } : null,
                  time: L.time ? { src: L.time.source, day: L.time.dayPart, hol: L.time.holiday, holName: L.time.holidayName, nightPct: L.time.nightPct, holPct: L.time.holidayPct, pct: L.time.pct } : null,
                  calc: L.calc ? { seg: L.calc.seg, km: L.calc.km, base: L.calc.base, body: L.calc.bodyAmt, pctSum: L.calc.pctSum, total: L.calc.total, items: L.calc.items } : null };
              }
              try { var R = window.__talk.state.route; if (R) out.route = { ok: !!R.ok, km: R.km, min: R.min, o: R.o && R.o.name, d: R.d && R.d.name }; } catch (e2) {}
              return out;
            }""")

        def row(no, ident, name, inp, expect, ok, detail):
            rows.append({'no': no, 'id': ident, 'name': name, 'input': inp, 'expect': expect, 'result': 'PASS' if ok else 'FAIL', 'detail': detail})
            print(('  OK  ' if ok else '  FAIL') + ' [%s] %s — %s' % (no, name, detail), flush=True)
            if not ok:
                fails.append('[%s] %s' % (no, name))

        def shot(pgx, path):
            try:
                pgx.evaluate("() => { var ms = document.querySelectorAll('#bubbles .tr-msg'); var last = ms[ms.length - 1]; if (last && last.scrollIntoView) last.scrollIntoView({ block: 'start' }); }")
            except Exception:
                pass
            pgx.wait_for_timeout(300)
            pgx.screenshot(path=path)
            check('캡처 저장: ' + os.path.basename(path), os.path.exists(path) and os.path.getsize(path) > 15000, os.path.getsize(path) if os.path.exists(path) else 0)

        MON = dict(y=2026, m=12, d=21, hh=8, mm=28)   # 2026-12-21 월요일 08:28 KST (주간)
        DAY = dict(y=2026, m=12, d=21, hh=14, mm=0)
        NIGHT = dict(y=2026, m=12, d=21, hh=21, mm=30)
        LATE = dict(y=2026, m=12, d=21, hh=2, mm=30)
        SUN = dict(y=2026, m=12, d=20, hh=14, mm=0)

        # ══════════════ 01 #564 실폰 원문 ══════════════
        set_now(pg, **MON)
        q1 = '9.5t 짐6톤 상승윙바디 남군포ic에서 롯데월드까지 견인비용'
        r1 = ask(pg, q1)
        L1 = r1['last'] or {}
        T1 = L1.get('calc') or {}
        ok1 = bool(L1) and ('차량 9.5톤은 4구간(8~12톤)' in L1['reply']) and ('적재물(짐) 6톤은 차량 톤수와 별도' in L1['reply']) \
            and ('특장차 30% 할증' in L1['reply']) and ('상승윙바디' in L1['reply']) and ('남군포IC → 롯데월드' in L1['reply']) \
            and ('약 30.2km' in L1['reply']) and ('282,800원' in L1['reply']) and ('80,600원' in L1['reply']) and ('363,400원' in L1['reply']) \
            and ('472,420원' in L1['reply']) and ('주간 시간 할증 없음' in L1['reply']) and ('거리(km)만' not in L1['reply']) \
            and L1['q']['ton'] == 9.5 and L1['q']['load'] == 6 and L1['q']['specialPct'] == 30 and L1['slots']['vt'] == 9.5 and L1['slots']['ct'] == 6 \
            and r1['route'] and r1['route']['ok'] and r1['route']['o'] == '남군포IC' and r1['route']['d'] == '롯데월드' and abs(r1['route']['km'] - 30.2) < 0.05 \
            and T1.get('seg') == 3 and T1.get('body') == 80600 and T1.get('pctSum') == 30 and T1.get('total') == 472420 \
            and L1['time']['src'] == '현재시각' and L1['time']['day'] == '주간' and L1['time']['pct'] == 0
        row('01', '#564', '#564 실폰 원문 — 9.5t 차량(4구간) · 짐6톤 분리 · 상승윙바디 30% · 남군포IC→롯데월드 30.2km · 월요일 주간(08:28)', q1,
            '4구간 / 짐6톤 별도 / 특장 30% / 30.2km / 주간 무할증 / 472,420원', ok1,
            'vt=%s ct=%s seg=%s km=%s pct=%s total=%s | reply=%s' % (L1.get('slots', {}).get('vt'), L1.get('slots', {}).get('ct'), T1.get('seg'), r1.get('route', {}).get('km') if r1.get('route') else None, T1.get('pctSum'), T1.get('total'), (L1.get('reply') or '')[:130].replace('\n', ' / ')))
        shot(pg, PREV + '/01_564_9.5t_짐6톤_상승윙바디_남군포IC_롯데월드_412x900.png')
        check('캡처 01 저장(미리보기)', os.path.exists(PREV + '/01_564_9.5t_짐6톤_상승윙바디_남군포IC_롯데월드_412x900.png'))

        # ══════════════ 02 #565 실폰 원문 ══════════════
        set_now(pg, **MON)
        q2 = '11.5톤 물건5톤실림 탱크로리 살수차 고양ic에서 봉담장안대학교까지 견인료'
        r2 = ask(pg, q2)
        L2 = r2['last'] or {}
        T2 = L2.get('calc') or {}
        ok2 = bool(L2) and ('차량 11.5톤은 4구간(8~12톤)' in L2['reply']) and ('적재물(짐) 5톤은 차량 톤수와 별도' in L2['reply']) \
            and ('탱크로리' in L2['reply']) and ('살수차' in L2['reply']) and ('특장차 30% 할증' in L2['reply']) \
            and ('고양IC → 장안대학교' in L2['reply']) and ('약 62km' in L2['reply']) and ('434,000원' in L2['reply']) \
            and ('80,600원' in L2['reply']) and ('514,600원' in L2['reply']) and ('668,980원' in L2['reply']) \
            and ('주간 시간 할증 없음' in L2['reply']) and ('거리(km)만' not in L2['reply']) \
            and L2['q']['ton'] == 11.5 and L2['q']['load'] == 5 and L2['q']['specialPct'] == 30 \
            and r2['route'] and r2['route']['ok'] and r2['route']['o'] == '고양IC' and r2['route']['d'] == '장안대학교' and abs(r2['route']['km'] - 62.0) < 0.05 \
            and T2.get('seg') == 3 and T2.get('body') == 80600 and T2.get('pctSum') == 30 and T2.get('total') == 668980
        row('02', '#565', '#565 실폰 원문 — 11.5톤 차량(4구간) · 물건5톤실림 분리 · 탱크로리+살수차 30% · 고양IC→봉담장안대학교 62km · 월요일 주간', q2,
            '4구간 / 물건5톤 별도 / 특장 30% / 62km / 주간 무할증 / 668,980원', ok2,
            'vt=%s ct=%s seg=%s km=%s pct=%s total=%s | reply=%s' % (L2.get('slots', {}).get('vt'), L2.get('slots', {}).get('ct'), T2.get('seg'), r2.get('route', {}).get('km') if r2.get('route') else None, T2.get('pctSum'), T2.get('total'), (L2.get('reply') or '')[:130].replace('\n', ' / ')))
        shot(pg, PREV + '/02_565_11.5톤_탱크로리_살수차_고양IC_봉담장안대학교_412x900.png')

        # ══════════════ 03 #566 실폰 원문 ══════════════
        set_now(pg, **MON)
        q3 = '1.3톤 바가지 일죽면사무소출발 용인에버랜드도착견인차비용'
        r3 = ask(pg, q3)
        L3 = r3['last'] or {}
        T3 = L3.get('calc') or {}
        ok3 = bool(L3) and ('차량 1.3톤은 1구간(2.5톤 미만)' in L3['reply']) and ('바가지' in L3['reply']) and ('특장차 30% 할증' in L3['reply']) \
            and ('일죽면 행정복지센터 → 에버랜드' in L3['reply']) and ('약 49.6km' in L3['reply']) and ('166,200원' in L3['reply']) \
            and ('216,060원' in L3['reply']) and ('93,000원' not in L3['reply']) and ('20km' not in L3['reply']) \
            and ('주간 시간 할증 없음' in L3['reply']) \
            and L3['q']['ton'] == 1.3 and L3['q']['specialPct'] == 30 \
            and r3['route'] and r3['route']['ok'] and r3['route']['o'] == '일죽면 행정복지센터' and r3['route']['d'] == '에버랜드' and abs(r3['route']['km'] - 49.6) < 0.05 \
            and T3.get('seg') == 0 and T3.get('body') == 0 and T3.get('pctSum') == 30 and T3.get('total') == 216060
        row('03', '#566', '#566 실폰 원문 — 1.3톤 차량(1구간) · 바가지(고소작업차) 30% · 일죽면사무소출발→용인에버랜드도착 붙여쓰기 49.6km · 구 93,000원/20km 완전 제거', q3,
            '1구간 / 바가지 30% / 49.6km / 216,060원 (93,000원·20km 아님)', ok3,
            'vt=%s seg=%s km=%s pct=%s total=%s | reply=%s' % (L3.get('slots', {}).get('vt'), T3.get('seg'), r3.get('route', {}).get('km') if r3.get('route') else None, T3.get('pctSum'), T3.get('total'), (L3.get('reply') or '')[:130].replace('\n', ' / ')))
        shot(pg, PREV + '/03_566_1.3톤_바가지_일죽면사무소출발_용인에버랜드도착_412x900.png')

        # ══════════════ 04 순서 뒤바뀜 ① (#564 역순) ══════════════
        set_now(pg, **MON)
        q4 = '롯데월드까지 남군포ic에서 9.5t 짐6톤 상승윙바디 견인비용'
        r4 = ask(pg, q4)
        L4 = r4['last'] or {}; T4 = L4.get('calc') or {}
        ok4 = bool(L4) and T4.get('total') == 472420 and r4['route'] and r4['route']['o'] == '남군포IC' and r4['route']['d'] == '롯데월드' \
            and abs(r4['route']['km'] - 30.2) < 0.05 and L4['q']['ton'] == 9.5 and L4['q']['load'] == 6 and L4['q']['specialPct'] == 30 \
            and L4['slots']['o'] == '남군포ic' and L4['slots']['d'] == '롯데월드' and ('약 30.2km' in L4['reply'])
        row('04', '#564-역순', '앞뒤 순서 뒤바뀜 ① — “롯데월드까지 남군포ic에서 9.5t 짐6톤 상승윙바디 견인비용” → #564와 동일', q4,
            '출발=남군포IC, 도착=롯데월드 / 4구간 / 30.2km / 472,420원', ok4,
            'o=%s d=%s km=%s total=%s' % (L4.get('slots', {}).get('o'), L4.get('slots', {}).get('d'), r4.get('route', {}).get('km') if r4.get('route') else None, T4.get('total')))

        # ══════════════ 05 순서 뒤바뀜·붙여쓰기 ② (#566 역순) ══════════════
        set_now(pg, **MON)
        q5 = '용인에버랜드도착 일죽면사무소출발 1.3톤 바가지 견인차비용'
        r5 = ask(pg, q5)
        L5 = r5['last'] or {}; T5 = L5.get('calc') or {}
        ok5 = bool(L5) and T5.get('total') == 216060 and r5['route'] and r5['route']['o'] == '일죽면 행정복지센터' and r5['route']['d'] == '에버랜드' \
            and abs(r5['route']['km'] - 49.6) < 0.05 and L5['q']['ton'] == 1.3 and L5['slots']['o'] == '일죽면사무소' and L5['slots']['d'] == '용인에버랜드'
        row('05', '#566-역순', '앞뒤 순서 뒤바뀜·붙여쓰기 ② — “용인에버랜드도착 일죽면사무소출발 1.3톤 바가지 견인차비용” → #566과 동일', q5,
            '출발=일죽면사무소, 도착=용인에버랜드 / 1구간 / 49.6km / 216,060원', ok5,
            'o=%s d=%s km=%s total=%s' % (L5.get('slots', {}).get('o'), L5.get('slots', {}).get('d'), r5.get('route', {}).get('km') if r5.get('route') else None, T5.get('total')))

        # ══════════════ 06 구어체 변형 ══════════════
        set_now(pg, **MON)
        q6 = '상승윙바디 9.5톤이구요 짐은 6톤 실렸는데 남군포ic부터 롯데월드까지 얼마야'
        r6 = ask(pg, q6)
        L6 = r6['last'] or {}; T6 = L6.get('calc') or {}
        ok6 = bool(L6) and T6.get('total') == 472420 and L6['q']['ton'] == 9.5 and L6['q']['load'] == 6 and L6['q']['specialPct'] == 30 \
            and r6['route'] and r6['route']['o'] == '남군포IC' and r6['route']['d'] == '롯데월드' and abs(r6['route']['km'] - 30.2) < 0.05 \
            and ('약 30.2km' in L6['reply']) and ('상승윙바디' in L6['reply']) and ('적재물(짐) 6톤은 차량 톤수와 별도' in L6['reply'])
        row('06', '구어체', '구어체·어순 변형 — “상승윙바디 9.5톤이구요 짐은 6톤 실렸는데 남군포ic부터 롯데월드까지 얼마야”', q6,
            '차량 9.5톤 / 짐은 6톤 분리 / 특장 30% / 30.2km / 472,420원', ok6,
            'vt=%s ct=%s sp=%s total=%s' % (L6.get('slots', {}).get('vt'), L6.get('slots', {}).get('ct'), L6.get('slots', {}).get('sp'), T6.get('total')))

        # ══════════════ 07 봉담→비봉 ══════════════
        set_now(pg, **MON)
        q7 = '5톤 견인 봉담에서 비봉까지'
        r7 = ask(pg, q7)
        L7 = r7['last'] or {}; T7 = L7.get('calc') or {}
        ok7 = bool(L7) and ('봉담 → 비봉' in L7['reply']) and ('약 10.8km' in L7['reply']) and ('3구간(4~8톤)' in L7['reply']) \
            and ('154,600원' in L7['reply']) and ('220,700원' in L7['reply']) and T7.get('total') == 220700 \
            and r7['route'] and abs(r7['route']['km'] - 10.8) < 0.05 and L7['time']['pct'] == 0
        row('07', '봉담→비봉', '봉담→비봉 — 5톤 3구간 · 10.8km(5km 올림 15km) · 하체작업비 66,100원 포함 · 주간 무할증 220,700원', q7,
            '3구간 / 10.8km / 154,600+66,100=220,700원', ok7, 'km=%s seg=%s total=%s' % (r7.get('route', {}).get('km') if r7.get('route') else None, T7.get('seg'), T7.get('total')))

        # ══════════════ 08 매송→비봉 ══════════════
        set_now(pg, **MON)
        q8 = '5톤 견인 매송에서 비봉까지'
        r8 = ask(pg, q8)
        L8 = r8['last'] or {}; T8 = L8.get('calc') or {}
        ok8 = bool(L8) and ('매송 → 비봉' in L8['reply']) and ('약 8km' in L8['reply']) and ('128,000원' in L8['reply']) \
            and ('194,100원' in L8['reply']) and T8.get('total') == 194100 and r8['route'] and abs(r8['route']['km'] - 8.0) < 0.05
        row('08', '매송→비봉', '매송→비봉 — 5톤 3구간 · 8.0km(10km 올림) · 128,000+66,100=194,100원(주간)', q8,
            '3구간 / 8.0km / 194,100원', ok8, 'km=%s total=%s' % (r8.get('route', {}).get('km') if r8.get('route') else None, T8.get('total')))

        # ══════════════ 09 양산→상주 (일요일 14:00 → 휴일 30% + 특장 30%) ══════════════
        set_now(pg, **SUN)
        q9 = '25톤 윙바디 벤츠 양산에서 상주까지 견인비용'
        r9 = ask(pg, q9)
        L9 = r9['last'] or {}; T9 = L9.get('calc') or {}
        ok9 = bool(L9) and ('양산시 → 상주시' in L9['reply']) and ('약 189.7km' in L9['reply']) and ('차량 25톤은 5구간(12톤 이상)' in L9['reply']) \
            and ('휴일 30% + 특장차 30% 합산 60%' in L9['reply']) and ('2,214,168원' in L9['reply']) and ('일요일' in L9['reply']) \
            and T9.get('pctSum') == 60 and T9.get('total') == 2214168 and r9['route'] and abs(r9['route']['km'] - 189.7) < 0.05 \
            and L9['time']['day'] == '주간' and L9['time']['hol'] is True and L9['time']['pct'] == 30
        row('09', '양산→상주(일)', '양산→상주 — 25톤 5구간 · 윙바디 벤츠 · 189.7km · 일요일 14:00 자동 휴일 30% + 특장 30% = 60% → 2,214,168원', q9,
            '5구간 / 189.7km / 휴일 30% + 특장 30% 합산 60% / 2,214,168원', ok9,
            'km=%s pct=%s total=%s day=%s hol=%s' % (r9.get('route', {}).get('km') if r9.get('route') else None, T9.get('pctSum'), T9.get('total'), L9.get('time', {}).get('day'), L9.get('time', {}).get('hol')))

        # ══════════════ 10 천안IC→봉동읍사무소 (카고크레인 특장 vs 구난장비 크레인 구분) ══════════════
        set_now(pg, **MON)
        q10 = '11.5톤 카고크레인 천안ic에서 전주 봉동읍사무소까지 견인비용'
        r10 = ask(pg, q10)
        L10 = r10['last'] or {}; T10 = L10.get('calc') or {}
        ok10 = bool(L10) and ('천안IC → 봉동읍 행정복지센터' in L10['reply']) and ('약 110km' in L10['reply']) \
            and ('차량 11.5톤은 4구간(8~12톤)' in L10['reply']) and ('카고크레인은 피견인 차량의 특장 유형' in L10['reply']) \
            and ('구난장비 사용료' in L10['reply']) and ('654,200원' in L10['reply']) and ('734,800원' in L10['reply']) and ('955,240원' in L10['reply']) \
            and L10['q']['specialPct'] == 30 and L10['q']['craneVehicle'] is True and L10['q']['craneEquip'] is False \
            and T10.get('pctSum') == 30 and T10.get('total') == 955240 and r10['route'] and '봉동읍 행정복지센터' in (r10['route']['d'] or '')
        row('10', '천안IC→봉동', '천안IC→전주 봉동읍사무소 — 11.5톤 4구간 · 카고크레인은 피견인 차량 특장 30% · 구난장비 크레인 사용료와 별개 · 110km → 955,240원', q10,
            '4구간 / 카고크레인 특장 30% / 구난장비 사용료와 구분 / 110km / 955,240원', ok10,
            'o=%s d=%s km=%s special=%s craneV=%s craneE=%s total=%s' % (r10.get('route', {}).get('o') if r10.get('route') else None, r10.get('route', {}).get('d') if r10.get('route') else None, r10.get('route', {}).get('km') if r10.get('route') else None, L10['q'].get('specialPct'), L10['q'].get('craneVehicle'), L10['q'].get('craneEquip'), T10.get('total')))

        # ══════════════ 11 양평IC→속초 (IC_FIX 정확 좌표) ══════════════
        set_now(pg, **MON)
        q11 = '5톤 견인 양평IC에서 속초까지'
        r11 = ask(pg, q11)
        L11 = r11['last'] or {}; T11 = L11.get('calc') or {}
        ok11 = bool(L11) and r11['route'] and r11['route']['o'] == '양평IC' and r11['route']['d'] == '속초시' and abs(r11['route']['km'] - 150.0) < 0.05 \
            and ('양평IC → 속초시' in L11['reply']) and ('약 150km' in L11['reply']) and ('480,500원' in L11['reply']) \
            and ('196,000원' in L11['reply']) and ('742,600원' in L11['reply']) and T11.get('total') == 742600 and T11.get('seg') == 2
        row('11', '양평IC', '양평IC→속초 — IC_FIX 양평IC 정확 좌표(조안IC 오매칭 0) · 5톤 3구간 · 150km(100km 480,500 + 초과 50km×3,920) + 하체 66,100 = 742,600원', q11,
            '양평IC→속초시 / 150km / 3구간 / 742,600원', ok11,
            'o=%s d=%s km=%s total=%s' % (r11.get('route', {}).get('o') if r11.get('route') else None, r11.get('route', {}).get('d') if r11.get('route') else None, r11.get('route', {}).get('km') if r11.get('route') else None, T11.get('total')))

        # ══════════════ 12~17 시간계산 의무 ══════════════
        set_now(pg, **DAY)
        q12 = '5톤 30km 견적'
        r12 = ask(pg, q12)
        L12 = r12['last'] or {}; T12 = L12.get('calc') or {}
        ok12 = bool(L12) and ('211,600원' in L12['reply']) and ('66,100원' in L12['reply']) and ('277,700원' in L12['reply']) \
            and ('현재 KST 2026-12-21 월요일 14:00 주간' in L12['reply']) and ('주간 시간 할증 없음' in L12['reply']) \
            and ('할증 없음 → 약 277,700원' in L12['reply']) and L12['time']['src'] == '현재시각' and L12['time']['day'] == '주간' and T12.get('pctSum') == 0 and T12.get('total') == 277700
        row('12', '시간-주간', '시간계산 의무 ① 주간 — 월요일 14:00 KST 자동 확인 → 주간(06~20시) 시간 할증 없음 · 5톤 30km = 277,700원', q12,
            '현재 KST 월요일 14:00 주간 / 할증 없음 / 277,700원', ok12,
            'time=%s/%s pct=%s total=%s' % (L12.get('time', {}).get('src'), L12.get('time', {}).get('day'), T12.get('pctSum'), T12.get('total')))

        set_now(pg, **NIGHT)
        r13 = ask(pg, q12)
        L13 = r13['last'] or {}; T13 = L13.get('calc') or {}
        ok13 = bool(L13) and ('현재 KST 2026-12-21 월요일 21:30 야간' in L13['reply']) and ('야간 30% 적용' in L13['reply']) \
            and ('오늘(월요일 야간) 야간 30% 적용 시 약 361,010원' in L13['reply']) and L13['time']['day'] == '야간' and L13['time']['pct'] == 30 and T13.get('total') == 361010
        row('13', '시간-야간', '시간계산 의무 ② 야간 — 월요일 21:30 KST 자동 확인 → 야간(20~24시) 30% · 277,700×1.3 = 361,010원', q12,
            '현재 KST 월요일 21:30 야간 / 야간 30% / 361,010원', ok13,
            'time=%s/%s pct=%s total=%s' % (L13.get('time', {}).get('src'), L13.get('time', {}).get('day'), T13.get('pctSum'), T13.get('total')))

        set_now(pg, **LATE)
        r14 = ask(pg, q12)
        L14 = r14['last'] or {}; T14 = L14.get('calc') or {}
        ok14 = bool(L14) and ('현재 KST 2026-12-21 월요일 02:30 심야' in L14['reply']) and ('심야 30% 적용' in L14['reply']) \
            and ('오늘(월요일 심야) 심야 30% 적용 시 약 361,010원' in L14['reply']) and L14['time']['day'] == '심야' and L14['time']['pct'] == 30 and T14.get('total') == 361010
        row('14', '시간-심야', '시간계산 의무 ③ 심야 — 월요일 02:30 KST 자동 확인 → 심야(00~06시) 30% · 277,700×1.3 = 361,010원', q12,
            '현재 KST 월요일 02:30 심야 / 심야 30% / 361,010원', ok14,
            'time=%s/%s pct=%s total=%s' % (L14.get('time', {}).get('src'), L14.get('time', {}).get('day'), T14.get('pctSum'), T14.get('total')))

        set_now(pg, **SUN)
        r15 = ask(pg, q12)
        L15 = r15['last'] or {}; T15 = L15.get('calc') or {}
        ok15 = bool(L15) and ('현재 KST 2026-12-20 일요일 14:00 주간·휴일' in L15['reply']) and ('휴일 30% 적용' in L15['reply']) \
            and ('오늘(일요일 주간) 휴일 30% 적용 시 약 361,010원' in L15['reply']) and L15['time']['hol'] is True and L15['time']['pct'] == 30 and T15.get('total') == 361010
        row('15', '시간-일요일', '시간계산 의무 ④ 일요일(주말) — 일요일 14:00 KST 자동 확인 → 주간이어도 휴일(일요일) 30% · 277,700×1.3 = 361,010원', q12,
            '현재 KST 일요일 14:00 · 휴일 / 휴일 30% / 361,010원', ok15,
            'time=%s/%s hol=%s total=%s' % (L15.get('time', {}).get('src'), L15.get('time', {}).get('day'), L15.get('time', {}).get('hol'), T15.get('total')))

        # 16 문장 우선 ① 야간 (현재 KST 주간)
        set_now(pg, **DAY)
        q16 = '야간 5톤 30km 견적'
        r16 = ask(pg, q16)
        L16 = r16['last'] or {}; T16 = L16.get('calc') or {}
        ok16 = bool(L16) and ('문장 기준 야간' in L16['reply']) and ('현재 KST 2026-12-21 월요일 14:00 주간' in L16['reply']) \
            and ('문장 값 우선 — 야간 30% 적용' in L16['reply']) and ('361,010원' in L16['reply']) \
            and L16['time']['src'] == '문장' and L16['time']['day'] == '야간' and T16.get('total') == 361010
        row('16', '문장우선-야간', '문장 우선 ① — 월요일 14:00(주간)에 “야간 5톤 30km 견적” → 문장 값 우선 야간 30% · 361,010원 · 현재 KST 주간도 함께 표기', q16,
            '문장 기준 야간 30% 우선 / 현재 KST 주간 표기 / 361,010원', ok16,
            'src=%s day=%s total=%s' % (L16.get('time', {}).get('src'), L16.get('time', {}).get('day'), T16.get('total')))

        # 17 문장 우선 ② 주간 (현재 KST 야간)
        set_now(pg, **NIGHT)
        q17 = '주간 5톤 30km 견적'
        r17 = ask(pg, q17)
        L17 = r17['last'] or {}; T17 = L17.get('calc') or {}
        ok17 = bool(L17) and ('문장 기준 주간' in L17['reply']) and ('현재 KST 2026-12-21 월요일 21:30 야간' in L17['reply']) \
            and ('문장 값 우선 — 주간 시간 할증 없음' in L17['reply']) and ('277,700원' in L17['reply']) \
            and L17['time']['src'] == '문장' and L17['time']['day'] == '주간' and T17.get('pctSum') == 0 and T17.get('total') == 277700
        row('17', '문장우선-주간', '문장 우선 ② — 월요일 21:30(야간)에 “주간 5톤 30km 견적” → 문장 값 우선 주간 할증 없음 · 277,700원 · 현재 KST 야간도 함께 표기', q17,
            '문장 기준 주간 0% 우선 / 현재 KST 야간 표기 / 277,700원', ok17,
            'src=%s day=%s total=%s' % (L17.get('time', {}).get('src'), L17.get('time', {}).get('day'), T17.get('total')))

        # ══════════════ 18 기상 + 고속도로 본선 합산 ══════════════
        set_now(pg, **DAY)
        q18 = '5톤 30km 견적 비 오는 날 고속도로 본선 작업'
        r18 = ask(pg, q18)
        L18 = r18['last'] or {}; T18 = L18.get('calc') or {}
        ok18 = bool(L18) and ('악천후(기상) 30% 할증 적용' in L18['reply']) and ('고속도로 본선 작업 10% 할증 적용' in L18['reply']) \
            and ('악천후 30% + 고속도로 본선 10% 합산 40%' in L18['reply']) and ('388,780원' in L18['reply']) \
            and T18.get('pctSum') == 40 and T18.get('total') == 388780
        row('18', '기상+고속도로', '기상·고속도로 합산 — “비 오는 날 고속도로 본선 작업” → 악천후 30% + 고속도로 본선 10% = 40% · 277,700×1.4 = 388,780원', q18,
            '악천후 30% + 고속도로 본선 10% = 40% / 388,780원', ok18,
            'pct=%s total=%s' % (T18.get('pctSum'), T18.get('total')))

        # ══════════════ 19 특장 마스터 전수 + 양쪽 파일 동일 ══════════════
        sp_kw = ['상승윙바디', '상승윙', '윙바디', '탱크로리', '살수차', '물차', '청소차', '노면청소차', '음식물차', '음식물수거차',
                 '진개차', '압축진개', '암롤', '스크랩차', '스크랩', '집게차', '폐기물차', '바가지', '고소작업차', '사다리차',
                 '리프트', '리프트차', '유압리프트', '파워게이트', '테일게이트', '냉동탑', '냉장탑', '탑차', '덤프트럭', '트레일러',
                 '추레라', '카고크레인', '크레인차', '기중기', '호퍼', '버스', '특수용도형', '특장차']
        sp_res = pg.evaluate("""(kws) => kws.map(function (w) {
          var sc = window.__talk.rkSpecialScan('5톤 ' + w + ' 견인');
          var cmd = window.__talk.matchQuoteEstimateCmd('5톤 ' + w + ' 30km 견적');
          return { w: w, n: sc.length, pct: sc.length ? sc[0].pct : 0, labels: sc.map(function(x){return x.label;}), cmdSp: cmd ? cmd.specialPct : null, cmdTon: cmd ? cmd.ton : null };
        })""", sp_kw)
        bad_sp = [x for x in sp_res if not (x['n'] >= 1 and x['pct'] == 30 and x['cmdSp'] == 30 and x['cmdTon'] == 5)]
        neg_res = pg.evaluate("""() => {
          var a = window.__talk.rkSpecialScan('5톤 화물차 견인');
          var b = window.__talk.rkSpecialScan('5톤 견인 버스터미널에서 출발');
          var c = window.__talk.matchQuoteEstimateCmd('5톤 화물차 30km 견적');
          return { a: a.length, b: b.length, cSp: c ? c.specialPct : null };
        }""")
        talk_src = open(os.path.join(ROOT, 'assets', 'talk-mode.js'), encoding='utf-8').read()
        worker_path = os.path.abspath(os.path.join(ROOT, '..', 'rekka-seo', 'worker', 'worker.js'))
        worker_src = open(worker_path, encoding='utf-8').read() if os.path.exists(worker_path) else ''
        def master_txt(s):
            mm = re.search(r'var RK_SPECIAL_MASTER = \[(.*?)\];', s, re.S)
            return re.sub(r'\s+', ' ', mm.group(1)).strip() if mm else ''
        talk_m = master_txt(talk_src); worker_m = master_txt(worker_src)
        missing_worker = [w for w in sp_kw if w not in worker_src]
        missing_talk = [w for w in sp_kw if w not in talk_src]
        ok19 = (not bad_sp) and neg_res['a'] == 0 and neg_res['b'] == 0 and neg_res['cSp'] == 0 \
            and talk_m and (talk_m == worker_m) and (not missing_worker) and (not missing_talk) \
            and ('rk815eQuoteAskFast' in worker_src) and ('var qePost = matchQuoteEstimateCmd(text);' in talk_src) \
            and ('구난장비 사용료' in talk_src) and ('구난장비 사용료' in worker_src)
        row('19', '특장마스터', '특장차 30% 공통 마스터 전수(' + str(len(sp_kw)) + '종: 살수차·물차·청소차·음식물차·음식물수거차·진개차·암롤·압축진개·노면청소차·분뇨차·준설차·스크랩차·스크랩·집게차·폐기물차·리프트·리프트차·파워게이트·테일게이트·유압리프트·바가지·상승윙바디·탱크로리…) · worker.js=talk-mode.js 동일 · 화물차/버스터미널 오인 0',
            '(마스터 검사 38종)', '전종목 30% 할증 · 양쪽 파일 마스터 100% 동일 · 화물차(물차 아님)·버스터미널(버스 아님) 오인 0', ok19,
            'bad=%s neg=%s identical=%s missingW=%s' % (bad_sp[:3], neg_res, talk_m == worker_m, missing_worker[:5]))

        # ══════════════ 20 크레인 분리 + 동의어·오타 트리거 전수 + AI 20km 금지 ══════════════
        set_now(pg, **MON)
        q20 = '5톤 크레인요금 남군포ic에서 롯데월드까지'
        r20 = ask(pg, q20)
        L20 = r20['last'] or {}; T20 = L20.get('calc') or {}
        ok20a = bool(L20) and ('구난장비 사용료' in L20['reply']) and ('분리 청구' in L20['reply']) and ('특장차 30% 할증' not in L20['reply']) \
            and ('294,800원' in L20['reply']) and L20['q']['specialPct'] == 0 and L20['q']['craneEquip'] is True and T20.get('pctSum') == 0 and T20.get('total') == 294800
        r20b = ask(pg, '크레인요금')
        L20b = r20b['last'] or {}
        ok20b = bool(L20b) and ('구난장비 사용료' in L20b['reply']) and ('분리' in L20b['reply']) and ('견인 요금' in L20b['reply']) \
            and ('804,800원' in L20b['reply']) and (L20b['q']['craneOnly'] is True)
        syns = ['레카비', '레커비', '렉카비', '렉카차요금', '렉카요금', '견인료', '견인비', '견인비용', '견인차비용',
                '크레인요금', '크레인비', '구난비', '구난비용', '구난요금', '토잉비', '토잉비용', '끌고가는비용']
        syn_res = pg.evaluate("""(syns) => syns.map(function (w) {
          var cmd = window.__talk.matchQuoteEstimateCmd(w + ' 5톤 30km');
          return { w: w, ok: !!cmd, ton: cmd ? cmd.ton : null, km: cmd ? cmd.km : null };
        })""", syns)
        bad_syn = [x for x in syn_res if not (x['ok'] and x['ton'] == 5 and x['km'] == 30)]
        ok20c = (not bad_syn)
        # #566 AI “1.3톤 20km 견적” 지어낸 거리 금지 — 원문 파싱이 우선이고 20km 금지
        ai_guard = pg.evaluate("""() => {
          var t = '1.3톤 바가지 일죽면사무소출발 용인에버랜드도착견인차비용';
          var q = window.__talk.matchQuoteEstimateCmd(t);
          return q ? { km: q.km, dest: q.dest, from: q.from, ton: q.ton, sp: q.specialPct } : null;
        }""")
        ok20d = bool(ai_guard) and ai_guard['km'] == 0 and ai_guard['dest'] == '용인에버랜드' and ai_guard['ton'] == 1.3 and ai_guard['sp'] == 30 \
            and ('var qePost = matchQuoteEstimateCmd(text);' in talk_src) \
            and ('rk815eQuoteAskFast' in worker_src) \
            and ('금액·거리 암산 절대 금지' in worker_src) \
            and ('시간계산 의무' in worker_src) \
            and ('크레인은 구난장비 사용료로 견인 요금과 반드시 분리' in worker_src)
        ok20 = ok20a and ok20b and ok20c and ok20d
        row('20', '크레인분리', '크레인 분리 + 동의어 트리거 전수 — “5톤 크레인요금 …” → 특장 30% 아님(0%) · 구난장비 사용료 분리 청구 · 294,800원 · 크레인요금 단독 → 구난장비 기본 4시간 804,800원 안내 · 오타 17종 전부 견적 파이프라인 · AI 20km 금지', q20,
            '크레인=구난장비 사용료 분리(특장 30% 혼동 0) / 동의어 17종 전부 진입 / AI 지어낸 20km 차단', ok20,
            'a=%s b=%s syn_bad=%s ai_guard=%s total=%s' % (ok20a, ok20b, bad_syn[:3], ai_guard, T20.get('total')))

        # ══════════════ 결과표 저장·출력 ══════════════
        check('pageerror 총 0', len(errs) == 0, errs[:5])
        if LIVE:
            # 대표 캡처 3장을 실서버 실행분으로도 보관 (shots/v815e/live_564_412x900.png · live_565 · live_566)
            for src, nm in ((PREV + '/01_564_9.5t_짐6톤_상승윙바디_남군포IC_롯데월드_412x900.png', 'live_564_412x900.png'),
                            (PREV + '/02_565_11.5톤_탱크로리_살수차_고양IC_봉담장안대학교_412x900.png', 'live_565_412x900.png'),
                            (PREV + '/03_566_1.3톤_바가지_일죽면사무소출발_용인에버랜드도착_412x900.png', 'live_566_412x900.png')):
                lp = SHOTS + '/' + nm
                try:
                    if os.path.exists(src):
                        shutil.copyfile(src, lp)
                except Exception as exC:
                    print('  live capture copy err', exC, flush=True)
                check('LIVE 대표 캡처: ' + nm, os.path.exists(lp) and os.path.getsize(lp) > 15000, os.path.getsize(lp) if os.path.exists(lp) else 'missing')
            # ══════════════ LIVE CDN sha256 (로컬 = 실서버) ══════════════
            def _sha(u):
                req = urllib.request.Request(u + '?cb=%d' % int(time.time()), headers={'User-Agent': 'Mozilla/5.0'})
                data = urllib.request.urlopen(req, timeout=40).read()
                if u.endswith('.html'):
                    data = re.sub(rb'<script[^>]*static\.cloudflareinsights\.com[^>]*>\s*</script>\s*', b'', data)
                return hashlib.sha256(data).hexdigest()
            def _sha_local(pp):
                return hashlib.sha256(open(os.path.join(ROOT, pp), 'rb').read()).hexdigest()
            files = ['talk.html', 'assets/talk-mode.js', 'sw.js']
            hres = {}
            hsha = {}
            for fp in files:
                try:
                    live_h = _sha('https://rekka24h.kr/rekka-24h/' + fp)
                    loc_h = _sha_local(fp)
                    hres[fp] = (live_h == loc_h)
                    hsha[fp] = {'local': loc_h[:16], 'live': live_h[:16]}
                except Exception as ex:
                    hres[fp] = 'err:' + str(ex)[:60]
            check('v815e LIVE CDN sha256 100% 일치(로컬 = 실서버): 3개 파일 talk.html · talk-mode.js · sw.js', all(x is True for x in hres.values()), hres)
            print('  CDN_SHA256 ' + json.dumps(hsha, ensure_ascii=False), flush=True)
            check('LIVE 실서버 talk.html 버전 확인 — talk-mode.js?v=815e 로드', 'talk-mode.js?v=815e' in (pg.content() or ''), 'talk-mode.js?v=815e' if 'talk-mode.js?v=815e' in (pg.content() or '') else 'not found')
        for sp in (PREV + '/01_564_9.5t_짐6톤_상승윙바디_남군포IC_롯데월드_412x900.png',
                   PREV + '/02_565_11.5톤_탱크로리_살수차_고양IC_봉담장안대학교_412x900.png',
                   PREV + '/03_566_1.3톤_바가지_일죽면사무소출발_용인에버랜드도착_412x900.png'):
            check('미리보기 캡처 3장 확인: ' + os.path.basename(sp), os.path.exists(sp) and os.path.getsize(sp) > 15000,
                  os.path.getsize(sp) if os.path.exists(sp) else 'missing')
        table = {'version': 'v815e', 'mode': 'LIVE' if LIVE else 'LOCAL', 'at': '2026-12-21 KST', 'total': len(rows), 'pass': sum(1 for x in rows if x['result'] == 'PASS'), 'fail': sum(1 for x in rows if x['result'] == 'FAIL'), 'rows': rows}
        tpath = SHOTS + ('/result_table_live.json' if LIVE else '/result_table.json')
        with open(tpath, 'w', encoding='utf-8') as f:
            json.dump(table, f, ensure_ascii=False, indent=2)
        print('\n=== 20개 채점 결과표 ===', flush=True)
        for x in rows:
            print('%s | %s | %s | %s' % (x['no'], x['result'], x['name'][:70], x['detail'][:90]), flush=True)
        print('FAILS(%d): %s' % (len(fails), fails), flush=True)
        print('TABLE_JSON ' + tpath, flush=True)
        br.close()
    if httpd:
        httpd.shutdown()


if __name__ == '__main__':
    main()

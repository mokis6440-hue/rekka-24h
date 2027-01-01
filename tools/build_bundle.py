#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""253번 — talk.html 첫 화면 로딩 단축: JS·CSS 묶음 번들 빌드 (원본 파일은 그대로 보존)

  · talk.html 이 부르는 <link rel="stylesheet"> · <script src> 를 **원래 실행 순서 그대로** 묶는다.
  · 인라인 <script> · <style> 은 순서를 바꾸지 않는 '경계(barrier)'로 보고, 경계 사이 구간마다
    CSS 1묶음 + JS 1묶음으로 합친다. (인라인 스크립트가 앞/뒤 스크립트와 같은 순서를 지키게)
  · JS 파일 사이는 줄바꿈 + ';' 로 안전 연결 (앞 파일이 세미콜론 없이 끝나도 다음 파일과 붙지 않게)
  · CSS 의 상대 url(...) 은 새 위치(assets/bundle/) 기준으로 경로를 다시 쓴다.
  · 한 구간에 파일이 1개뿐이면 묶지 않고 그대로 둔다.

  사용: python3 tools/build_bundle.py            (talk.html 을 제자리에서 고침)
        python3 tools/build_bundle.py --check    (아무것도 쓰지 않고 계획만 출력)
"""
import os, re, sys, json, posixpath

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HTML = os.path.join(ROOT, 'talk.html')
BUNDLE_DIR = os.path.join(ROOT, 'assets', 'bundle')
VER = 'v936'
KEEP_SEPARATE = {'assets/rk-v930-253.js'}   # 새 버전 불빛 배지(따로 두고 계속 손보기 위함)

TAG_RE = re.compile(r'<link\b[^>]*>|<script\b[^>]*>[\s\S]*?</script>|<style\b[^>]*>[\s\S]*?</style>', re.I)


def tokens_of(html):
    """문서 순서대로 자산 토큰 목록: css / js / keep / barrier"""
    out = []
    for m in TAG_RE.finditer(html):
        tag = m.group(0)
        low = tag.lower()
        line = html.count('\n', 0, m.start()) + 1
        if low.startswith('<link'):
            mm = re.search(r'rel\s*=\s*["\']?stylesheet', low)
            hm = re.search(r'href\s*=\s*"([^"]+)"', tag)
            if mm and hm:
                out.append({'kind': 'css', 'url': hm.group(1), 'start': m.start(), 'end': m.end(), 'line': line})
        elif low.startswith('<script'):
            sm = re.search(r'src\s*=\s*"([^"]+)"', tag)
            if sm:
                url = sm.group(1)
                kind = 'keep' if url.split('?')[0] in KEEP_SEPARATE else 'js'
                out.append({'kind': kind, 'url': url, 'start': m.start(), 'end': m.end(), 'line': line})
            else:
                out.append({'kind': 'barrier', 'url': '', 'start': m.start(), 'end': m.end(), 'line': line})
        else:
            out.append({'kind': 'barrier', 'url': '', 'start': m.start(), 'end': m.end(), 'line': line})
    return out


def is_local(url):
    return not re.match(r'^(https?:)?//|^data:|^blob:', url)


def rewrite_css_urls(text, src_rel):
    """src_rel: 'assets/xxx.css' → 새 위치 assets/bundle/ 기준 상대경로로 url(...) 재작성"""
    base_dir = posixpath.dirname(src_rel)
    new_dir = 'assets/bundle'

    def fix(m):
        raw = m.group(1).strip()
        quote = ''
        if raw[:1] in ('"', "'") and raw[-1:] == raw[:1]:
            quote, inner = raw[0], raw[1:-1]
        else:
            inner = raw
        s = inner.strip()
        if (not s or s.startswith('data:') or s.startswith('#') or s.startswith('http:') or s.startswith('https:')
                or s.startswith('//') or s.startswith('blob:') or s.startswith('about:') or s.startswith('/')):
            return m.group(0)
        # 쿼리·해시는 잠시 떼어 둔다
        q = ''
        for sep in ('?', '#'):
            if sep in s:
                i = s.index(sep)
                q = s[i:] + q
                s = s[:i]
        target = posixpath.normpath(posixpath.join(base_dir, s))
        rel = posixpath.relpath(target, new_dir)
        return 'url(%s%s%s)' % (quote, rel + q, quote)

    return re.sub(r'url\(\s*([^)]*?)\s*\)', fix, text)


def read(path):
    with open(os.path.join(ROOT, path), 'rb') as f:
        b = f.read()
    t = b.decode('utf-8', errors='replace')
    if t.startswith('\ufeff'):
        t = t[1:]
    return t


def build():
    html = open(HTML, encoding='utf-8').read()
    if 'assets/bundle/' in html and '--force' not in sys.argv:
        print('이미 묶음이 적용된 talk.html 입니다 (원본 4a9e52d+244/246/250 에서 다시 실행하세요)')
        return 2
    toks = tokens_of(html)
    runs = []
    cur = []
    for t in toks:
        if t['kind'] == 'barrier':
            if cur:
                runs.append(cur)
                cur = []
        else:
            cur.append(t)
    if cur:
        runs.append(cur)

    # 묶음 이름 배정 (종류별 순서: js → core, app, extra… / css → head, body, tail, extra…)
    names = {'js': ['core', 'app', 'extra', 'extra2', 'extra3'], 'css': ['head', 'body', 'tail', 'extra', 'extra2']}
    counters = {'js': 0, 'css': 0}
    plan = []       # (bundle_path, kind, sources[list of token])
    ungrouped = []
    for run in runs:
        for kind in ('js', 'css'):
            items = [t for t in run if t['kind'] == kind]
            if len(items) <= 1:
                ungrouped.extend(items)
                continue
            nm = names[kind][min(counters[kind], len(names[kind]) - 1)]
            counters[kind] += 1
            bpath = 'assets/bundle/%s-%s.%s' % (VER, nm, kind)
            plan.append({'bundle': bpath, 'kind': kind, 'items': items})

    print('묶음 계획:')
    for p in plan:
        print('  %-34s ← %3d개 (%s .. %s)' % (p['bundle'], len(p['items']), p['items'][0]['url'], p['items'][-1]['url']))
    print('  그대로 두는 파일:', [t['url'] for t in ungrouped])
    if '--check' in sys.argv:
        return 0

    os.makedirs(BUNDLE_DIR, exist_ok=True)
    manifest = {'ver': VER, 'source_commit': 'd7344ca+257(3101cd4)+259(70d9502)', 'built_by': 'tools/build_bundle.py', 'bundles': []}
    edits = []    # (start, end, replacement)
    for p in plan:
        items = p['items']
        parts = []
        head = ('/* %s — v936 253번 묶음(%s) · tools/build_bundle.py 자동 생성 · 원본 %d개 파일 보존 · 원래 순서 그대로 */\n'
                % (p['bundle'].split('/')[-1], p['kind'], len(items)))
        if p['kind'] == 'js':
            parts.append(head)
            for t in items:
                src = t['url'].split('?')[0]
                body = read(src)
                parts.append('\n/* ==== %s ==== */\n' % src)
                parts.append(body)
                parts.append('\n;\n')     # 다음 파일과 절대 붙지 않게
        else:
            parts.append(head)
            for t in items:
                src = t['url'].split('?')[0]
                body = rewrite_css_urls(read(src), src)
                parts.append('\n/* ==== %s ==== */\n' % src)
                parts.append(body)
                parts.append('\n')
        out = ''.join(parts)
        with open(os.path.join(ROOT, p['bundle']), 'w', encoding='utf-8') as f:
            f.write(out)
        manifest['bundles'].append({
            'bundle': p['bundle'], 'kind': p['kind'], 'bytes': os.path.getsize(os.path.join(ROOT, p['bundle'])),
            'count': len(items), 'sources': [t['url'] for t in items]})
        # HTML: 첫 태그 자리에 묶음 태그, 나머지 태그는 제거
        first = items[0]
        btag_url = '%s?v=%s' % (p['bundle'], VER[1:])
        if p['kind'] == 'js':
            btag = '<script src="%s"></script>' % btag_url
        else:
            btag = '<link rel="stylesheet" href="%s">' % btag_url
        edits.append((first['start'], first['end'], btag))
        for t in items[1:]:
            # 앞쪽 공백·줄바꿈까지 함께 지워 빈 줄이 쌓이지 않게
            s, e = t['start'], t['end']
            while s > 0 and html[s - 1] in ' \t':
                s -= 1
            if s > 0 and html[s - 1] == '\n':
                s -= 1
            edits.append((s, e, ''))

    edits.sort(key=lambda x: -x[0])
    nh = html
    for s, e, rep in edits:
        nh = nh[:s] + rep + nh[e:]
    with open(HTML, 'w', encoding='utf-8') as f:
        f.write(nh)
    with open(os.path.join(BUNDLE_DIR, VER + '-manifest.json'), 'w', encoding='utf-8') as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)
    print('완료: talk.html 갱신 · 묶음 %d개 · 남긴 태그 %d개' % (len(plan), len(ungrouped)))
    return 0


if __name__ == '__main__':
    sys.exit(build())

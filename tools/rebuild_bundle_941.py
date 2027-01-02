#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v937-5 — 이미 묶인 talk.html(v941)에서 원본 자산이 바뀌었을 때 번들만 다시 만든다.
   assets/bundle/v941-manifest.json 의 sources 순서·tools/build_bundle.py 와 같은 규칙(헤더·구분·';'·CSS url 재작성)을 그대로 사용.
   사용: python3 tools/rebuild_bundle_936.py        (다시 쓰기)
         python3 tools/rebuild_bundle_936.py --check (다르면 목록만)
"""
import json, os, re, sys, posixpath

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAN = os.path.join(ROOT, 'assets', 'bundle', 'v941-manifest.json')


def read(path):
    with open(os.path.join(ROOT, path), 'rb') as f:
        b = f.read()
    t = b.decode('utf-8', errors='replace')
    if t.startswith('\ufeff'):
        t = t[1:]
    return t


def rewrite_css_urls(text, src_rel):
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


def built(ver, bundle, kind, sources):
    name = bundle.split('/')[-1]
    parts = ['/* %s — %s 253번 묶음(%s) · tools/build_bundle.py 자동 생성 · 원본 %d개 파일 보존 · 원래 순서 그대로 */\n'
             % (name, ver, kind, len(sources))]
    for s in sources:
        src = s.split('?')[0]
        body = read(src)
        if kind == 'js':
            parts.append('\n/* ==== %s ==== */\n' % src)
            parts.append(body)
            parts.append('\n;\n')
        else:
            parts.append('\n/* ==== %s ==== */\n' % src)
            parts.append(rewrite_css_urls(body, src))
            parts.append('\n')
    return ''.join(parts)


def main():
    check = '--check' in sys.argv
    m = json.load(open(MAN, encoding='utf-8'))
    ver = m.get('ver', 'v941')
    bad = 0
    for b in m['bundles']:
        out = built(ver, b['bundle'], b['kind'], b['sources'])
        cur = read(b['bundle'])
        if out == cur:
            print('  = 같음', b['bundle'])
            continue
        bad += 1
        if check:
            print('  ≠ 다름', b['bundle'], len(out), 'vs', len(cur))
        else:
            with open(os.path.join(ROOT, b['bundle']), 'w', encoding='utf-8') as f:
                f.write(out)
            print('  → 다시 씀', b['bundle'], len(out))
            b['bytes'] = os.path.getsize(os.path.join(ROOT, b['bundle']))
    if not check and bad:
        with open(MAN, 'w', encoding='utf-8') as f:
            json.dump(m, f, ensure_ascii=False, indent=1)
    return 0 if (bad == 0 or not check) else 1


if __name__ == '__main__':
    sys.exit(main())

#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""index.html 안의 '진짜' 인라인 <script>/<style> 블록을 오프셋과 함께 뽑아 inventory.json 으로 남긴다.
(regex 로 하면 JS 문자열 안의 '<style>' 까지 잡히므로, HTMLParser 로 실제 요소만 센다.)"""
import bisect, json, os, re, sys
from html.parser import HTMLParser

VOID = {'br','img','input','meta','link','hr','source','area','base','col','embed','param','track','wbr'}


class Inv(HTMLParser):
    def __init__(self, src):
        super().__init__(convert_charrefs=False)
        self.src = src
        self.offs = [0] + [m.end() for m in re.finditer('\n', src)]
        self.blocks = []   # dicts
        self.open = []     # stack of (tag, pos, line, attrs)
        self.depth = 0

    def pos(self):
        ln, col = self.getpos()
        return self.offs[ln - 1] + col

    def handle_starttag(self, tag, attrs):
        p = self.pos()
        d = dict(attrs)
        if tag in ('script', 'style'):
            self.open.append((tag, p, d))
            return
        if tag in VOID:
            return
        self.depth += 1

    def handle_startendtag(self, tag, attrs):
        p = self.pos()
        d = dict(attrs)
        if tag in ('script', 'style'):
            self.blocks.append({'tag': tag, 'start': p, 'end': p, 'attrs': d, 'line': self.getpos()[0]})
            return

    def handle_endtag(self, tag):
        if tag in ('script', 'style'):
            if self.open and self.open[-1][0] == tag:
                t, p, d = self.open.pop()
                self.blocks.append({'tag': t, 'start': p, 'end': self.pos(), 'attrs': d, 'line': None})
            return
        if tag in VOID:
            return
        self.depth -= 1


def main(path):
    src = open(path, encoding='utf-8').read()
    iv = Inv(src)
    iv.feed(src)
    out = []
    for b in iv.blocks:
        # end offset currently at the '>' of the closing tag; expand to its end
        close = b['end'] if (b['end'] > 0 and src.startswith('</', b['end'])) else src.find('</' + b['tag'], b['start'] + 1)
        e = src.find('>', close)
        end = e + 1 if e > 0 else close
        body_start = src.find('>', b['start']) + 1
        body = src[body_start:close]
        line = src.count('\n', 0, b['start']) + 1
        out.append({
            'tag': b['tag'], 'line': line, 'start': b['start'], 'end': end,
            'body_start': body_start, 'body_end': close,
            'attrs': ' '.join(f'{k}="{v}"' for k, v in b['attrs'].items() if v is not None),
            'src': b['attrs'].get('src') if b['tag'] == 'script' else None,
            'type': b['attrs'].get('type'),
            'id': b['attrs'].get('id'),
            'body': body,
            'bytes': len(body.encode()),
            'inline': (b['tag'] == 'style') or not b['attrs'].get('src'),
        })
    out.sort(key=lambda x: x['start'])
    json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'inventory.json'), 'w'), ensure_ascii=False)
    tot = {}
    for b in out:
        if not b['inline'] or not b['body'].strip():
            continue
        tot[b['tag']] = tot.get(b['tag'], 0) + b['bytes']
    print(f"blocks {len(out)} · inline script {tot.get('script',0)/1024:.0f}KB · inline style {tot.get('style',0)/1024:.0f}KB")
    for b in out:
        if b['inline'] and b['body'].strip():
            mark = 'SRC' if b['src'] else '   '
            print(f"  L{b['line']:6d} {b['tag']:6} {b['bytes']:9d}B type={str(b['type']):22} id={str(b['id']):22} {mark}")


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else '/workspace/work/wt-boot/index.html')

#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""첫 화면 밖(숨은 시트 안)의 이미지·동영상을 게으르게 바꾼다.
   · 숨은 조상(hidden 또는 .*-sheet/.reg-sheet/overlay) 안의 <img> → loading="lazy" data-rkw="1"
   · 같은 곳의 <video preload="auto"> → preload="none" data-rkwv="1"
   나중에 로더가 첫 화면이 뜬 뒤 한가할 때 다시 불러 준다(원래대로 미리 받아 둔다)."""
import re
from html.parser import HTMLParser

HIDDENISH = re.compile(r"(sheet|overlay|modal|hidden|veil|backdrop|-pop$|-layer$)", re.I)


class Patch(HTMLParser):
    def __init__(self, src):
        super().__init__(convert_charrefs=False)
        self.src = src
        self.offs = [0] + [m.end() for m in re.finditer("\n", src)]
        self.stack = []       # [(tag, hidden_bool, )
        self.out = []         # (start, end, newtag)
        self.voids = {'br', 'img', 'input', 'meta', 'link', 'hr', 'source', 'area', 'base', 'col', 'embed', 'param', 'track', 'wbr'}

    def pos(self):
        ln, col = self.getpos()
        return self.offs[ln - 1] + col

    def in_hidden(self):
        return any(h for _, h in self.stack)

    def handle_starttag(self, tag, attrs):
        p = self.pos()
        d = dict(attrs)
        hidden = ('hidden' in d) or bool(HIDDENISH.search(d.get('class') or '')) or bool(HIDDENISH.search(d.get('id') or ''))
        if tag == 'img' and self.in_hidden() and not d.get('loading'):
            end = self.src.find('>', p)
            tagtext = self.src[p:end + 1]
            self.out.append((p, end + 1, tagtext[:-1].rstrip() + ' loading="lazy" data-rkw="1">'))
        elif tag == 'video' and self.in_hidden() and (d.get('preload') in ('auto', None)):
            end = self.src.find('>', p)
            tagtext = self.src[p:end + 1]
            new = re.sub(r'\s*preload="[^"]*"', '', tagtext[:-1].rstrip())
            self.out.append((p, end + 1, new + ' preload="none" data-rkwv="1">'))
        if tag in self.voids:
            return
        self.stack.append((tag, hidden))

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)

    def handle_endtag(self, tag):
        if tag in self.voids:
            return
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i][0] == tag:
                del self.stack[i:]
                return


def patch(html):
    p = Patch(html)
    p.feed(html)
    out = html
    for s, e, t in sorted(p.out, key=lambda x: -x[0]):
        out = out[:s] + t + out[e:]
    return out, len(p.out)

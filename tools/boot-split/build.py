#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""24시 앱 부팅 경량화 — index.html 을 core + 지연(lazy) 모듈로 쪼개 다시 쓴다.

· 인라인 <script> 는 모듈 파일(assets/boot/m<line>.js)로, 인라인 <style> 은 assets/boot/s<line>.css 로 뺀다.
· core 로 지정한 블록/문장만 index.html 에 남는다.
· 큰 블록은 최상위 문장(esprima) 단위로 잘라 여러 모듈로 나눌 수 있고, 특정 함수만 core 로 올릴 수 있다.
· 지연 모듈이 정의하던 전역은 부팅 시 '기록/호출 스텁'으로 깔려 ReferenceError 없이 뜨고,
  그 전역을 부르면 그 모듈을 즉시 불러들인 뒤 다시 부른다.

사용: python3 build.py <src폴더> <출력폴더> [config.json]
"""
import json, os, re, shutil, sys
import esprima
import lazymedia

TOOLS = os.path.dirname(os.path.abspath(__file__))


def load_inv(src_dir):
    os.system(f"cd {TOOLS} && python3 scan.py {src_dir}/index.html >/dev/null")
    return json.load(open(os.path.join(TOOLS, "inventory.json")))


def top_statements(body):
    """블록 본문을 최상위 문장 단위로 자른다. 반환 [(start, end, kind, name, size)]"""
    prox = body.replace("?.", ". ").replace("??", "||")
    tree = esprima.parseScript(prox, {"range": True, "tolerant": True, "loc": True})
    out = []
    for n in tree.body:
        s, e = n.range
        kind = n.type
        name = ""
        if kind == "FunctionDeclaration" and n.id:
            name = n.id.name
        elif kind == "VariableDeclaration":
            parts = []
            for d in n.declarations:
                i = getattr(d, "id", None)
                if i is not None and getattr(i, "type", "") == "Identifier":
                    parts.append(i.name)
            name = ",".join(parts)
        elif kind == "ExpressionStatement":
            name = body[s:s + 60].split("\n")[0]
        out.append((s, e, kind, name, e - s))
    return out


def globals_of(body, stmts, indices):
    """지정한 최상위 문장들이 정의하는 전역 — (함수 모양 이름, 변수 이름) 으로 나눠 준다"""
    names, vars_ = [], []
    for i in indices:
        s, e, kind, name, _ = stmts[i]
        if kind == "FunctionDeclaration":
            names.append(name)
        elif kind == "VariableDeclaration":
            init = _var_init_kinds(body[s:e])
            for part in name.split(","):
                if not part:
                    continue
                (names if init.get(part) == "fn" else vars_).append(part)
        elif kind == "ExpressionStatement":
            m = re.match(r"\s*window\.([A-Za-z_$][\w$]*)\s*=", body[s:e])
            if m:
                names.append(m.group(1))
            m2 = re.match(r"\s*([A-Za-z_$][\w$]*)\.([A-Za-z_$][\w$]*)\s*=\s*function", body[s:e])
            if m2:
                names.append(m2.group(1))  # 객체 네임스페이스 (예: RK.foo)
            m3 = re.match(r"\s*([A-Za-z_$][\w$]*)\s*=\s*", body[s:e])
            if m3 and m3.group(1) not in ("if", "for", "while", "var", "return"):
                names.append(m3.group(1))
    def uniq(lst):
        seen, res = set(), []
        for n in lst:
            if n not in seen:
                seen.add(n)
                res.append(n)
        return res
    f, v = uniq(names), uniq(vars_)
    return f, [x for x in v if x not in set(f)]


def file_globals(path):
    """바깥 JS 파일이 정의하는 전역 — IIFE 로 감싸여 있어도 window.X = / window['X'] = 를 모두 훑는다."""
    body = open(path, encoding="utf-8").read()
    fns, vars_ = [], []
    for m in re.finditer(r"window\s*\.\s*([A-Za-z_$][\w$]*)\s*=|window\s*\[\s*['\"]([A-Za-z_$][\w$]*)['\"]\s*\]\s*=", body):
        name = m.group(1) or m.group(2)
        after = body[m.end():m.end() + 40].lstrip()
        (fns if after.startswith("function") or after.startswith("async function") else vars_).append(name)
    # 파일 안에서 그냥 선언된 함수 (IIFE 밖)
    fns += re.findall(r"^function\s+([A-Za-z_$][\w$]*)\s*\(", body, re.M)
    vars_ += re.findall(r"^var\s+([A-Za-z_$][\w$]*)\s*=", body, re.M)
    fns = list(dict.fromkeys(fns))
    vars_ = [v for v in dict.fromkeys(vars_) if v not in set(fns)]
    return fns, vars_


def _var_init_kinds(text):
    """var 선언문 하나에서 '이름 → 초기값 모양(fn|obj|other)' 을 뽑는다(스텁 종류를 정하려고)."""
    out = {}
    for m in re.finditer(r"(?:var|,)\s*([A-Za-z_$][\w$]*)\s*(?:=\s*)?", text):
        nm = m.group(1)
        rest = text[m.end():].lstrip()
        if rest.startswith("function") or rest.startswith("async function"):
            out[nm] = "fn"
        elif rest.startswith("{"):
            out[nm] = "obj"
        else:
            out[nm] = "other"
    return out


LOADER_TPL = r"""
/* ══ v621 — 부팅 경량화 로더: 첫 화면은 core 만으로 그리고, 나머지는 필요할 때/한가할 때 차례로 받는다 ══ */
window.RKBOOT = (function () {
  var MODS = __MODS__;            /* [{id,js,css,names}] — 문서에 있던 순서 그대로 */
  var IDX = {}, NAME2ID = {}, state = {}, lastTag = null, nDone = 0;
  MODS.forEach(function (m, i) { IDX[m.id] = i; (m.names || []).forEach(function (n) { if (!NAME2ID[n]) NAME2ID[n] = m.id; }); });
  function exec(id) {
    if (state[id]) return state[id].p;
    var m = MODS[IDX[id]];
    if (!m) return Promise.resolve();
    var waits = [];
    if (m.css && m.css.length) {
      m.css.forEach(function (c) {
        if (document.querySelector('link[data-rkb="' + c + '"]')) return;
        var l = document.createElement('link');
        l.rel = 'stylesheet'; l.href = c; l.setAttribute('data-rkb', c);
        waits.push(new Promise(function (res) { l.onload = res; l.onerror = res; setTimeout(res, 8000); }));
        document.head.appendChild(l);
      });
    }
    if (m.js) {
      var s = document.createElement('script');
      s.src = m.js; s.async = false; s.setAttribute('data-rkb', m.js);
      waits.push(new Promise(function (res) { s.onload = res; s.onerror = res; setTimeout(res, 20000); }));
      document.head.appendChild(s);
    }
    var p = Promise.all(waits).then(function () { nDone++; });
    state[id] = { p: p };
    return p;
  }
  function call(name, self, args) {
    var id = NAME2ID[name];
    var f = window[name];
    if (id && (!f || f.__rkb === 1)) {           /* 아직 스텁이면: 모듈부터 받고 다시 부른다 */
      return exec(id).then(function () {
        var real = window[name];
        if (typeof real === 'function' && real.__rkb !== 1) return real.apply(self, args);
        return undefined;
      });
    }
    if (typeof f === 'function') return f.apply(self, args);
    return undefined;
  }
  function loadHtml(hosts, after) {
    var list = hosts || document.querySelectorAll('[data-rkh]');
    var left = list.length ? list.length : 0;
    if (!left) { if (after) after(); return; }
    Array.prototype.forEach.call(list, function (h) {
      if (h.getAttribute('data-rkh-done')) { left--; return; }
      h.setAttribute('data-rkh-done', '1');
      fetch('assets/boot/' + h.getAttribute('data-rkh'), { cache: 'force-cache' })
        .then(function (r) { return r.text(); })
        .then(function (t) { h.insertAdjacentHTML('afterbegin', t); })
        .catch(function () {})
        .then(function () { if (--left === 0 && after) after(); });
    });
  }
  function enrich() {
    /* 시트 안쪽을 나중에 채웠으니, 부팅 때 하던 '시트 하단 피드백 바' 같은 보강을 한 번 더 돌린다 */
    try { if (window.rkFbAll) rkFbAll(); } catch (e) {}
  }
  function prefetch() {
    /* 첫 화면이 그려진 뒤 한가한 시간에 문서 순서대로 — 6개씩만 앞서 받아 대역폭을 나눠 쓴다 */
    var i = 0, win = 6;
    function step() {
      for (var k = 0; k < win && i < MODS.length; k++, i++) exec(MODS[i].id);
      if (i < MODS.length) (window.requestIdleCallback || function (fr) { setTimeout(fr, 200); })(step, { timeout: 2000 });
    }
    step();
  }
  function warmMedia() {
    /* 첫 화면이 뜬 뒤에, 아까 미뤄 둔 시트 안 이미지·영상은 원래대로 미리 받아 둔다 */
    try {
      document.querySelectorAll('img[data-rkw="1"]').forEach(function (im) { im.loading = 'eager'; });
      document.querySelectorAll('video[data-rkwv="1"]').forEach(function (v) {
        if (v.getAttribute('data-rkw-loaded')) return;
        v.setAttribute('data-rkw-loaded', '1');
        v.preload = 'metadata';
      });
    } catch (e) {}
  }
  function whenShown(cb) {
    /* 첫 화면(가림막)이 걷힌 뒤에 나머지를 받는다 — 걷히기 전에 대역폭을 나눠 쓰면 첫 화면이 늦어진다 */
    try {
      if (!document.body || !document.body.classList.contains('booting')) { cb(); return; }
      var mo = new MutationObserver(function () {
        try { if (!document.body.classList.contains('booting')) { mo.disconnect(); cb(); } } catch (e) {}
      });
      mo.observe(document.body, { attributes: true, attributeFilter: ['class'] });
      setTimeout(function () { try { mo.disconnect(); } catch (e) {} cb(); }, 6000);
    } catch (e) { cb(); }
  }
  function start() {
    if (window.__rkPrefetchStarted) return;
    window.__rkPrefetchStarted = 1;
    loadHtml(null, enrich);          /* 시트 안쪽은 첫 화면과 함께 곧바로 채운다(비어 있는 창이 잠깐도 안 보이게) */
    whenShown(function () {
      (window.requestIdleCallback || function (fr) { setTimeout(fr, 300); })(function () { prefetch(); }, { timeout: 1500 });
      setTimeout(warmMedia, 1400);
      setTimeout(warmMedia, 3600);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(start, 700); });
  else setTimeout(start, 700);

  /* 지연 모듈은 DOMContentLoaded 가 지난 뒤 실행된다 — 그 안의 '문서 준비 완료' 리스너가
     영영 안 불리는 일이 없게, 지연 실행 구간에서만 즉시 실행으로 바꿔 준다. */
  (function () {
    var ael = document.addEventListener, wel = window.addEventListener;
    var later = function (fn) { setTimeout(function () { try { fn.call(document, { type: 'DOMContentLoaded' }); } catch (e) {} }, 0); };
    document.addEventListener = function (type, fn, opt) {
      if (type === 'DOMContentLoaded' && document.readyState !== 'loading' && typeof fn === 'function') { later(fn); return; }
      return ael.call(document, type, fn, opt);
    };
    window.addEventListener = function (type, fn, opt) {
      if (type === 'load' && document.readyState === 'complete' && typeof fn === 'function') { later(fn); return; }
      return wel.call(window, type, fn, opt);
    };
    try {
      var d = Object.getOwnPropertyDescriptor(window, 'onload');
      Object.defineProperty(window, 'onload', {
        configurable: true, get: function () { return d && d.get ? d.get.call(window) : null; },
        set: function (f) { if (document.readyState === 'complete' && typeof f === 'function') { later(f); return; } if (d && d.set) d.set.call(window, f); }
      });
    } catch (e) {}
  })();
  return { exec: exec, call: call, mods: MODS, name2id: NAME2ID, prefetch: prefetch, count: function () { return nDone; }, loadHtml: loadHtml, enrich: enrich };
})();

/* v621 — 첫 화면 가림막 걷기: 원래 호출부는 본문 스크립트(지금은 지연 모듈) 안에 있어 늦게 돈다.
   첫 화면을 그리는 데 필요한 이 부분만 core 로 옮겨, 문서가 준비되면 바로 걷는다. */
try {
  if (typeof rkBootStart === 'function') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', rkBootStart);
    else rkBootStart();
  }
} catch (eBoot) {}
__STUBS__
"""

STUB_TPL = r"""
/* 지연 모듈이 정의하던 전역 — 부팅 중에 불려도 ReferenceError 없이 넘어가게 '스텁'만 깔아 둔다.
   실제 모듈이 로드되면 그 정의가 스텁을 덮어쓴다. 스텁이 불리면 그 모듈을 곧바로 받아 다시 부른다. */
(function () {
  var NAMES = __NAMES__;
  window.__RKB_VARS = __VARNAMES__;
  function mk(name) {
    var f = function () { return window.RKBOOT.call(name, this, arguments); };
    f.__rkb = 1;
    if (!window.Proxy) return f;
    return new Proxy(f, {
      get: function (t, k) {
        if (k === 'then') return undefined;
        if (k === 'length') { try { return t.length; } catch (e) { return 0; } }
        if (k === Symbol.toPrimitive) return function () { return 0; };
        if (typeof k === 'symbol') return undefined;
        if (k === 'apply' || k === 'call' || k === 'bind') return f[k].bind(f);
        return mk(name + '.' + String(k));
      },
      set: function (t, k, v) { try { t[k] = v; } catch (e) {} return true; },
      apply: function (t, self, args) { return window.RKBOOT.call(name, self, args); },
      construct: function (t, args) { return {}; }
    });
  }
  NAMES.forEach(function (n) {
    if (window[n] !== undefined) return;
    window[n] = mk(n);
  });
  /* 값(변수) 이름은 undefined 로만 잡아 둔다 — 깃발(flag)이 참으로 보이면 안 된다 */
  (window.__RKB_VARS || []).forEach(function (n) {
    if (n in window) return;
    window[n] = undefined;
  });
})();
"""


# 첫 화면(그리고 화면에 자주 뜨는) 이미지 — 표시 크기에 맞춰 줄이고 WebP 로 바꾼다(모양은 그대로, 바이트만 줄인다)
IMG_OPT = {
    "assets/logo-boot.png": 224,
    "assets/logo-orb.png": 240,
    "assets/rekki-3d-pin.png": 160,
    "assets/rekki-mascot.png": 224,
    "assets/rekki-home-logo.png": 160,
    "assets/rekki-3d-base.png": 512,
    "assets/rekki-hook-mascot.png": 320,
    "assets/tv-poster-night.jpg": 720,
    "assets/rekka-promo-poster-v1.jpg": 720,
    "assets/guide-call.png": 720, "assets/guide-fee.png": 720, "assets/guide-install.png": 720,
    "assets/guide-photo.png": 720, "assets/guide-role.png": 720, "assets/guide-talk.png": 720,
}


def optimize_images(src, out):
    """IMG_OPT 의 이미지를 줄여 assets/opt/ 에 WebP 로 만들고, 이름 치환 표를 돌려준다."""
    from PIL import Image
    os.makedirs(os.path.join(out, "assets", "opt"), exist_ok=True)
    table = {}
    for rel, mx in IMG_OPT.items():
        sp = os.path.join(src, rel)
        if not os.path.exists(sp):
            continue
        stem = os.path.splitext(os.path.basename(rel))[0]
        try:
            im = Image.open(sp)
            w, h = im.size
            sc = min(1.0, mx / max(w, h))
            n = (max(1, int(w * sc)), max(1, int(h * sc)))
            im2 = im.convert("RGBA" if rel.endswith(".png") else "RGB")
            if n != (w, h):
                im2 = im2.resize(n, Image.LANCZOS)
            name = f"{stem}-{max(n)}.webp"
            dst = os.path.join(out, "assets", "opt", name)
            if not os.path.exists(dst):
                im2.save(dst, "WEBP", quality=88, method=6)
            if os.path.getsize(dst) < os.path.getsize(sp):
                table[rel] = "assets/opt/" + name
        except Exception as e:
            print("  ! 이미지 최적화 실패", rel, e)
    return table


def extract_hidden_markup(html, out, min_bytes=2500, keep=()):
    """부팅 때 hidden 인 큰 시트/창의 '안쪽'만 파일로 빼고, 자리에는 data-rkh 표시만 남긴다.
       (모양·동작 그대로 — 그릇 div 는 그대로 두고 내용만 나중에 채운다)"""
    jobs = []
    for m in re.finditer(r'<([a-zA-Z][\w-]*)\b[^>]*\bhidden\b[^>]*>', html):
        tag = m.group(1).lower()
        if tag not in ("div", "section", "aside"):
            continue
        idm = re.search(r'id="([^"]+)"', m.group(0))
        if not idm:
            continue
        if idm.group(1) in keep:
            continue
        opentag = m.group(0)
        open_end = m.end()
        pat = re.compile(r'</?' + tag + r'\b', re.I)
        depth, close = 1, -1
        for mm in pat.finditer(html, open_end):
            if html[mm.start() + 1] == '/':
                depth -= 1
                if depth == 0:
                    close = mm.start()
                    break
            else:
                depth += 1
        if close < 0:
            continue
        jobs.append({"tag_start": m.start(), "inner_start": open_end, "inner_end": close,
                     "opentag": opentag, "id": idm.group(1)})
    # 안쪽에 또 들어 있는 것은 바깥 것에 포함되므로 뺀다
    jobs.sort(key=lambda j: j["tag_start"])
    kept = []
    for j in jobs:
        if kept and j["tag_start"] < kept[-1]["inner_end"]:
            continue
        kept.append(j)
    kept = [j for j in kept if len(html[j["inner_start"]:j["inner_end"]].encode()) >= min_bytes]
    os.makedirs(os.path.join(out, "assets", "boot", "h"), exist_ok=True)
    total = 0
    for j in kept:
        name = re.sub(r'[^A-Za-z0-9_.-]', '_', j["id"]) + ".html"
        inner = html[j["inner_start"]:j["inner_end"]]
        with open(os.path.join(out, "assets", "boot", "h", name), "w", encoding="utf-8") as f:
            f.write(inner)
        total += len(inner.encode())
        j["name"] = name
    for j in sorted(kept, key=lambda x: -x["tag_start"]):
        new_open = j["opentag"][:-1].rstrip() + f' data-rkh="h/{j["name"]}">'
        html = html[:j["tag_start"]] + new_open + html[j["inner_end"]:]
    return html, len(kept), total


def strip_html_comments(html, protect):
    """script/style 밖의 HTML 주석을 걷어 낸다(첫 화면 모양과 무관, 바이트만 준다)."""
    out = []
    i = 0
    n = len(html)
    while i < n:
        # script/style 구간은 그대로 복사
        nxt = n
        seg = None
        for tag in ("<script", "<style", "<noscript"):
            j = html.find(tag, i)
            if j >= 0 and j < nxt:
                nxt = j
                seg = tag
        if seg is None:
            break
        out.append(html[i:nxt])
        close = html.find(">", nxt)
        endtag = "</" + seg[1:]
        e = html.find(endtag, close)
        e = html.find(">", e) + 1 if e > 0 else n
        out.append(html[nxt:e])
        i = e
    out.append(html[i:])
    txt = "".join(out)
    # 주석 제거(조건부 주석은 남긴다)
    def rep(m):
        c = m.group(0)
        if c.startswith("<!--[") or "<!--[if" in c:
            return c
        return ""
    return re.sub(r"<!--.*?-->", rep, txt, flags=re.S)


def rewrite_refs(text, table):
    for old, new in table.items():
        text = text.replace(old, new)
    return text


def main(src, out, cfg_path):
    cfg = json.load(open(cfg_path, encoding="utf-8")) if cfg_path and os.path.exists(cfg_path) else {}
    inv = load_inv(src)
    core_blocks = set(x for x in cfg.get("core_blocks", []) if isinstance(x, int))
    keep_marks = [x for x in cfg.get("core_block_marks", []) if isinstance(x, str)]          # line numbers of inline blocks kept as-is
    core_fns = cfg.get("core_fns", {})
    core_vars_cfg = cfg.get("core_vars", {})
    if isinstance(core_fns, list):
        core_fns = {"*": core_fns}
    if isinstance(core_vars_cfg, list):
        cfg["core_vars"] = {"*": core_vars_cfg}
    chunk_size = cfg.get("chunk_bytes", 260000)
    drop_blocks = set(cfg.get("drop_blocks", []))

    os.makedirs(os.path.join(out, "assets", "boot"), exist_ok=True)
    csssplit = {}
    csp = cfg.get("css_split") or os.path.join(TOOLS, "csssplit.json")
    if os.path.exists(csp):
        for t in json.load(open(csp, encoding="utf-8"))["text"]:
            csssplit[t["fp"]] = t
    core_css = []
    lazy_ext = cfg.get("lazy_ext", [])
    ext_modules = []
    for f in lazy_ext:
        fp_ = os.path.join(src, f)
        if not os.path.exists(fp_):
            print("  ! lazy_ext 없음", f)
            continue
        fns, vars_ = file_globals(fp_)
        ext_modules.append({"id": "x-" + os.path.basename(f).split("-")[0], "js": f, "css": [], "names": fns, "vars": vars_})
    ext_css = {}
    for m in ext_modules:
        base = os.path.basename(m["js"]).rsplit("-", 1)[0]
        for c in cfg.get("lazy_ext_css", []):
            if os.path.basename(c).startswith(base.split("-")[0]):
                m["css"].append(c)
    ext = {name: open(os.path.join(src, name), "rb").read() for name in os.listdir(src)
           if os.path.isfile(os.path.join(src, name)) and name.endswith(('.js', '.css'))}
    html = open(os.path.join(src, "index.html"), encoding="utf-8").read()

    core_js = []           # [(line, text)]  블록 안에서 core 로 올린 조각
    modules = []           # [{id, line, text, names}]
    repl = []              # (start, end, new_text)

    for b in inv:
        if not b["inline"] or not b["body"].strip():
            continue
        line = b["line"]
        body = b["body"]
        if line in drop_blocks:
            repl.append((b["start"], b["end"], ""))
            continue
        if line in core_blocks:
            continue                                    # 그대로 둔다
        if keep_marks and any(mk in body[:400] for mk in keep_marks):
            continue                                    # 문구로 지정한 core 블록 (줄번호가 밀려도 따라간다)
        if b["tag"] == "style":
            import hashlib
            fp = hashlib.sha1(" ".join(body.split()).encode()).hexdigest()[:16]
            t = csssplit.get(fp)
            if not t:
                continue                                  # noscript 안 등 — 그대로 둔다
            if (t.get("keep") or "").strip():
                core_css.append(f"/* ── index.html L{line} ── */\n" + t["keep"])
            drop = (t.get("drop") or "").strip()
            if drop:
                fn = f"rkb-s{line}.css"   # index.html 과 같은 깊이 — CSS 안 url(assets/…) 이 그대로 맞는다
                open(os.path.join(out, fn), "w", encoding="utf-8").write(
                    f"/* rkb-s{line} — index.html L{line} 에서 첫 화면 밖 규칙만 (v621) */\n" + drop)
                modules.append({"id": f"s{line}", "line": line, "css": [fn], "names": [], "text": ""})
            repl.append((b["start"], b["end"], "<!--rk-lazy:s" + str(line) + "-->"))
            continue
        if b["type"] and b["type"] != "text/javascript":
            # ld+json / application/json 같은 데이터 블록은 core 에 둔다(SEO·부팅 데이터)
            continue
        if not b["body"].strip():
            continue

        # ── 큰 블록: 최상위 문장 단위로 자른다 ──
        try:
            stmts = top_statements(body)
        except Exception as e:
            stmts = None
            print(f"  ! esprima 실패 L{line}: {str(e)[:80]} — 통으로 넘긴다")
        want = set(core_fns.get(str(line), [])) | set(core_fns.get("*", []))
        cv = cfg.get("core_vars") or {}
        if isinstance(cv, list):
            cv = {"*": cv}
        wantv = set(cv.get(str(line), [])) | set(cv.get("*", []))
        pieces = []          # [(text, names)]
        if stmts and (want or len(body) > chunk_size * 1.5):
            core_idx = [i for i, st in enumerate(stmts)
                        if (st[2] == "FunctionDeclaration" and st[3] in want)]
            taken = set()
            for i, st in enumerate(stmts):
                s, e, kind, name, _ = st
                if kind == "FunctionDeclaration" and name in want:
                    core_js.append(body[s:e]); taken.add(i)
                elif kind == "VariableDeclaration" and set(name.split(",")) & wantv:
                    core_js.append(body[s:e]); taken.add(i)
            rest = [i for i in range(len(stmts)) if i not in taken]
            cur, cur_len, cur_idx = [], 0, []
            for i in rest:
                s, e, kind, name, size = stmts[i]
                cur.append(body[s:e]); cur_idx.append(i); cur_len += size
                if cur_len >= chunk_size:
                    pieces.append(("\n".join(cur), cur_idx)); cur, cur_len, cur_idx = [], 0, []
            if cur:
                pieces.append(("\n".join(cur), cur_idx))
            # 이름은 문장 인덱스로 되짚어 계산
            named = []
            for text, idxs in pieces:
                named.append((text,) + globals_of(body, stmts, idxs))
            pieces = named
        else:
            if want:
                print(f"  ! L{line} core_fns 지정했지만 문장 분석 실패 — 통으로 넘긴다")
            pieces = [(body,) + globals_of_loose(body)]

        for k, (text, fns, vars_) in enumerate(pieces):
            mid = f"m{line}" + ("" if len(pieces) == 1 else chr(97 + k))
            fn = f"assets/boot/{mid}.js"
            open(os.path.join(out, fn), "w", encoding="utf-8").write(
                f"/* {mid} — index.html L{line} 에서 분리 (v621) */\n" + text)
            modules.append({"id": mid, "line": line, "js": fn, "names": fns, "vars": vars_, "text": text})
        ids = [f"m{line}" + ("" if len(pieces) == 1 else chr(97 + k)) for k in range(len(pieces))]
        repl.append((b["start"], b["end"], "<!--rk-lazy:" + ",".join(ids) + "-->"))

    # index.html 재작성 (뒤에서부터)
    new_html = html
    for s, e, t in sorted(repl, key=lambda x: -x[0]):
        new_html = new_html[:s] + t + new_html[e:]

    # 로더 + 스텁 넣기 (</head> 앞)
    modules = ext_modules + modules
    allnames, allvars = [], []
    for m in modules:
        allnames.extend(m.get("names") or [])
        allvars.extend(m.get("vars") or [])
    seen = set(); names = []
    for n in allnames:
        if n not in seen and n not in set(allvars):
            seen.add(n); names.append(n)
    vseen = set(); vnames = []
    for n in allvars:
        if n not in vseen and n not in seen:
            vseen.add(n); vnames.append(n)
    mods_js = json.dumps([{"id": m["id"], "js": m.get("js"), "css": m.get("css"), "names": m.get("names")}
                          for m in modules if m.get("js") or m.get("css")], ensure_ascii=False)
    loader = (LOADER_TPL.replace("__MODS__", mods_js)
              .replace("__STUBS__", STUB_TPL.replace("__NAMES__", json.dumps(names, ensure_ascii=False))
                       .replace("__VARNAMES__", json.dumps(vnames, ensure_ascii=False))))
    core = ("<script>\n/* v621 core — index.html 에서 core 로 남긴 조각 */\n" + "\n".join(core_js) + "\n</script>\n") if core_js else ""
    # ── 지연시킬 바깥 파일은 태그를 걷어내고 모듈로 넘긴다 ──
    for m in ext_modules:
        fname = m["js"]
        new_html = re.sub(r'<script src="' + re.escape(fname) + r'[^"]*"[^>]*></script>\n?', "", new_html)
        for c in m.get("css", []):
            new_html = re.sub(r'<link rel="stylesheet" href="' + re.escape(c) + r'[^"]*">\n?', "", new_html)

    # ── 첫 화면에 꼭 필요한 바깥 파일은 한 파일로 묶는다(요청 수↓ · gzip 헤더 공유) ──
    def bundle(pattern_css, pattern_js):
        nonlocal new_html
        # CSS
        links = list(re.finditer(r'<link rel="stylesheet" href="(assets/[^"?]+)[^"]*">\n?', new_html))
        if len(links) > 1:
            parts, first = [], None
            for m in links:
                f = m.group(1)
                if first is None:
                    first = m
                parts.append(f"/* ── {f} ── */\n" + open(os.path.join(src, f), encoding="utf-8").read())
            open(os.path.join(out, "assets", "rkb-eager.css"), "w", encoding="utf-8").write("\n".join(parts))
            tag = '<link rel="stylesheet" href="assets/rkb-eager.css">'
            for m in reversed(links):
                new_html = new_html[:m.start()] + (tag if m is first else "") + new_html[m.end():]
        # JS
        scripts = list(re.finditer(r'<script src="(assets/[^"?]+)[^"]*"\s*(defer)?\s*></script>\n?', new_html))
        if len(scripts) > 1:
            parts, first = [], None
            for m in scripts:
                f = m.group(1)
                if first is None:
                    first = m
                parts.append(f"/* ── {f} ── */\n" + open(os.path.join(src, f), encoding="utf-8").read())
            open(os.path.join(out, "assets", "rkb-eager.js"), "w", encoding="utf-8").write("\n".join(parts))
            tag = '<script src="assets/rkb-eager.js" defer></script>'
            for m in reversed(scripts):
                new_html = new_html[:m.start()] + (tag if m is first else "") + new_html[m.end():]
        return len(links), len(scripts)

    nb_css, nb_js = bundle("", "")

    # ── 첫 화면 밖 미디어는 게으르게(파서가 곧바로 받아 대역폭을 잡아먹지 않게) ──
    new_html, nmedia = lazymedia.patch(new_html)

    # ── 숨은 큰 시트의 안쪽은 파일로 빼 두고, 첫 화면 뒤에 채운다 ──
    if cfg.get("extract_sheets", True):
        new_html, nsheet, nbytes = extract_hidden_markup(new_html, out, keep=set(cfg.get("keep_sheets", [])))
        print(f"  숨은 시트 {nsheet}개 안쪽 분리 {nbytes/1024:.0f}KB")

    # ── script/style 밖 HTML 주석은 걷어 낸다 ──
    if cfg.get("strip_comments", True):
        before_len = len(new_html)
        new_html = strip_html_comments(new_html, [])
        print(f"  HTML 주석 정리 {before_len/1024:.0f}KB → {len(new_html)/1024:.0f}KB")

    # ── 이미지: 표시 크기에 맞춰 줄이고 WebP 로(참조 이름도 함께 바꾼다) ──
    img_table = optimize_images(src, out) if cfg.get("optimize_images", True) else {}

    # ── favicon 은 376KB 원본 대신 작은 아이콘으로(첫 화면과 무관) ──
    try:
        from PIL import Image
        fp = os.path.join(out, "assets", "favicon-64.png")
        if not os.path.exists(fp):
            im = Image.open(os.path.join(out, "assets", "logo.png")).convert("RGBA")
            im.resize((64, 64), Image.LANCZOS).save(fp, optimize=True)
    except Exception as e:
        print("  ! favicon 생성 실패", e)
    new_html = new_html.replace('<link rel="icon" type="image/png" href="assets/logo.png">',
                                '<link rel="icon" type="image/png" href="assets/favicon-64.png">')

    if core_css:
        # 첫 화면 CSS 는 파일 하나 더 받지 않게 그대로 머리에 인라인으로 넣는다(원래도 인라인이었다)
        core = "<style>\n/* v621 core — 첫 화면에 실제로 쓰이는 규칙만 */\n" + "\n".join(core_css) + "\n</style>\n" + core
    new_html = new_html.replace("</head>", core + "<script>" + loader + "</script>\n</head>", 1)

    open(os.path.join(out, "index.html"), "w", encoding="utf-8").write(rewrite_refs(new_html, img_table))
    if img_table:
        for m in modules:
            for k in ("js",):
                f = m.get(k)
                if not f:
                    continue
                p2 = os.path.join(out, f)
                if os.path.exists(p2):
                    t = open(p2, encoding="utf-8").read()
                    t2 = rewrite_refs(t, img_table)
                    if t2 != t:
                        open(p2, "w", encoding="utf-8").write(t2)
        for f in ("assets/rkb-eager.js", "assets/rkb-eager.css"):
            p2 = os.path.join(out, f)
            if os.path.exists(p2):
                t = open(p2, encoding="utf-8").read()
                open(p2, "w", encoding="utf-8").write(rewrite_refs(t, img_table))
        for f in os.listdir(out):
            if f.startswith("rkb-") and f.endswith(".css"):
                p2 = os.path.join(out, f)
                t = open(p2, encoding="utf-8").read()
                t2 = rewrite_refs(t, img_table)
                if t2 != t:
                    open(p2, "w", encoding="utf-8").write(t2)
        print("  이미지 최적화", len(img_table), "종:", list(img_table.values())[:4])
    # ── 서비스 워커: 새 파일들도 오프라인 캐시 목록에 넣고 CACHE 판을 올린다 ──
    swp = os.path.join(out, "sw.js")
    if os.path.exists(swp) and cfg.get("sw_cache"):
        sw = open(swp, encoding="utf-8").read()
        added = []
        for root, dirs, files in os.walk(os.path.join(out, "assets")):
            if "/opt" in root or True:
                pass
        for rel in sorted(os.listdir(os.path.join(out, "assets", "boot", "h"))) if os.path.isdir(os.path.join(out, "assets", "boot", "h")) else []:
            added.append("./assets/boot/h/" + rel)
        for m in modules:
            if m.get("js"):
                added.append("./" + m["js"])
            for c in (m.get("css") or []):
                added.append("./" + c)
        for f in ("rkb-eager.css", "rkb-eager.js"):
            if os.path.exists(os.path.join(out, "assets", f)):
                added.append("./assets/" + f)
        if os.path.isdir(os.path.join(out, "assets", "opt")):
            for rel in sorted(os.listdir(os.path.join(out, "assets", "opt"))):
                added.append("./assets/opt/" + rel)
        m = re.search(r"var CORE = \[(.*?)\];", sw, re.S)
        if m and added:
            existing = m.group(1)
            newbits = ",".join("'" + a + "'" for a in added if "'" + a + "'" not in existing)
            if newbits:
                sw = sw.replace(m.group(0), "var CORE = [" + existing.rstrip().rstrip(",") + "," + newbits + "];", 1)
        sw = re.sub(r"var CACHE = '[^']*';", f"var CACHE = '{cfg['sw_cache']}';", sw, count=1)
        open(swp, "w", encoding="utf-8").write(sw)
        print(f"  sw.js CACHE={cfg['sw_cache']} · 캐시 목록 +{len(added)}")

    json.dump({"modules": modules, "names": names}, open(os.path.join(out, "assets", "boot", "manifest.json"), "w"),
              ensure_ascii=False, indent=1)
    js_bytes = sum(os.path.getsize(os.path.join(out, m["js"])) for m in modules if m.get("js"))
    css_bytes = sum(os.path.getsize(os.path.join(out, m["css"][0])) for m in modules if m.get("css"))
    print(f"index.html {len(new_html.encode())/1024:.0f}KB (원본 {len(html.encode())/1024:.0f}KB) · "
          f"모듈 {len([m for m in modules if m.get('js')])}개 {js_bytes/1024:.0f}KB · css모듈 {len([m for m in modules if m.get('css')])}개 {css_bytes/1024:.0f}KB · "
          f"core로 올린 조각 {len(core_js)}개, 함수 스텁 {len(names)}개, 값 스텁 {len(vnames)}개, 게으른 미디어 {nmedia}개, 묶은 css {nb_css}·js {nb_js}")


def globals_of_loose(body):
    """esprima 로 못 자른 블록용 — 정규식으로 대략 나눈다(함수 모양 / 값)."""
    fns = set(re.findall(r"^function\s+([A-Za-z_$][\w$]*)\s*\(", body, re.M))
    fns |= set(re.findall(r"^window\.([A-Za-z_$][\w$]*)\s*=\s*function", body, re.M))
    vars_ = set(re.findall(r"^var\s+([A-Za-z_$][\w$]*)\s*=", body, re.M))
    vars_ |= set(re.findall(r"^window\.([A-Za-z_$][\w$]*)\s*=\s*(?!function)", body, re.M))
    return sorted(fns), sorted(vars_ - fns)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None)

import os, time, json
ENV={**os.environ,"LD_LIBRARY_PATH":"/workspace/.local/chromelibs","PLAYWRIGHT_BROWSERS_PATH":"/workspace/.cache/ms-playwright"}
from playwright.sync_api import sync_playwright
BASE="https://rekka24h.kr/rekka-24h/"; CB=int(time.time())
JS = r"""() => {
  function R(el){ if(!el) return null; var r=el.getBoundingClientRect(); return [Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)]; }
  function chain(el){ var a=[]; while(el&&a.length<5){ a.push(el.tagName+(el.id?'#'+el.id:'')+(el.className?'.'+String(el.className).split(' ')[0]:'')); el=el.parentElement; } return a.join('<'); }
  var out={cells:[], ttl:R(document.querySelector('.rkla-live-ttl'))};
  document.querySelectorAll('.rkux-cell').forEach(function(c,i){
    var hd=c.querySelector('.rkux-cell-hd'), b=hd&&hd.querySelector('b');
    var cs=hd?getComputedStyle(hd):null;
    var pc=c.getBoundingClientRect();
    out.cells.push({i:i, txt:b?b.textContent:null, cell:R(c), hd:R(hd),
      vis: c.checkVisibility?c.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}):null,
      disp: cs&&cs.display, op: cs&&cs.opacity, pe: cs&&cs.pointerEvents,
      parent: chain(c)});
  });
  var t=document.querySelector('.rkla-live-ttl');
  var tr=t.getBoundingClientRect();
  var x=Math.round(tr.left+40), y=Math.round(tr.top+tr.height/2);
  var top=document.elementFromPoint(x,y);
  out.hit={x:x,y:y,el:top?(top.tagName+'.'+String(top.className||'').split(' ')[0]):null, chain:top?chain(top):null};
  out.scanned=window.rkInspector.scan().items.filter(function(i){return i.type==='overlap';}).map(function(i){return i.sel+' | '+i.label+' | '+i.rect;});
  out.grid=R(document.getElementById('rkux-grid'));
  out.hd=R(document.querySelector('.rkla-live-hd'));
  return out;
}"""
with sync_playwright() as p:
    br=p.chromium.launch(env=ENV,args=["--no-sandbox"])
    ctx=br.new_context(viewport={"width":1280,"height":800},device_scale_factor=2,locale="ko-KR")
    ctx.route("**/rekka-ai-proxy.mokis6440.workers.dev/**", lambda r: r.abort() if r.request.method=="POST" else r.continue_())
    pg=ctx.new_page()
    pg.goto(BASE+"?v=791d&cb=%d"%CB, wait_until="domcontentloaded", timeout=120000)
    pg.wait_for_timeout(10000)
    pg.evaluate("""() => { var d=document.getElementById('rk-perm'); if(d&&d.parentNode) d.parentNode.removeChild(d);
                           ['rk-boot-veil','rk791-insp'].forEach(function(i){var x=document.getElementById(i); if(x&&x.parentNode) x.parentNode.removeChild(x);}); }""")
    pg.evaluate("() => window.rklaSetStyle('fan')")
    pg.wait_for_timeout(2500)
    print(json.dumps(pg.evaluate(JS), ensure_ascii=False, indent=1))
    br.close()

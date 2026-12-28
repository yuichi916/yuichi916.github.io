# 6本を自動操作（#test）で最後まで通す。エラー・404・止まりを数える。
import os as _o
ROOT=_o.path.dirname(_o.path.abspath(__file__)).replace('\\','/')
SITE=_o.path.dirname(_o.path.dirname(ROOT))
import sys,time
from playwright.sync_api import sync_playwright
P={'case00':'seikai-00.html','case02':'seikai-02.html','case03':'seikai-03.html','case04':'seikai-04.html','case01_3':'seikai-01-3.html','final':'seikai-final.html'}
w=sys.argv[1:] or list(P)
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True)
    for c in w:
        x=b.new_context(viewport={'width':1280,'height':720}); g=x.new_page(); err=[]; bad=[]
        g.on('pageerror',lambda e:err.append(str(e)[:200])); g.on('console',lambda m:err.append(m.text[:200]) if m.type=='error' else None)
        g.on('response',lambda r:bad.append(r.url.split('/assets/')[-1]) if r.status>=400 else None)
        g.goto(f'http://127.0.0.1:8137/{P[c]}#test'); g.wait_for_timeout(500)
        g.evaluate("()=>{const e=document.querySelector('#title button, #start, .start');if(e)e.click()}")
        last=None; still=0; t=time.time()
        while time.time()-t<240:
            g.wait_for_timeout(400); s=g.evaluate("()=>window.SAGA?JSON.stringify(typeof SAGA.state==='function'?SAGA.state():SAGA.state):null")
            fin=g.evaluate("()=>!!document.querySelector('#card.fin')||/fin/.test(document.querySelector('#card')?.className||'')")
            clr=g.evaluate("()=>{const k=Object.keys(localStorage).find(k=>/seikai_saga_(case|final)/.test(k));return k?JSON.parse(localStorage[k]).clear:null}")
            if clr and fin: break
            still=still+1 if s==last else 0; last=s
            if still>15: break
        print(c,'完走' if clr else '止まった',s,round(time.time()-t),'秒 err',len(err),err[:4],'404',sorted(set(bad))[:6]); x.close()
    b.close()

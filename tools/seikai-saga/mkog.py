# 表紙の画面から、共有用の絵（1200x630）を作る
import os as _o
ROOT=_o.path.dirname(_o.path.abspath(__file__)).replace('\\','/')
SITE=_o.path.dirname(_o.path.dirname(ROOT))
from playwright.sync_api import sync_playwright
import sys
P={'case00':'seikai-00.html','case02':'seikai-02.html','case03':'seikai-03.html','case04':'seikai-04.html','case01_3':'seikai-01-3.html','final':'seikai-final.html'}
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=['--use-gl=swiftshader'])
    for c in (sys.argv[1:] or P):
        g=b.new_context(viewport={'width':1200,'height':630},device_scale_factor=1).new_page(); g.goto(f'http://127.0.0.1:8137/{P[c]}'); g.wait_for_timeout(1500)
        g.add_style_tag(content='#title .tb,#menu{display:none!important}#title{justify-content:center!important;padding:0 90px!important}#title .tt h1{font-size:84px!important}#title .tt small{font-size:26px!important}#title .tt p{font-size:27px!important}')
        g.wait_for_timeout(1500); g.screenshot(path=SITE+f'/assets/seikai/saga/og-{c}.jpg',type='jpeg',quality=88); print(c)
    b.close()

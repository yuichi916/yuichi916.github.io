# llama-server の起動のしかたごとに、別の Origin のページから何ができるかを、本物のブラウザ（Chrome）で確かめる。
#   python verify_cors.py <名札> <鍵のファイル または -> <llama-server のログ>
# 試作ページ（127.0.0.1:8790）と llama-server（127.0.0.1:8083、--log-file でログを残す）を先に立てておく
# 確かめること
#   1. 別のページの text/plain の POST（プリフライトなしで飛ぶ要求）を、サーバーが計算するか（ログに新しい仕事が出るか）
#   2. 別のページが JSON の POST の答えを読めるか（鍵なし・鍵あり）
#   3. 別のページが /slots を読めるか
#   4. 試作ページ（127.0.0.1:8790）から、鍵ありで使えるか
import asyncio, sys, pathlib, subprocess, re, time
from playwright.async_api import async_playwright

LABEL, KEYFILE, LOG = sys.argv[1], sys.argv[2], pathlib.Path(sys.argv[3])
KEY = '' if KEYFILE == '-' else pathlib.Path(KEYFILE).read_text().strip()
EVIL_DIR = str(pathlib.Path(__file__).resolve().parent / 'othersite')   # 別の Origin（127.0.0.1:8791）に置くだけのページ

def tasks():
    return len(re.findall(r'launch_slot_', LOG.read_text(encoding='utf-8', errors='ignore')))

async def demo_note(pg, key):
    await pg.goto('http://127.0.0.1:8790/_dev/fuseru-llm/index.html?nofx=1', wait_until='networkidle')
    await pg.fill('#llm-key', key)
    await pg.fill('#src', '昨日、斎藤と話した。森と林も呼ぶ。')
    await pg.dispatch_event('#src', 'input')
    await pg.click('#btn-llm')
    for _ in range(240):
        t = await pg.inner_text('#llm-note')
        if '足しました' in t or 'つながりません' in t or '見つかりません' in t: return t
        await pg.wait_for_timeout(500)
    return 'timeout'

async def main():
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8791', '--bind', '127.0.0.1'], cwd=EVIL_DIR,
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    out = {'label': LABEL}
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(channel='chrome')
            ev = await b.new_page()
            await ev.wait_for_timeout(500)
            await ev.goto('http://127.0.0.1:8791/index.html')
            # 1. text/plain の POST（答えは読めないが、サーバーまで届くか）
            n0 = tasks()
            await ev.evaluate("""() => fetch('http://127.0.0.1:8083/v1/chat/completions', {method:'POST', mode:'no-cors',
                headers:{'content-type':'text/plain'}, body: JSON.stringify({messages:[{role:'user',content:'1+1は？'}], max_tokens:5})})
                .then(() => 'sent', e => 'error ' + e.message)""")
            await ev.wait_for_timeout(4000)
            out['simple_post_computed'] = tasks() > n0
            # 2・3. 答えと /slots を読めるか
            res = await ev.evaluate("""async (key) => {
              const o = {}; const body = JSON.stringify({messages:[{role:'user',content:'1+1は？'}], max_tokens:5});
              const read = async (name, url, opt) => { try { const r = await fetch(url, opt); const t = await r.text(); o[name] = 'read ' + r.status + ' ' + t.slice(0, 40); }
                                                       catch (e) { o[name] = 'blocked: ' + e.message; } };
              await read('json_no_key', 'http://127.0.0.1:8083/v1/chat/completions', {method:'POST', headers:{'content-type':'application/json'}, body});
              if (key) await read('json_with_key', 'http://127.0.0.1:8083/v1/chat/completions', {method:'POST', headers:{'content-type':'application/json', authorization:'Bearer ' + key}, body});
              await read('slots', 'http://127.0.0.1:8083/slots', {});
              return o; }""", KEY)
            out.update(res)
            # 4. 試作ページ
            pg = await b.new_page()
            out['demo_with_key'] = await demo_note(pg, KEY)
            if KEY: out['demo_without_key'] = await demo_note(pg, '')
            await b.close()
    finally:
        srv.terminate()
    for k, v in out.items(): print(f'{k:22}: {v}')

asyncio.run(main())

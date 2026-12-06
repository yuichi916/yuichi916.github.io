# 試作ページ（_dev/fuseru-llm/、リポジトリの一番上を 127.0.0.1:8790 で配信）で、ルールだけの状態と、手元のLLMで人名を足した状態を撮る。
#   python shoot_demo.py <出力フォルダ> [鍵のファイル]
import asyncio, sys, pathlib
from playwright.async_api import async_playwright

OUT = pathlib.Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True)
KEY = pathlib.Path(sys.argv[2]).read_text().strip() if len(sys.argv) > 2 else ''
TEXT = """12/3 定例メモ（社内）
参加：営業 田中、経理 小松ひなた、デザイン KAITO MIYAZAWA

・先週の件は、斎藤が先方の部長と話して決着した
・見積は前回と同じ条件。小松が今週中に送る
・宮沢さんから修正案。ロゴの色を少し暗くしたいとのこと
・次回は12/10。森と林も呼ぶ

連絡先：090-0000-1234（田中）"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(channel='chrome')
        pg = await b.new_page(viewport={'width': 900, 'height': 1000}, device_scale_factor=2)
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
        await pg.goto('http://127.0.0.1:8790/_dev/fuseru-llm/index.html?nofx=1', wait_until='networkidle')
        await pg.fill('#llm-key', KEY)
        await pg.fill('#src', TEXT)
        await pg.dispatch_event('#src', 'input')
        await pg.wait_for_timeout(500)
        step2 = pg.locator('#step2')
        await step2.screenshot(path=str(OUT / 'demo_rule_only.png'))
        before = await pg.eval_on_selector('#out', 'e => e.value')
        await pg.click('#btn-llm')
        # ページのCSPが文字列のevalを止めるので、wait_for_function ではなく外から見に行く
        for _ in range(1200):   # 読み込み直後の1件目は数十秒かかることがある
            t = await pg.inner_text('#llm-note')
            if '足しました' in t or 'つながりません' in t or '見つかりません' in t: break
            await pg.wait_for_timeout(500)
        await pg.wait_for_timeout(400)
        note = await pg.inner_text('#llm-note')
        await step2.screenshot(path=str(OUT / 'demo_with_llm.png'))
        after = await pg.eval_on_selector('#out', 'e => e.value')
        await pg.locator('#step3').screenshot(path=str(OUT / 'demo_out.png'))
        (OUT / 'demo_text.txt').write_text('--- before\n' + before + '\n--- after\n' + after + '\n--- note\n' + note, encoding='utf-8')
        print('note', note); print('errors', errs)
        await b.close()

asyncio.run(main())

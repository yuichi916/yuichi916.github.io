# ツナラベ！ M3「Playgama の仕上げ」の通しの確認（実画面・Python Playwright、channel="chrome"）。
# 使い方: python _dev/tsunagu-naraberu/serve.py & python _dev/tsunagu-naraberu/e2e_m3.py <出力の場所> [名前の絞り込み]
# 確かめること:
#  esc_free  Esc を使わない（要件 1.5.2）: 試合中 P で止まり P で戻る・一時停止で Backspace は「つづける」・メニューで Backspace は戻る・
#            割り当て待ちで Backspace は取り消し・Escape を押しても何も変わらない
import json
import os
import sys
import time
import traceback

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from e2e_m2a import BASE, new_page  # noqa: E402

OUT = sys.argv[1] if len(sys.argv) > 1 and sys.argv[1] else 'e2e_m3_out'
ONLY = sys.argv[2] if len(sys.argv) > 2 else ''
PC = ('pc', 1280, 720, False)


def report(key):
    return {'key': key, 'fails': [], 'notes': [], 'shots': []}


def finish(rep, pg, errs, out):
    real = [e for e in errs if 'favicon' not in e]
    if real:
        rep['fails'].append(f'console errors: {real[:5]}')
    if rep['fails']:
        try:
            pg.screenshot(path=os.path.join(out, f"{rep['key']}_zz_fail.png"))
        except Exception:  # noqa: BLE001
            pass


def screen(pg):
    return pg.evaluate('window.__tn.screen')


def run_esc_free(browser, out):
    rep = report('esc_free')
    fail = rep['fails'].append
    ctx, pg, errs = new_page(browser, PC)
    try:
        pg.goto(f'{BASE}?lang=ja')
        pg.wait_for_function('window.__tn && window.__tn.screen === "heroPick"', timeout=15000)
        # 試合: P で止まる・P で戻る・Escape は何もしない・一時停止中の Backspace は「つづける」
        pg.evaluate("window.__tn.settings.mode = 'cpu'; window.__tn.startMatch()")
        pg.wait_for_function('window.__tn.screen === "play" && window.__tn.match && window.__tn.match.frame > 10', timeout=10000)
        pg.keyboard.press('p')
        pg.wait_for_function('window.__tn.screen === "pause"', timeout=3000)
        pg.keyboard.press('p')
        pg.wait_for_function('window.__tn.screen === "play"', timeout=3000)
        pg.keyboard.press('Escape')
        pg.wait_for_timeout(500)
        if screen(pg) != 'play':
            fail(f'Escape changed the screen during a match: {screen(pg)}')
        pg.keyboard.press('p')
        pg.wait_for_function('window.__tn.screen === "pause"', timeout=3000)
        pg.keyboard.press('Escape')
        pg.wait_for_timeout(400)
        if screen(pg) != 'pause':
            fail(f'Escape changed the pause screen: {screen(pg)}')
        pg.keyboard.press('Backspace')
        pg.wait_for_function('window.__tn.screen === "play"', timeout=3000)
        # メニュー: Backspace で戻る・Escape は何もしない
        pg.evaluate("window.__tn.openScreen('menu')")
        pg.wait_for_function('window.__tn.screen === "menu"', timeout=3000)
        pg.click('[data-menu="options"]')
        pg.wait_for_function('window.__tn.screen === "options"', timeout=3000)
        pg.keyboard.press('Escape')
        pg.wait_for_timeout(400)
        if screen(pg) != 'options':
            fail(f'Escape left the options screen: {screen(pg)}')
        pg.keyboard.press('Backspace')
        pg.wait_for_function('window.__tn.screen === "menu"', timeout=3000)
        # 割り当て待ち: Backspace で取り消し（割り当ては変わらない）
        pg.click('[data-menu="options"]')
        pg.wait_for_function('window.__tn.screen === "options"', timeout=3000)
        pg.click('#btnOptCtrl')
        pg.wait_for_function('window.__tn.screen === "controls"', timeout=3000)
        before = pg.evaluate('JSON.stringify(window.__tn.settings.keys)')
        pg.click('[data-bind]')
        pg.wait_for_selector('[data-bind].wait', timeout=3000)
        pg.keyboard.press('Backspace')
        pg.wait_for_timeout(300)
        after = pg.evaluate('JSON.stringify(window.__tn.settings.keys)')
        waiting = pg.evaluate("!!document.querySelector('[data-bind].wait')")
        if before != after:
            fail('Backspace was bound as a key instead of cancelling')
        if waiting:
            fail('still waiting for a key after Backspace')
        if screen(pg) != 'controls':
            fail(f'Backspace while waiting left the controls screen: {screen(pg)}')
    except Exception as e:  # noqa: BLE001
        fail('exception: ' + ''.join(traceback.format_exception_only(type(e), e)).strip()[:400])
    finish(rep, pg, errs, out)
    ctx.close()
    return rep


ICON_JS = r"""
(sel) => [...document.querySelectorAll(sel)].map(b => {
  const s = b.querySelector('svg'); const r = s ? s.getBoundingClientRect() : null;
  return { id: b.id || b.dataset.pad || b.dataset.menu, icon: b.dataset.icon || null, svg: !!s, w: r ? Math.round(r.width) : 0, label: b.getAttribute('aria-label'), text: b.textContent.trim() };
})
"""


# ボタンのアイコンは SVG（要件 4.3.2）: 上の 3 つ・メニューの設定の歯車・スマホのパッド 6 つ。音のボタンは押すと絵と名前が変わる
def run_icons(browser, out):
    rep = report('icons')
    fail = rep['fails'].append
    ctx, pg, errs = new_page(browser, PC)
    try:
        pg.goto(f'{BASE}?lang=en')
        pg.wait_for_function('window.__tn && window.__tn.screen === "heroPick"', timeout=15000)
        bar = pg.evaluate(ICON_JS, '.bar .tools button')
        rep['notes'].append(str([(b['id'], b['icon'], b['w']) for b in bar]))
        for b in bar:
            if not b['svg'] or b['w'] < 14 or b['text'] or not b['label']:
                fail(f'bar button {b}')
        m0 = pg.evaluate("(() => { const b = document.getElementById('btnMute'); return [b.dataset.icon, b.getAttribute('aria-label')]; })()")
        pg.click('#btnMute')
        m1 = pg.evaluate("(() => { const b = document.getElementById('btnMute'); return [b.dataset.icon, b.getAttribute('aria-label')]; })()")
        if m0 == m1 or m1[0] != 'soundOff':
            fail(f'mute button did not switch: {m0} -> {m1}')
        pg.click('#btnMute')
        pg.evaluate("window.__tn.openScreen('menu')")
        pg.wait_for_function('window.__tn.screen === "menu"', timeout=3000)
        gear = pg.evaluate("(() => { const s = document.querySelector('[data-menu=\"options\"] svg'); return s ? Math.round(s.getBoundingClientRect().width) : 0; })()")
        if gear < 14:
            fail(f'no gear icon on the options menu ({gear})')
        pads = pg.evaluate(ICON_JS, '#padT button')
        if len(pads) != 6 or any(not b['svg'] or b['text'] for b in pads):
            fail(f'pad buttons {pads}')
    except Exception as e:  # noqa: BLE001
        fail('exception: ' + ''.join(traceback.format_exception_only(type(e), e)).strip()[:400])
    finish(rep, pg, errs, out)
    ctx.close()
    return rep


LINKS_JS = r"""
() => [...document.querySelectorAll('a[href]')].filter(a => {
  const r = a.getBoundingClientRect(); const st = getComputedStyle(a);
  return r.width > 0 && r.height > 0 && st.visibility !== 'hidden' && !a.closest('[hidden]');
}).map(a => a.getAttribute('href'))
"""


def visible_links(pg):
    return pg.evaluate(LINKS_JS)


# 場が外のリンクを許さない（Bridge の isExternalLinksAllowed=false）→ どの画面にも押せるリンクが見えない（要件 1.2.6）。
# サイトでは題名の TOP と結果の NEXT が見える。Bridge の場は許す場（?pglinks=1）でも隠す
def run_nolinks(browser, out):
    rep = report('nolinks')
    fail = rep['fails'].append
    # Bridge の場では外のリンクを許す場でも隠す（サイトの相対の住所は zip の中に行き先が無い）
    for query, want in [('?pgmock=1&lang=ja', False), ('?pgmock=1&pglinks=1&lang=ja', False), ('?lang=ja', True)]:
        ctx, pg, errs = new_page(browser, PC)
        seen = {}
        try:
            pg.goto(BASE + query)
            pg.wait_for_function('window.__tn && window.__tn.screen === "heroPick"', timeout=15000)
            seen['heroPick'] = visible_links(pg)
            pg.evaluate("window.__tn.openScreen('menu')")
            pg.wait_for_function('window.__tn.screen === "menu"', timeout=3000)
            seen['menu'] = visible_links(pg)
            pg.click('#btnHelp')
            pg.wait_for_timeout(300)
            seen['help'] = visible_links(pg)
            pg.evaluate("document.getElementById('help').classList.remove('on')")
            pg.evaluate("window.__tn.settings.mode = 'cpu'; window.__tn.startMatch()")
            pg.wait_for_function('window.__tn.screen === "play" && window.__tn.match && window.__tn.match.frame > 5', timeout=10000)
            pg.evaluate("window.__tn.autopilot(true)")
            pg.evaluate("() => { for (let i = 0; i < 600 && window.__tn.match && !window.__tn.match.result; i++) window.__tn.advance(60); }")
            pg.wait_for_function('window.__tn.screen === "result"', timeout=8000)
            pg.wait_for_timeout(400)
            seen['result'] = visible_links(pg)
            total = sum(len(v) for v in seen.values())
            rep['notes'].append(f"{query}: {total} links")
            if not want and total:
                fail(f'{query}: links visible where the platform forbids them: {seen}')
            if want and not (seen['heroPick'] and seen['result']):
                fail(f'{query}: TOP or NEXT link missing where links are allowed: {seen}')
        except Exception as e:  # noqa: BLE001
            fail(f'{query}: exception: ' + ''.join(traceback.format_exception_only(type(e), e)).strip()[:400])
        finish(rep, pg, errs, out)
        ctx.close()
    return rep


# 英語の題名は英字のロゴ（申請の題名「Tsunarabe!」と合わせる：要件 3.5.1）。日本語はカタカナのロゴ
def run_logo_en(browser, out):
    rep = report('logo_en')
    fail = rep['fails'].append
    for lang, want in [('en', 'logo_en.webp'), ('ja', 'logo.webp')]:
        ctx, pg, errs = new_page(browser, PC)
        try:
            pg.goto(f'{BASE}?lang={lang}')
            pg.wait_for_function('window.__tn && window.__tn.screen === "heroPick"', timeout=15000)
            pg.evaluate("window.__tn.openScreen('title')")
            pg.wait_for_function('window.__tn.screen === "title"', timeout=3000)
            pg.wait_for_function("document.querySelector('.logoimg').complete", timeout=5000)
            img = pg.evaluate("(() => { const i = document.querySelector('.logoimg'); return { src: i.getAttribute('src'), w: i.naturalWidth, shown: Math.round(i.getBoundingClientRect().width) }; })()")
            rep['notes'].append(f'{lang}: {img}')
            if not img['src'].endswith(want) or img['w'] <= 0 or img['shown'] < 200:
                fail(f'{lang}: title logo {img}, want {want}')
            if lang == 'en':
                pg.screenshot(path=os.path.join(out, 'logo_en_title.png'))
        except Exception as e:  # noqa: BLE001
            fail(f'{lang}: exception: ' + ''.join(traceback.format_exception_only(type(e), e)).strip()[:400])
        finish(rep, pg, errs, out)
        ctx.close()
    return rep


TM_JS = r"""
() => { const re = /ぷよぷよ|パネルでポン|セガ|任天堂|puyo|panel de pon|sega|nintendo/i;
  const html = document.documentElement.innerHTML.replace(/<noscript>[\s\S]*?<\/noscript>/g, '').replace(/<script[\s\S]*?<\/script>/g, '').replace(/<meta[^>]*>/g, '');
  const m = html.match(re); return m ? html.slice(Math.max(0, m.index - 60), m.index + 40) : ''; }
"""


# Playgama（Bridge の場）では、画面のどこにもほかのゲームの名前が出ない（要件 4.2.3）。サイトでは「ぷよぷよ風」が出る
def run_pg_text(browser, out):
    rep = report('pg_text')
    fail = rep['fails'].append
    for query, want_tm in [('?pgmock=1&pglang=ja', False), ('?lang=ja', True)]:
        ctx, pg, errs = new_page(browser, PC)
        try:
            pg.goto(BASE + query)
            pg.wait_for_function('window.__tn && window.__tn.screen === "heroPick"', timeout=15000)
            pg.evaluate("window.__tn.openScreen('title')")
            pg.wait_for_function('window.__tn.screen === "title"', timeout=3000)
            hit = pg.evaluate(TM_JS)
            lead = pg.evaluate("document.querySelector('#title .lead').textContent")
            rep['notes'].append(f'{query}: lead={lead[:30]!r} hit={hit[:40]!r}')
            if not want_tm and hit:
                fail(f'{query}: trademark name in the page: {hit!r}')
            if want_tm and 'ぷよぷよ風' not in lead:
                fail(f'{query}: site lost its lead text: {lead!r}')
        except Exception as e:  # noqa: BLE001
            fail(f'{query}: exception: ' + ''.join(traceback.format_exception_only(type(e), e)).strip()[:400])
        finish(rep, pg, errs, out)
        ctx.close()
    return rep


SCENARIOS = [('esc_free', run_esc_free), ('icons', run_icons), ('nolinks', run_nolinks), ('logo_en', run_logo_en),
             ('pg_text', run_pg_text)]


def main():
    os.makedirs(OUT, exist_ok=True)
    reports = []
    with sync_playwright() as p:
        browser = p.chromium.launch(channel='chrome', headless=True)
        for key, fn in SCENARIOS:
            if ONLY and ONLY not in key:
                continue
            t0 = time.time()
            rep = fn(browser, OUT)
            rep['sec'] = round(time.time() - t0, 1)
            reports.append(rep)
            print(f"{key}: {'PASS' if not rep['fails'] else 'FAIL'} ({rep['sec']}s) {rep['notes']}", flush=True)
            for f in rep['fails']:
                print('   - ' + f, flush=True)
        browser.close()
    with open(os.path.join(OUT, 'report.json'), 'w', encoding='utf-8') as f:
        json.dump(reports, f, ensure_ascii=False, indent=1)
    bad = [r for r in reports if r['fails']]
    print('ALL PASS' if not bad and reports else f'FAILED: {[r["key"] for r in bad]}', flush=True)
    sys.exit(0 if not bad and reports else 1)


if __name__ == '__main__':
    main()

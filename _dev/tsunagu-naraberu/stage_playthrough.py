# ツナラベ！ 書き出した Playgama 用の版（stage）を、Bridge の場（CDN の Bridge が手元で使うまね役）で通しで遊ぶ。
# ※ 2026-11-26 物語を「あと十二段」（24 話）に作り直したので、旧物語の 10 話の並びを前提にしたこの通しは通らない。書き出した版の通しは e2e_s1.py <出力> http://127.0.0.1:<port>/index.html route が引き継いだ。
# 使い方: python _dev/tsunagu-naraberu/serve.py 8862 E:\tmp\tsunarabe_pg\stage  と  python _dev/tsunagu-naraberu/stage_playthrough.py <出力> [base]
# 組み合わせ: PC 1280x720・スマホ 390x844（タッチ）× 言語 en-US / ja-JP（Bridge の言語はブラウザの言語）。
# 各組で、ひなた → りん の順に 3 話＋終章 2 戦ずつ（結末の会話まで。りんのあとは本当の結末）。会話は本物のクリック、遊び方の課題は __tn.finishTut()（課題は e2e_m2a が本物の操作で確かめる）、
# 試合は自分の側を CPU（__tn.autopilot）にして決着まで進め、結果の画面は本物のクリックで「つぎへ」。
# 確かめること: コンソールのエラー 0・止まり（同じ画面のまま 25 秒）0・画面ごとの字の重なりと外へのはみ出し（layout_sweep と同じ検査）・
#   英語で日本語の字が出ない・広告の区切りが呼ばれても先へ進む・結末のあと主人公を選ぶ画面に戻り、その主人公に「クリア」が付く
import json
import os
import re
import sys
import time
import traceback

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from layout_sweep import CHECK_JS  # noqa: E402

OUT = sys.argv[1] if len(sys.argv) > 1 and sys.argv[1] else 'playthrough_out'
BASE = sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] else 'http://127.0.0.1:8862/index.html'
JP = re.compile(r'[\u3040-\u30ff\u4e00-\u9fff]')
COMBOS = [('pc', 1280, 720, False, 'en-US'), ('pc', 1280, 720, False, 'ja-JP'), ('phone', 390, 844, True, 'en-US'), ('phone', 390, 844, True, 'ja-JP')]
JP_TEXT_JS = r"""
() => { const out = [];
  const shown = el => { for (let e = el; e && e !== document.body; e = e.parentElement) { if (e.hidden) return false; const st = getComputedStyle(e);
    if (st.display === 'none' || st.visibility === 'hidden' || +st.opacity < 0.05) return false; if (e.classList.contains('overlay') && !e.classList.contains('on')) return false; } return true; };
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) { const t = n.nodeValue.trim(); if (t && /[\u3040-\u30ff\u4e00-\u9fff]/.test(t) && n.parentElement && shown(n.parentElement)) out.push(t.slice(0, 30)); }
  return out; }
"""


def run_combo(browser, combo, out):
    name, W, H, touch, locale = combo
    key = f'{name}_{locale}'
    rep = {'key': key, 'fails': [], 'notes': [], 'stages': []}
    fail = rep['fails'].append
    ctx = browser.new_context(viewport={'width': W, 'height': H}, has_touch=touch, is_mobile=touch, locale=locale, device_scale_factor=1)
    pg = ctx.new_page()
    errs = []
    pg.on('console', lambda m: errs.append(m.text[:200]) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)[:200]))
    checked = set()

    def check_screen(tag):
        if tag in checked:
            return
        checked.add(tag)
        probs = [p for p in pg.evaluate(CHECK_JS) if not p.startswith('scroll:')]
        if locale.startswith('en'):
            probs += [f'japanese text: {t}' for t in pg.evaluate(JP_TEXT_JS)]
        if probs:
            pg.screenshot(path=os.path.join(out, f'{key}_{tag}.png'))
            for p in probs[:6]:
                fail(f'{tag}: {p}')

    try:
        t0 = time.time()
        pg.goto(BASE)
        pg.wait_for_function('window.__tn && window.__tn.screen === "heroPick"', timeout=25000)
        rep['notes'].append(f'ready {time.time() - t0:.1f}s lang={pg.evaluate("document.documentElement.lang")}')
        check_screen('heroPick')
        for hero in ['hinata', 'rin']:
            pg.click(f'[data-hero="{hero}"]')
            last_state, since, done = None, time.time(), False
            while not done:
                tn = pg.evaluate('({ s: window.__tn.screen, st: window.__tn.story, m: window.__tn.match ? { r: !!window.__tn.match.result } : null })')
                scr, st = tn['s'], tn['st']
                state = (scr, st and st['stage'], st and st['phase'], st and st['stut'] and st['stut']['idx'])
                if state != last_state:
                    last_state, since = state, time.time()
                elif time.time() - since > 25:
                    pg.screenshot(path=os.path.join(out, f'{key}_{hero}_stuck.png'))
                    fail(f'stuck at {state}')
                    break
                if scr == 'story':
                    check_screen(f'story_{st and st["stage"]}_{st and st["phase"]}')
                    pg.wait_for_timeout(260)
                    try:
                        pg.click('#story .sttext', timeout=2000)
                    except Exception:  # noqa: BLE001
                        pass
                elif scr == 'play' and st and st['stut'] and not st['stut']['done']:
                    check_screen(f'tut_{st["stage"]}')
                    pg.wait_for_timeout(400)
                    pg.evaluate('window.__tn.finishTut()')
                    pg.wait_for_timeout(300)
                elif scr == 'play' and tn['m'] and not tn['m']['r']:
                    check_screen(f'play_{st and st["stage"]}')
                    pg.evaluate('window.__tn.autopilot(true)')
                    pg.evaluate("() => { for (let i = 0; i < 900 && window.__tn.match && !window.__tn.match.result; i++) window.__tn.advance(60); }")
                    pg.wait_for_timeout(300)
                elif scr == 'result':
                    pg.evaluate('window.__tn.autopilot(false)')
                    pg.wait_for_timeout(900)
                    check_screen(f'result_{st and st["stage"]}')
                    nxt = pg.evaluate("(() => { const b = document.getElementById('btnStoryNext'); return b && !b.hidden; })()")
                    if nxt:
                        rep['stages'].append(st and st['stage'])
                        pg.click('#btnStoryNext')
                    else:
                        pg.click('#btnStoryRetry')
                    pg.wait_for_timeout(500)
                elif scr == 'heroPick' and len([s for s in rep['stages'] if s and s[0] == hero[0]]) >= 5:
                    done = True
                else:
                    pg.wait_for_timeout(300)
            if not done:
                break
            card = pg.evaluate(f"document.querySelector('[data-hero=\"{hero}\"]').innerText")
            rep['notes'].append(f'{hero} done: {card.splitlines()[-1] if card else ""}')
        rep['notes'].append(f'total {time.time() - t0:.0f}s')
        check_screen('heroPick_after')
    except Exception as e:  # noqa: BLE001
        fail('exception: ' + ''.join(traceback.format_exception_only(type(e), e)).strip()[:400])
        try:
            pg.screenshot(path=os.path.join(out, f'{key}_zz_error.png'))
        except Exception:  # noqa: BLE001
            pass
    real = [e for e in errs if 'favicon' not in e]
    if real:
        fail(f'console errors: {real[:5]}')
    if rep['stages'] != ['h1', 'h2', 'h3', 'hf1', 'hf2', 'r1', 'r2', 'r3', 'rf1', 'rf2']:
        fail(f"stages cleared {rep['stages']}")
    ctx.close()
    return rep


def main():
    os.makedirs(OUT, exist_ok=True)
    reports = []
    with sync_playwright() as p:
        browser = p.chromium.launch(channel='chrome', headless=True)
        for combo in COMBOS:
            t0 = time.time()
            rep = run_combo(browser, combo, OUT)
            reports.append(rep)
            print(f"{rep['key']}: {'PASS' if not rep['fails'] else 'FAIL'} ({time.time() - t0:.0f}s) {rep['stages']} {rep['notes']}", flush=True)
            for f in rep['fails']:
                print('   - ' + f, flush=True)
        browser.close()
    with open(os.path.join(OUT, 'report.json'), 'w', encoding='utf-8') as f:
        json.dump(reports, f, ensure_ascii=False, indent=1)
    bad = [r for r in reports if r['fails']]
    print('ALL PASS' if not bad else f'FAILED: {[r["key"] for r in bad]}', flush=True)
    sys.exit(0 if not bad else 1)


if __name__ == '__main__':
    main()

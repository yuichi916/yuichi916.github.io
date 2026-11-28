# -*- coding: utf-8 -*-
"""初めて来た人のまね（2026-11-29 依頼主「10 分以上離脱させない仕組みを確実に」）: 何も選ばずに目立つボタンだけを押し、試合は CPU の腕前で代わりに打つ。
MIN 分のあいだ遊ばせ、行き止まり（STALL 秒より長く、試合でも会話でもない画面で何も起きない）がないか・何話まで進むか・試合の時間を記録する。
使い方: python _dev/tsunagu-naraberu/session_bot.py <出力の場所> [base] [分] [lang]"""
import json
import os
import sys
import time

from playwright.sync_api import sync_playwright

OUT = sys.argv[1] if len(sys.argv) > 1 else 'session_out'
BASE = sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] else 'http://127.0.0.1:8861/tsunagu-naraberu.html'
MIN = float(sys.argv[3]) if len(sys.argv) > 3 else 11
LANG = sys.argv[4] if len(sys.argv) > 4 else 'ja'
STALL = 15
os.makedirs(OUT, exist_ok=True)

STATE = "() => ({ sc: window.__tn.screen, st: window.__tn.story ? { stage: window.__tn.story.stage, phase: window.__tn.story.phase, stut: window.__tn.story.stut && !window.__tn.story.stut.done ? window.__tn.story.stut.step : null } : null })"
# 目立つボタン: 画面の data-primary か、見えている大きいボタンの最初
PRIMARY = """() => { const ov = document.querySelector('.overlay.on'); if (!ov) return null;
  const shown = b => !b.hidden && b.offsetParent !== null && !b.disabled;
  const b = [...ov.querySelectorAll('[data-primary]')].find(shown) || [...ov.querySelectorAll('button.big, .mword')].find(shown);
  if (!b) return null; const r = b.getBoundingClientRect(); return { id: b.id || b.dataset.menu || b.className, x: r.left + r.width / 2, y: r.top + r.height / 2 }; }"""


def main():
    log, stalls, stages, plays = [], [], [], 0
    with sync_playwright() as p:
        b = p.chromium.launch(channel='chrome', headless=True)
        ctx = b.new_context(viewport={'width': 1280, 'height': 720})
        pg = ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        pg.goto(f'{BASE}?lang={LANG}', timeout=90000)
        pg.wait_for_function('window.__tn && window.__tn.screen && window.__tn.screen !== "loading"', timeout=90000)
        t0 = time.time()
        last_change, last_key, play_t, play_start = time.time(), None, 0.0, None
        tut_key, tut_since = None, 0.0   # いまの遊び方の課題と、始まった時刻
        while time.time() - t0 < MIN * 60:
            s = pg.evaluate(STATE)
            sc = s['sc']
            key = (sc, (s['st'] or {}).get('stage'), (s['st'] or {}).get('phase'))
            now = time.time()
            if key != last_key:
                log.append([round(now - t0, 1), sc, key[1], key[2]])
                if key[1] and key[1] not in stages:
                    stages.append(key[1])
                last_key, last_change = key, now
            if sc == 'play':
                if play_start is None:
                    play_start = now
                    plays += 1
                pg.evaluate('window.__tn.autopilot(true)')
                tk = (key[1], s['st']['stut']) if s['st'] and s['st']['stut'] else None
                if tk != tut_key:
                    tut_key, tut_since = tk, now
                if tk and now - tut_since > 8:
                    pg.evaluate('window.__tn.finishTut()')   # 遊び方の課題は 8 秒で済ませる（人なら 1 つ 10〜20 秒）
                    tut_since = now
                last_change = now
            else:
                if play_start is not None:
                    play_t += now - play_start
                    play_start = None
                if sc == 'heroPick':
                    # 選んだあと世界が回る間（#heroPick.go）は押さない
                    pg.evaluate("() => { if (!document.getElementById('heroPick').classList.contains('go')) document.querySelector('[data-hero=\"hinata\"]').click(); }")
                elif sc in ('story', 'opening'):
                    pg.mouse.click(640, 400)   # 会話を送る（画面の真ん中）
                    last_change = now
                elif sc == 'vs':
                    pass   # 自分で始まる
                elif sc == 'result':
                    # 勝ったら自動で次へ（何もしない）。負けたら 3 秒考えてから目立つボタン
                    if now - last_change > 3 and not pg.evaluate("() => document.getElementById('btnStoryNext').classList.contains('autonext')"):
                        bt = pg.evaluate(PRIMARY)
                        if bt:
                            pg.mouse.click(bt['x'], bt['y'])
                else:
                    if now - last_change > 3:
                        bt = pg.evaluate(PRIMARY)
                        if bt:
                            pg.mouse.click(bt['x'], bt['y'])
                if sc not in ('story', 'opening', 'vs') and now - last_change > STALL:
                    stalls.append([round(now - t0, 1), sc, key[1]])
                    pg.screenshot(path=os.path.join(OUT, f'stall_{len(stalls)}.png'))
                    last_change = now
            pg.wait_for_timeout(400)
        if play_start is not None:
            play_t += time.time() - play_start
        total = time.time() - t0
        rep = {'minutes': round(total / 60, 1), 'play_minutes': round(play_t / 60, 1), 'matches': plays, 'stages': stages, 'stalls': stalls, 'errors': errs[:5], 'final': pg.evaluate(STATE)}
        b.close()
    with open(os.path.join(OUT, 'session.json'), 'w', encoding='utf-8') as f:
        json.dump({'report': rep, 'log': log}, f, ensure_ascii=False, indent=1)
    print(json.dumps(rep, ensure_ascii=False))
    ok = not stalls and not errs and len(stages) >= 3 and rep['play_minutes'] >= MIN * 0.4   # 3 話以上すすみ、行き止まりがない
    print('PASS' if ok else 'FAIL', flush=True)


main()

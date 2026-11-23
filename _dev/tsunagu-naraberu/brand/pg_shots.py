# Playgama の申請に出すスクリーンショット（英語・1920x1080）。書き出した stage を手元で出してから撮る。
# 使い方: python _dev/tsunagu-naraberu/serve.py 8862 E:\tmp\tsunarabe_pg\stage  と  python _dev/tsunagu-naraberu/brand/pg_shots.py [base]
# 出力: _dev/tsunagu-naraberu/brand/out/pg_shot_<名前>.png（out/ は git の外）
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8862/index.html'
OUT = Path(__file__).resolve().parent / 'out'
OUT.mkdir(exist_ok=True)


def shot(pg, name):
    p = OUT / f'pg_shot_{name}.png'
    pg.screenshot(path=str(p))
    print('wrote', p)


with sync_playwright() as pw:
    b = pw.chromium.launch(channel='chrome')
    ctx = b.new_context(viewport={'width': 1920, 'height': 1080}, locale='en-US', device_scale_factor=1)
    pg = ctx.new_page()
    pg.goto(BASE)
    pg.wait_for_function('window.__tn && window.__tn.screen === "heroPick"', timeout=25000)
    pg.wait_for_timeout(1200)
    shot(pg, '1_heropick')
    # 試合（CPU どうし、中盤まで進める）: 主人公を選ぶ前に始める（物語の遊び方の画面にならないように）
    pg.evaluate("window.__tn.settings.mode = 'cpu'; window.__tn.settings.level = 'ふつう'; window.__tn.demo(7)")
    pg.wait_for_function('window.__tn.screen === "play" && window.__tn.match && window.__tn.match.players.length === 2', timeout=10000)
    for n in (1500, 300, 150):
        pg.evaluate(f'window.__tn.advance({n})')
        pg.wait_for_timeout(600)
    shot(pg, '2_match')
    pg.evaluate('window.__tn.advance(700)')
    pg.wait_for_timeout(600)
    shot(pg, '3_match_late')
    # 題名
    pg.evaluate("window.__tn.openScreen('title')")
    pg.wait_for_timeout(2600)
    shot(pg, '4_title')
    # 物語の会話（ひなたの 1 話のはじめ。吹き出しが出ているうちに）
    pg.reload()
    pg.wait_for_function('window.__tn && window.__tn.screen === "heroPick"', timeout=25000)
    pg.click('[data-hero="hinata"]')
    pg.wait_for_function('window.__tn.screen === "story"', timeout=8000)
    pg.wait_for_timeout(1800)
    shot(pg, '5_story')
    b.close()

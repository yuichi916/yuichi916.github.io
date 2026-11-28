# Playgama 用の書き出し（build_playgama.py）の確かめ。一時フォルダに書き出して、要件と SDK の必須手順に合うかを見る。
# 使い方: python -m unittest _dev/tsunagu-naraberu/test_build_playgama.py
import json
import re
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

TM = re.compile(r'ぷよぷよ|パネルでポン|セガ|任天堂|puyo|panel de pon|sega|nintendo', re.I)
PLACEMENTS = {'again', 'setup', 'menu', 'stage_next', 'stage_retry', 'stage_skip'}


class BuildPlaygama(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        import build_playgama  # noqa: E402  （無ければここで失敗する）
        cls.tmp = tempfile.TemporaryDirectory()
        cls.out = Path(cls.tmp.name)
        cls.zip_path = build_playgama.build(cls.out, allow_untracked=True)
        cls.stage = cls.out / 'stage'
        cls.html = (cls.stage / 'index.html').read_text(encoding='utf-8')
        with zipfile.ZipFile(cls.zip_path) as z:
            cls.names = z.namelist()
            cls.texts = {n: z.read(n).decode('utf-8') for n in cls.names if n.endswith(('.html', '.js', '.json', '.css'))}

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def test_bridge_is_first_script_in_head(self):
        head = self.html.split('</head>')[0]
        first = re.search(r'<script\b[^>]*>', head)
        self.assertIsNotNone(first)
        self.assertIn('src="https://bridge.playgama.com/v2/stable/playgama-bridge.js"', first.group(0))
        self.assertNotIn('async', first.group(0))

    def test_no_outside_resources_or_seo(self):
        for bad in ['fonts.googleapis', 'gstatic', 'ld+json', 'rel="canonical"', 'og:', 'twitter:', '<noscript', 'name="robots"', 'name="description"']:
            self.assertNotIn(bad, self.html, bad)

    def test_title_and_lang(self):
        self.assertIn('<title>Tsunarabe!</title>', self.html)
        self.assertRegex(self.html, r'<html lang="en"')

    def test_game_module_is_loaded_after_bridge_init(self):
        # 静的な <script type="module" src=...app.js> は残さない（読み込み係が初期化のあとに足す）
        self.assertNotRegex(self.html, r'<script type="module" src="assets/tsunagu-naraberu/app\.js">')
        self.assertIn('__tnBridgeInit', self.html)
        self.assertIn('assets/tsunagu-naraberu/app.js', self.html)

    def test_config(self):
        cfg = json.loads((self.stage / 'playgama-bridge-config.json').read_text(encoding='utf-8'))
        ids = {p['id'] for p in cfg['advertisement']['interstitial']['placements']}
        self.assertEqual(ids, PLACEMENTS)
        self.assertNotIn('minimumDelayBetweenInterstitial', cfg.get('advertisement', {}))
        # のぼりで灯が尽きたら「広告を見てつづける」（報酬つき広告。2026-11-28）
        self.assertEqual({p['id'] for p in cfg['advertisement']['rewarded']['placements']}, {'climb_continue'})

    def test_zip_layout(self):
        self.assertIn('index.html', self.names)
        self.assertIn('playgama-bridge-config.json', self.names)
        for n in self.names:
            self.assertTrue(n.isascii(), n)
            self.assertFalse(n.startswith('_dev/'), n)
        self.assertLess(sum(len(n) for n in self.names), 10**6)
        self.assertLess(Path(self.zip_path).stat().st_size, 300 * 1024 * 1024)

    def test_no_trademark_names_anywhere(self):
        hits = [n for n, s in self.texts.items() if TM.search(s)]
        self.assertEqual(hits, [])

    def test_fonts_are_bundled(self):
        woff = [n for n in self.names if n.startswith('fonts/') and n.endswith('.woff2')]
        self.assertEqual(len(woff), 5, woff)
        for n in woff:
            self.assertIn(n, self.html)

    # ゲームの module を読むまでの数秒（Bridge の初期化を待つ間）に見える画面も、Playgama 用（英語・リンクなし・アイコンあり）
    def test_site_links_hidden_before_boot(self):
        body = re.search(r'<body\b[^>]*>', self.html).group(0)
        self.assertRegex(body, r'class="[^"]*\bnoext\b')

    def test_icons_are_drawn_before_boot(self):
        empty = re.findall(r'<(?:button|span)\b[^>]*data-icon="(\w+)"[^>]*>\s*</(?:button|span)>', self.html)
        self.assertEqual(empty, [])
        self.assertGreaterEqual(len(re.findall(r'data-icon="\w+"[^>]*>\s*<svg', self.html)), 10)

    def test_static_texts_are_english_before_boot(self):
        jp = re.compile('[\u3040-\u30ff\u4e00-\u9fff]')
        found = re.findall(r'<(\w+)\b[^>]*\bdata-i18n="([^"]+)"[^>]*>([^<]*)</\1>', self.html)
        self.assertGreater(len(found), 10)
        bad = [(k, t) for tag, k, t in found if jp.search(t)]
        self.assertEqual(bad, [])
        self.assertRegex(self.html, r'data-i18n="load\.loading"[^>]*>Loading')

    def test_images_and_fonts_wait_for_bridge_init(self):
        # 2026-11-28 同じ決まり: 起動前の HTML の絵は src を持たない（data-pgsrc。読み込み係が初期化のあとで戻す）。
        # 起動前は背景の絵の層（#world）を出さず、端末の字形で描く（字形のファイルも初期化のあとで読む）
        self.assertEqual(re.findall(r'<img\b[^>]*\ssrc="assets/', self.html), [])
        self.assertGreaterEqual(len(re.findall(r'<img\b[^>]*\sdata-pgsrc="assets/', self.html)), 8)
        body = re.search(r'<body\b[^>]*>', self.html).group(0)
        self.assertRegex(body, r'class="[^"]*\bpreboot\b')
        self.assertRegex(self.html, r'body\.preboot #world\{display:none\}')
        self.assertRegex(self.html, r'body\.preboot \*\{font-family:[^}]*!important\}')

    def test_modules_and_hero_cards_are_preloaded_after_bridge_init(self):
        # 2026-11-28 Playgama の決まり「bridge.initialize() を待ってから、ゲームのエンジンと素材を読む」（SDK の必須の手順）:
        # 起動前の HTML には先読みを置かず、先読みの一覧（window.__tnPre）だけを渡す。読み込み係が初期化のあとで入れる
        self.assertNotIn('rel="modulepreload"', self.html)
        self.assertNotIn('rel="preload"', self.html)
        m = re.search(r'window\.__tnPre\s*=\s*(\[[^\]]*\])', self.html)
        self.assertIsNotNone(m)
        pre = json.loads(m.group(1))
        game = self.stage / 'assets' / 'tsunagu-naraberu'
        seen, todo = set(), ['app.js']
        while todo:
            n = todo.pop()
            if n in seen:
                continue
            seen.add(n)
            todo += re.findall(r"from '\./([\w-]+\.js)'", (game / n).read_text(encoding='utf-8'))
        self.assertGreater(len(seen), 20)
        mods = {x for x in pre if x.endswith('.js')}
        self.assertEqual(mods, {'assets/tsunagu-naraberu/' + n for n in seen})
        for hero in ['hinata', 'rin']:
            self.assertIn(f'assets/tsunagu-naraberu/chara/{hero}/select.webp', pre)
        # 先読みするファイルは全部 zip にある
        for n in pre:
            self.assertIn(n, self.names)

    def test_unused_cutin_art_is_left_out(self):
        self.assertEqual([n for n in self.names if 'cutin' in n], [])

    def test_untracked_game_files_stop_the_build(self):
        # 仮の絵など、git に入れていないファイルを zip に入れない
        import build_playgama
        probe = build_playgama.GAME / 'zz_probe_untracked.txt'
        probe.write_text('x', encoding='utf-8')
        try:
            with tempfile.TemporaryDirectory() as d:
                with self.assertRaises(RuntimeError):
                    build_playgama.build(Path(d))
        finally:
            probe.unlink()

    def test_mock_import_is_not_reachable(self):
        # 検証用のまね役は zip に入れない。app.js の読み込みは ?pgmock のときだけ
        self.assertFalse(any('bridge_mock' in n for n in self.names))


if __name__ == '__main__':
    unittest.main()

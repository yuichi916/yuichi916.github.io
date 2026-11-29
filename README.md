# yuichi916.github.io

ポートフォリオサイト。GitHub Pages で `https://yuichi916.github.io/` にデプロイ。

## ページ構成

| URL | 説明 |
|---|---|
| `/` (`index.html`) | ランディング (Views Engineer) |
| `/cabin.html` | 森の小屋 — 瞑想用ページ (タイマー / 環境音 / 音楽) |
| `/ai-map.html` | AIエージェント能力アトラス — 8領域326タスクを専門家比較6段階×時間軸(2022→2030e)で地図化。データは `data/ai-map.json`、生成は `tools/aimap/build.py`（調査JSON→統合・校正）|

両ページとも **10言語対応** (JS 辞書方式 / `localStorage` で記憶):
JP · EN · ZH-CN · KO · ES · FR · DE · PT · RU · IT

## ファイル

```
.
├── index.html          # ランディング (10-lang)
├── cabin.html          # 森の小屋 (10-lang)
├── styles.css          # (legacy, currently unused — styles inline in pages)
├── favicon.svg
├── sitemap.xml
├── robots.txt
├── assets/
│   ├── og-image.png    # OG画像 (1200x630)
│   ├── cabin-hero.png  # cabin.html hero背景
│   └── js/pcloud-media.js  # pCloud に置いた音・動画を鳴らす道具（下の「大きさ」を参照）
├── googlea794ff425484fcb3.html  # Google Search Console verification
└── README.md
```

## 大きさ（GitHub Pages は公開サイト 1GB まで）

- 測る: `python scripts/site_size.py`（本番は `python scripts/site_size.py origin/main`）。800MB で注意、950MB で失敗。
- main への push ごとに `.github/workflows/site-size.yml` が同じ検査をする（950MB を超えると失敗のメールが届く）。
- 重い動画・曲は pCloud の公開フォルダ `P:\Public Folder\hitoritabi\site-media\<サイト内のパス>` に置き、
  `assets/js/pcloud-media.js` の表に fileid を足して `<video data-pcloud="...">` か `PCLOUD_MEDIA.setSrc()` で鳴らす。
  2026-11-29 に移したもの: seikai と kototsugi のオープニング動画、cabin の曲6つ・月光のカプリース・焚き火の音、koe の BGM 10曲。
- pCloud に置けるのは `<video>`・`<audio>`・`new Audio()` で鳴らすものだけ。`fetch()` で読むもの（GLB など）は
  pCloud の配信元が CORS を返さないので、サイトに同梱する。

## アクセスカウンター (GoatCounter)

`index.html` の stamps 行に **Visitors** 数を表示。  
`https://viewsengineer.goatcounter.com/` (要セットアップ) からデータ取得。

**初回セットアップ手順:**

1. https://www.goatcounter.com/signup でアカウント作成
   - **Code (subdomain)**: `viewsengineer` を入力
   - サイトURLは `https://yuichi916.github.io/`
2. ダッシュボード → **Settings** → **Public access** で「**Allow public counter**」を ON
3. 完了。両ページのトラッキングスクリプト + index.html の fetch がそのまま動作する

サブドメインを別の名前にする場合は `index.html` 2箇所 + `cabin.html` 1箇所の `viewsengineer.goatcounter.com` を置換。

## ローカル動作確認

```bash
python -m http.server 8000
# → http://localhost:8000/
```

言語切替テスト:
- `?lang=en` で EN 強制 (例: `localhost:8000/cabin.html?lang=zh-CN`)
- ブラウザの `navigator.language` で初回自動判定
- マストヘッドの言語ドロップダウンで切替 (localStorage に保存)

## デプロイ

main ブランチに push すると GitHub Pages が自動で `https://yuichi916.github.io/` に公開します。

## 多言語対応 (i18n)

- **方式**: JS 辞書 + `data-i18n` / `data-i18n-html` 属性 (single URL)
- **対応 10 言語**: ja, en, zh-CN, ko, es, fr, de, pt, ru, it
- **検出順序**: URL の `?lang=xx` → localStorage → navigator.language → ja (default)
- **記憶**: 切替時に `localStorage["ve_lang"]` に保存
- **属性**:
  - `data-i18n="key"` → `textContent` を差替え
  - `data-i18n-html="key"` → `innerHTML` を差替え (HTML 含むキー用)

新規キー追加手順:
1. HTML に `data-i18n="新キー"` を付与
2. `<script>` 内の i18n 辞書に各言語の翻訳を追加 (JP は DOM から自動キャプチャ)

## リンク

- [Note (views_of_life)](https://note.com/views_of_life)
- [YouTube (ずんだもんの AI ラボ)](https://www.youtube.com/@zundamon_ai_lab)
- [GitHub](https://github.com/yuichi916)
- [X / @ViewsEngineer (個人)](https://x.com/ViewsEngineer)
- [X / @ZundamonAILab (AIラボ)](https://x.com/ZundamonAILab)

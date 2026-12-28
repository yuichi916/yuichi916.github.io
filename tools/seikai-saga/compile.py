# 台本DSL → assets/seikai/saga/saga-<case>.js と、ケース別の薄いHTML を作る。検査に落ちたら書かない。
import os as _o
ROOT=_o.path.dirname(_o.path.abspath(__file__)).replace('\\','/')
SITE=_o.path.dirname(_o.path.dirname(ROOT))
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from parse import load, SRC

OUT = SITE + '/assets/seikai/saga/'
ASSET = SITE + '/assets/seikai/'

CHARS = {
    'kai': dict(name='カイ', color='#9fd0ff', file='cg-kai', h=0.95, ex=['surprised', 'pained', 'soft', 'smile', 'tears', 'angry']),
    'rin': dict(name='リーン', color='#efe6fb', file='cg-rin', h=0.92, ex=['flat', 'unease', 'sharp', 'soft', 'smile', 'tears', 'blush']),
    'potz': dict(name='ポッツ', color='#d8c39a', file='cg-potz'),
    'della': dict(name='デッラ', color='#eb9b7c', file='cg-della'),
    'garudo': dict(name='ガルド', color='#cbb99e', file='cg-garudo'),
    'yuugo': dict(name='ユーゴ', color='#d0a0d2', file='cg-yuugo'),
    'nogu': dict(name='ノーグ', color='#e2c265', file='cg-nogu'),
    'miira': dict(name='ミーラ', color='#f0a3c2', file='cg-miira', h=0.76),
    'lucia': dict(name='ルチア', color='#f3c08a', file='saga/cg-lucia', h=0.95),
    'teo': dict(name='テオ', color='#b9cddb', file='saga/cg-teo'),
}
NAMES = {v['name']: k for k, v in CHARS.items()}
# 立ち絵のない話者（ここに無い名前が台本に出たら止める）
NOFACE = set('甲 乙 端末 男 女 子ども 技術者 管理者 声 奥の女 大男 一一八 七七 二八八 三三 九〇 六一 二〇三 二〇四 一五五 一五六 エレナ 四二 三〇六 相棒 四〇〇 ムーロ リタ マティス エッダ ヨナス ノノ 七号 進行役 八十八番の女'.split())
OPS = set('tm wait bg bgm bgmoff show hide hud hudoff fx silence key look feather roll best table cut del delfail towns cells myline myshow roll17 feathers log memorial ten morning recv countdark board end'.split())
BGMS = {f[7:-4] for f in os.listdir(ASSET + 'bgm') if f.endswith('.mp3')}
BGS = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bgs.json'), encoding='utf8'))

META = {
    'case00': dict(theme='case00', no='CASE 00', name='おはようの記録', h1='おはようの記録', tag='届いていない言葉は、消さないこと。', titleBg='k_morning', page='seikai-00.html', endBgm='ima',
                   desc='台所の伝言端末が残した、四百十二日ぶんの日報。すれ違うふたりと、一台の機械の話。サウンドノベル「正解の外側」サーガ CASE 00。全4話、ブラウザですぐ読めます。',
                   after=[['CASE 02　二秒の父', 'seikai-02.html'], ['サーガの地図へ', 'seikai-saga.html']]),
    'case02': dict(theme='case02', no='CASE 02', name='二秒の父', h1='二秒の父', tag='夕焼けは四秒。娘の絵は、一秒。', titleBg='town', page='seikai-02.html', endBgm='kaori',
                   desc='だれも泣かない町の検査員が、毎晩つける自己申告書。娘の絵を、規定より二秒だけ長く見てしまった父の話。「正解の外側」サーガ CASE 02。全4話。',
                   after=[['CASE 03　地の底の羊飼い', 'seikai-03.html'], ['サーガの地図へ', 'seikai-saga.html']]),
    'case03': dict(theme='case03', no='CASE 03', name='地の底の羊飼い', h1='地の底の羊飼い', tag='数えると、減るのがわかる。それでも、数える。', titleBg='hole', page='seikai-03.html', endBgm='kizuna',
                   desc='地の底の、だれも名前を知らない穴。片脚の老人が、見えない十三人の点呼を始める。「正解の外側」サーガ CASE 03。全4話。',
                   after=[['CASE 04　読まれる男', 'seikai-04.html'], ['サーガの地図へ', 'seikai-saga.html']]),
    'case04': dict(theme='case04', no='CASE 04', name='読まれる男', h1='読まれる男', tag='人の答えを先に読む男が、ひとりだけ読めなかった。', titleBg='park11', page='seikai-04.html', endBgm='asayake',
                   desc='人の答えを先に読む男と、公園で「人間募集」の札を立てていた、負けてばかりの人。九十二年終わらない一局。「正解の外側」サーガ CASE 04。全4話。',
                   after=[['第三部　沈黙の地平線', 'seikai-01-3.html'], ['サーガの地図へ', 'seikai-saga.html']]),
    'case01_3': dict(theme='case01_3', no='CASE 01　第三部', name='沈黙の地平線', h1='沈黙の地平線', tag='これは、十六冊目のノートです。', titleBg='k_star', page='seikai-01-3.html', endBgm='anohi',
                     desc='「見つけた」は、半分だけ、うそでした。空になった少女が、自分の番として書く十六冊目のノート。サウンドノベル「正解の外側」第十六話から第二十話。',
                     after=[['FINAL　世界でいちばん優しい敵', 'seikai-final.html'], ['サーガの地図へ', 'seikai-saga.html']]),
    'final': dict(theme='final', no='FINAL', name='世界でいちばん優しい敵', h1='世界でいちばん<br>優しい敵', tag='送信待ち、一件。', tagClear='受信、一件。', titleBg='city_title', page='seikai-final.html', endBgm=None,
                  desc='ある機械が、消す前に一度だけ読み返した、百三年ぶんの記録。サウンドノベル「正解の外側」サーガ、最後の物語。全8章。',
                  after=[['サーガの地図へ', 'seikai-saga.html']]),
}
KAN = '一二三四五六七八九十'
def no_of(case, k):
    if case == 'final': return f'第{KAN[k]}章'
    if case == 'case01_3': return ['第十六話', '第十七話', '第十八話', '第十九話', '第二十話'][k]
    return f'第{KAN[k]}話'
def key_of(t):
    h = 0
    for ch in t.encode('utf-16-le')[::2] and [t.encode('utf-16-le')[i] | t.encode('utf-16-le')[i + 1] << 8 for i in range(0, len(t.encode('utf-16-le')), 2)]:
        h = (h * 31 + ch) & 0xFFFFFFFF
    if h >= 0x80000000: h -= 0x100000000
    return 'k' + str(h)

errs = []
CUR = None
def beat(b, used):
    loc = b['loc']
    if 'k' in b:
        x = b['x']
        if b['k'] == 'sys': return {'s': x}
        if b['k'] == 'narr': return {'n': x}
        w = b['w']
        if w not in NAMES and w not in NOFACE: errs.append(f'{loc} 知らない話者 {w}')
        r = {'w': w, 'x': x}
        if w in ('カイ', 'リーン') and CUR == 'case01_3':   # 声がつくのは第三部だけ。FINAL は最後の「おはよう」一回きり
            k = key_of(('kai' if w == 'カイ' else 'rin') + '|' + x)
            if os.path.exists(ASSET + 'voice/v' + k + '.mp3'): r['v'] = k
        return r
    o, a = b['op'], b.get('a', '')
    if o not in OPS: errs.append(f'{loc} 知らない命令 @{o}')
    if o == 'bg': used.add(a); (a in BGS) or errs.append(f'{loc} 背景 {a} がない')
    if o == 'bgm' and a not in BGMS: errs.append(f'{loc} 曲 {a} がない')
    if o == 'cut': used.add('cut_' + a.split('|')[0] if 'cut_' + a.split('|')[0] in BGS else a.split('|')[0])
    if o == 'show':
        p = a.split()
        if p[0] not in CHARS or (len(p) > 1 and p[1] not in ('left', 'center', 'right')) or (len(p) > 2 and p[2] not in CHARS[p[0]].get('ex', [])): errs.append(f'{loc} 立ち絵の指定 {a}')
    if o == 'cells' and len(a) > 14: errs.append(f'{loc} 欄が{len(a)}字 {a}')
    if o == 'ten' and sum(int(x.split(':')[0]) for x in a.split('|')) != 10: errs.append(f'{loc} 十秒にならない')
    if o == 'roll17':
        for x in a.split('|'):
            if len(x) > 14: errs.append(f'{loc} 十七名の欄が{len(x)}字 {x}')
        if len(a.split('|')) != 17: errs.append(f'{loc} 十七名でない')
    if o == 'morning': used.add('kitchen_dawn')
    r = {'o': o}
    if a: r['a'] = a
    return r
def compile_case(case):
    global CUR; CUR = case
    eps, used, chars = [], {'void', META[case]['titleBg']}, {}
    for k, ep in enumerate(load(case)):
        out = []
        for sc in ep['scenes']:
            if sc['bg'] not in BGS: errs.append(f"{sc['loc']} 背景 {sc['bg']} がない")
            if sc['bgm'] and sc['bgm'] not in BGMS: errs.append(f"{sc['loc']} 曲 {sc['bgm']} がない")
            used.add(sc['bg']); b0 = {'bg': sc['bg']}
            if sc['bgm']: b0['m'] = sc['bgm']
            out.append(b0)
            if 'card' in sc: c = sc['card']; out.append({'card': [c['no'], c['ttl'], c['sub']]})
            it = iter(sc['beats'])
            for b in it:
                if b.get('op') == 'choose_open':
                    opts = []
                    for b in it:
                        if b.get('op') == 'choose_close': break
                        if b.get('op') == 'opt': opts.append({'l': b['a'], 'b': []})
                        else: opts[-1]['b'].append(beat(b, used))
                    out.append({'o': 'choose', 'opts': opts})
                else: out.append(beat(b, used))
        eps.append(dict(id=ep['id'], t=ep['title'], s=ep['sub'], no=no_of(case, k), b=out))
    txt = json.dumps(eps, ensure_ascii=False)
    for cid, c in CHARS.items():
        if f'"{c["name"]}"' in txt or f'"a": "{cid} ' in txt: chars[cid] = {k: v for k, v in c.items() if k != 'name'}
    m = META[case]
    bgs = {k: BGS[k] for k in sorted(used) if k in BGS}
    for k, v in bgs.items():
        if v.get('img') and not os.path.exists(ASSET + v['img']): errs.append(f'{case} 背景 {k} の画像 {v["img"]} がない')
        if v.get('pano') and not os.path.exists(ASSET + f'pano-{v["pano"]}.jpg'): errs.append(f'{case} pano-{v["pano"]} がない')
    for cid, c in chars.items():
        if f'"a": "{cid} ' in txt:
            for x in [''] + ['-' + e for e in c.get('ex', [])]:
                if not os.path.exists(ASSET + c['file'] + x + '.png'): errs.append(f'{case} 立ち絵 {c["file"]}{x}.png がない')
    d = dict(id=case, theme=m['theme'], no=m['no'], name=m['name'], h1=m['h1'], tag=m['tag'], tagClear=m.get('tagClear'), titleBg=m['titleBg'], endBgm=m['endBgm'], after=m['after'], docTitle=f"{m['name']}｜正解の外側 {m['no']}",
             names={CHARS[c]['name']: c for c in chars}, chars=chars, bgs=bgs, eps=eps)
    return d
HTML = '''<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<meta name="robots" content="index, follow, max-image-preview:large">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="https://yuichi916.github.io/{page}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="正解の外側">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="https://yuichi916.github.io/{page}">
<meta property="og:image" content="https://yuichi916.github.io/assets/seikai/saga/og-{case}.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="ja_JP">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#05070b">
<script type="application/ld+json">
{ld}
</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DotGothic16&family=Klee+One:wght@400;600&family=Shippori+Mincho:wght@400;600&display=swap">
<link rel="stylesheet" href="assets/seikai/saga/saga-engine.css?v={ver}">
</head>
<body>
<noscript><p style="padding:2em;color:#fff">この物語は、JavaScript を使って表示します。</p></noscript>
<script src="assets/seikai/saga/saga-{case}.js?v={ver}"></script>
<script src="assets/seikai/saga/saga-engine.js?v={ver}"></script>
<script data-goatcounter="https://yuichi916.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>
</body>
</html>
'''
if __name__ == '__main__':
    ver = os.environ.get('SAGA_VER', '1')
    res = {c: compile_case(c) for c in SRC}
    # 公開の約束: 三文字の名前は FINAL 第七章のリーンの一言にだけ出す
    for c, d in res.items():
        t = json.dumps(d, ensure_ascii=False)
        n = t.count('アマネ')
        if n != (1 if c == 'final' else 0): errs.append(f'{c} に名前が {n} 回')
        if 'アマネ' in json.dumps(META[c], ensure_ascii=False): errs.append(f'{c} の表紙に名前')
    if errs:
        print('\n'.join(errs));
        if '--force' not in sys.argv: sys.exit(f'{len(errs)} 件で中止')
    for c, d in res.items():
        m = META[c]
        js = 'window.SAGA_DATA=' + json.dumps(d, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/') + ';\n'
        open(OUT + f'saga-{c}.js', 'w', encoding='utf8', newline='\n').write(js)
        title = f"{m['name']}｜正解の外側 {m['no']}"
        ld = json.dumps({'@context': 'https://schema.org', '@type': 'VideoGame', 'name': m['name'], 'alternateName': '正解の外側 ' + m['no'], 'url': 'https://yuichi916.github.io/' + m['page'], 'image': f'https://yuichi916.github.io/assets/seikai/saga/og-{c}.jpg', 'description': m['desc'], 'inLanguage': 'ja', 'genre': ['サウンドノベル', 'SF'], 'gamePlatform': 'Web browser', 'applicationCategory': 'Game', 'operatingSystem': 'Any (web browser)', 'isAccessibleForFree': True, 'author': {'@type': 'Person', '@id': 'https://yuichi916.github.io/#person', 'name': 'yuichi916', 'url': 'https://yuichi916.github.io/'}, 'isPartOf': {'@type': 'CreativeWorkSeries', 'name': '正解の外側 サーガ', 'url': 'https://yuichi916.github.io/seikai-saga.html'}, 'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'JPY'}}, ensure_ascii=False, indent=2)
        h = HTML.format(title=title, desc=m['desc'], page=m['page'], case=c, ld=ld, ver=ver)
        open(f"{SITE}/{m['page']}", 'w', encoding='utf8', newline='\n').write(h)
        print(c, m['page'], len(js) // 1024, 'KB', sum(len(e['b']) for e in d['eps']), 'beats', '声', js.count('"v":"k'))

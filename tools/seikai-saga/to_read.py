
import os as _o
ROOT=_o.path.dirname(_o.path.abspath(__file__)).replace('\\','/')
SITE=_o.path.dirname(_o.path.dirname(ROOT))
import sys; sys.path.insert(0,ROOT)
from parse import *
ORD=['case00','case02','case03','case04','case01_3','final']
NAME={'case00':'CASE 00 おはようの記録','case02':'CASE 02 二秒の父','case03':'CASE 03 地の底の羊飼い','case04':'CASE 04 読まれる男','case01_3':'CASE 01 第三部 沈黙の地平線','final':'FINAL 世界でいちばん優しい敵'}
INTER={'key':'（大きな Enter キーを読者が押すと、端末に打たれる）','silence':'（{}秒の沈黙。実時間）','look':'（読者が長押しで娘の絵を見る。羽根の枚数|はみ出す秒数|説明: {}）','feather':'（読者が、羽根を一枚、描き足す）','roll':'（点呼。読者が番号を押す: {}）','board':'（読者が白のルークを好きな場所に動かす。14手すべて詰み）','best':'（読者が返答を選ぶ。左は「非推奨」で押せない: {}）','del':'（読者が一行ずつ押して、消していく: {}）','delfail':'（最後の一行を読者が押す。消えない: {}）','cells':'〔申告欄・十四字〕{}','towns':'（四百十二マスの一覧。日|申告の残り|: {}）','feathers':'（羽根が一枚ずつ戻る。二秒ずつ: {}）','ten':'（暗闇で、実時間の十秒。％切り捨てた誤差は、どの計画にも属さない。停止命令は、及ばない。／二秒――父が、娘の絵を見た。／四秒――監督官が、返事をするまで。／一秒――男が、線を見ないで、盤を見た。／三秒――暗闇で、だれかが、三つ、数えた。／六時三十分〇〇秒）','morning':'（この作品で、ただ一度だけ、声が鳴る）','recv':'（〔受け取る〕のボタン。読者が押す）','countdark':'（真っ暗な画面を、読者が三回たたく。「一」「二」「三」）','roll17':'（十七名の一覧: {}）','log':'〔最後のログ〕{}','memorial':'〔返却不能の一覧〕{}','table':'〔くらべた表〕{}','cut':'〔カット〕{}','myline':'（読者が、自分のことわり方を十四字までで書ける）','myshow':'（読者の書いた一行が、一覧の下に出る）','end':'――おわり―― {}','tm':'〔{}〕','hud':'〔計器: {}〕'}
def text(case,inter=True):
    out=[]
    for ep in load(case):
        out.append(f"\n\n■ {ep['title']}　―　{ep['sub']}\n")
        for sc in ep['scenes']:
            out.append('')
            for b in sc['beats']:
                if 'k' in b:
                    out.append({'sys':'　｜'+b['x'],'say':(b.get('w','')+b['x']),'narr':b['x']}[b['k']])
                elif b['op'] in INTER and inter: out.append(INTER[b['op']].format(b.get('a','')))
                elif b['op']=='opt': out.append('　▷ '+b['a'])
    return '\n'.join(out)
def plain(case):
    out=[]
    for ep in load(case):
        for sc in ep['scenes']:
            out.append('')
            for b in sc['beats']:
                if 'k' in b: out.append(b['x'])
    return '\n'.join(out)
if __name__=='__main__':
    allp=[]
    for i,c in enumerate(ORD,1):
        t=NAME[c]+text(c); open(ROOT+f'/read/{i}_{c}.txt','w',encoding='utf8').write(t)
        p=plain(c); open(ROOT+f'/read/plain_{c}.txt','w',encoding='utf8').write(p); allp.append(p)
    open(ROOT+'/read/plain_all.txt','w',encoding='utf8').write('\n\n'.join(allp))
    who={}
    for c in ORD:
        for ep in load(c):
            for sc in ep['scenes']:
                for b in sc['beats']:
                    if b.get('k')=='say': who[b['w']]=who.get(b['w'],0)+1
    print(who)

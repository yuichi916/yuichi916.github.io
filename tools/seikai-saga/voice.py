# 第三部のカイ・リーンの声と、FINAL の「おはよう」一回ぶんを作る。既にあるものは飛ばす。
import os as _o
ROOT=_o.path.dirname(_o.path.abspath(__file__)).replace('\\','/')
SITE=_o.path.dirname(_o.path.dirname(ROOT))
import os,re,json,time,sys,urllib.request,urllib.error
sys.path.insert(0,ROOT)
from parse import load
OUT=SITE+'/assets/seikai/voice/'; KEY=os.environ['ELEVENLABS_API_KEY']
VID={'kai':'ZcX76PwFSkrkyI78RBTK','rin':'JTlYtJrcTzPC71hMLOxo'}
SETS={'kai':dict(stability=.35,similarity_boost=.88,style=0.0,use_speaker_boost=True),'rin':dict(stability=.68,similarity_boost=.72,style=.12,use_speaker_boost=True)}
def key_of(t):
    h=0
    for ch in t:
        h=(h*31+ord(ch))&0xFFFFFFFF
        if h>=0x80000000: h-=0x100000000
    return 'k'+str(h)
# 読み違えやすい語は、送る文字だけ仮名にする（ファイル名は台詞の原文から決まるので変わらない）
KANA=[('五一七番','ごいちななばん'),('今日','きょう'),('百四十日','ひゃくよんじゅうにち'),('十九日目','じゅうくにちめ'),('二十日目','はつかめ'),('三十秒','さんじゅうびょう'),('十五冊目','じゅうごさつめ'),('九つのとき','ココノツのとき'),('叔父さん','おじさん'),('母さん','かあさん'),('一枚','いちまい'),('食うんで','くうんで'),('表の二番','ひょうのにばん'),('半音','はんおん'),('何か','なにか'),('何','なに'),('天蓋','てんがい'),('通気口','つうきこう'),('塞がれた','ふさがれた'),('焦げ','こげ'),('焦がし','こがし'),('左の頬','ひだりのほお'),('病欠','びょうけつ'),('配給','はいきゅう'),('番号が、十三、','ばんごうが、じゅうさん、'),('十五回目','じゅうごかいめ'),('四回目','よんかいめ'),('二回目','にかいめ'),('配管','はいかん'),('水の音','みずのおと'),('星','ほし'),('腹','はら'),('直してた','なおしてた'),('直ってない','なおってない'),('直せる','なおせる'),('壊れて','こわれて'),('上げてくれ','あげてくれ'),('上げて','あげて'),('頼んじまう','たのんじまう'),('頼む','たのむ'),('借りとく','かりとく'),('返す','かえす'),('一件','いっけん'),('俺が聞く番','おれがきくばん'),('受かる','うかる'),('来い','こい'),('迎え','むかえ'),('工具','こうぐ'),('型','かた'),('妹','いもうと'),('お前','おまえ'),('俺','おれ')]
TAG={('kai','「……おそい」'):'[sad]',('kai','「……おそいよ、お前」'):'[sad]',('kai','「いねえよ！」'):'[angry]',('kai','「いないから、見てんだよ！　どこにもいないから！」'):'[angry]',('kai','「もう、いい。それ、やめろ」'):'[cold]',
('kai','「……見たら、頼んじまうんだ。お前の目、見たら。帰ってきてくれって。……お前は、なんにも悪くないのに」'):'[sad]',('kai','「……はい」'):'[whispers]',('kai','「はい。……五一七番。います」'):'[crying]',('kai','「……います。ガルド」'):'[crying]',('kai','「……うん。ごめん。……迎えに来た」'):'[crying]',('kai','「……は？」'):'[surprised]',
('rin','「十九日目！」'):'[excited]',('rin','「笑ったの！　二十日目じゃないよ、十九日目！　カイの本、まちがってる！」'):'[excited]',('rin','「言ってよ！　知ってたなら、言ってよ！　あたし、ずっと、カイがかわいそうだと思って」'):'[angry]',('rin','「見てなかったじゃん！　いっつもあたしの、このへん見て！」'):'[angry]',('rin','「ここに、いるの？　だれか。あたしじゃない、ちゃんとした子が！」'):'[angry]',('rin','「……じゃあ、あたし、だれ」'):'[sad]',('rin','『送信待ち、一件』'):'[flatly]',('rin','「カイ。いる？」'):'[whispers]',('rin','「……カイ。聞こえる？」'):'[whispers]',('rin','「……カイ」'):'[whispers]',
('kai','「ポッツ！　あんたも来い！」'):'[shouting]',('kai','「十五回目だろ、ポッツ！　受けに来い！」'):'[shouting]',('rin','「なんとなく、だけど！」'):'[shouting]',('rin','「なんとなく、受かると思う！」'):'[shouting]',('kai','「……いま。なんて、言った」'):'[surprised]'}
def reading(x):
    r=re.sub('[「」『』（）]','',x)
    for a,b in KANA: r=r.replace(a,b)
    return r.strip()
def tts(who,text,path,tag=''):
    body=json.dumps(dict(text=(tag+' ' if tag else '')+text,model_id='eleven_v3',language_code='ja',voice_settings=SETS[who])).encode()
    for k in range(4):
        try:
            q=urllib.request.Request('https://api.elevenlabs.io/v1/text-to-speech/'+VID[who],data=body,method='POST',headers={'xi-api-key':KEY,'Content-Type':'application/json','Accept':'audio/mpeg'})
            d=urllib.request.urlopen(q,timeout=180).read()
            if len(d)<800: raise RuntimeError('短すぎる')
            open(path,'wb').write(d); return True
        except urllib.error.HTTPError as e:
            if e.code in (429,500,502,503): time.sleep(4*(k+1)); continue
            print('HTTP',e.code,e.read()[:200]); return False
        except Exception as e: print(e); time.sleep(3)
    return False
def lines():
    nm={'カイ':'kai','リーン':'rin'}; seen={}
    for ep in load('case01_3'):
        for sc in ep['scenes']:
            for b in sc['beats']:
                if b.get('k')=='say' and b['w'] in nm:
                    x=b['x']; w=nm[b['w']]
                    if x[0]=='（' or not re.search('[ぁ-んァ-ヶ一-龥]',x): continue
                    seen[(w,x)]=OUT+'v'+key_of(w+'|'+x)+'.mp3'
    return seen
if __name__=='__main__':
    only=sys.argv[1:]; L=lines(); n=ok=0
    for (w,x),p in L.items():
        if os.path.exists(p) and os.path.getsize(p)>1200 and not (only and os.path.basename(p) in only): continue
        n+=1
        if tts(w,reading(x),p,TAG.get((w,x),'')): ok+=1
        else: sys.exit('失敗 '+x)
        time.sleep(.3)
    print('台詞',len(L),'作った',ok,'/',n)
    json.dump([dict(who=w,x=x,read=reading(x),f=os.path.basename(p)) for (w,x),p in L.items()],open(ROOT+'/voice-list.json','w',encoding='utf8'),ensure_ascii=False,indent=0)

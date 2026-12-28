# 台本DSLの読み込み（コンパイラと検査と読み物用の書き出しが共有する）
import os as _o
ROOT=_o.path.dirname(_o.path.abspath(__file__)).replace('\\','/')
SITE=_o.path.dirname(_o.path.dirname(ROOT))
import re
SRC={'case00':['case00.txt'],'case02':['case02.txt'],'case03':['case03.txt'],'case04':['case04.txt'],
     'case01_3':['case01_3.txt'],'final':['final_a.txt','final_b.txt','final_c.txt','final_d.txt']}
SPEAK=re.compile(r'^([^：「『（％\s]{1,8})：(.+)$')
def load(case):
    eps=[];ep=None;sc=None
    for f in SRC[case]:
        for ln,raw in enumerate(open(ROOT+'/src/'+f,encoding='utf8').read().split('\n'),1):
            s=raw.strip()
            if not s: continue
            loc=f'{f}:{ln}'
            if s.startswith('#### '):
                a=[x.strip() for x in s[5:].split('|')]; ep=dict(id=a[0],title=a[1],sub=a[2] if len(a)>2 else '',scenes=[]); eps.append(ep); sc=None; continue
            if s.startswith('=== '):
                a=[x.strip('　 ') for x in s[4:].split('|')]; h=a[0].split()
                # 「bg bgm 第三部　…」のように空白で続くカード番号も拾う
                sc=dict(bg=h[0],bgm=h[1] if len(h)>1 else None,beats=[],loc=loc)
                if len(a)>1 or len(h)>2:
                    no=' '.join(h[2:]) if len(h)>2 else a[1]; rest=a[1:] if len(h)>2 else a[2:]
                    sc['card']=dict(no=no,ttl=rest[0] if rest else '',sub=rest[1] if len(rest)>1 else '')
                ep['scenes'].append(sc); continue
            b=sc['beats']
            if s.startswith('@'):
                m=s[1:].split(' ',1); b.append(dict(op=m[0],a=m[1].strip() if len(m)>1 else '',loc=loc)); continue
            if s=='<<': b.append(dict(op='choose_open',loc=loc)); continue
            if s=='>>': b.append(dict(op='choose_close',loc=loc)); continue
            if s.startswith('? '): b.append(dict(op='opt',a=s[2:],loc=loc)); continue
            if s.startswith('％'): b.append(dict(k='sys',x=s[1:],loc=loc)); continue
            m=SPEAK.match(s)
            if m:
                who,x=m.group(1),m.group(2)
                b.append(dict(k='say',w=who,x=x if x[0]=='（' or re.fullmatch('『[^』]*』',x) else '「'+x+'」',loc=loc)); continue
            b.append(dict(k='narr',x=s,loc=loc))
    return eps

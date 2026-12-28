# 背景キー → 画像・色替え・空気。描いた絵（saga/bg-*.jpg）があればそれを、無ければ手持ちの絵を仮に当てる。
import os as _o
ROOT=_o.path.dirname(_o.path.abspath(__file__)).replace('\\','/')
SITE=_o.path.dirname(_o.path.dirname(ROOT))
import json,os
A=SITE+'/assets/seikai/'
def pick(new,old):
    f=f'saga/bg-{new}.jpg'; return f if os.path.exists(A+f) else old
N=lambda k,old,**o: dict(img=pick(k,old),**o)
B={
 'void':{}, 
 'k_morning':N('k_morning','bg-home.jpg',air='dust'),
 'k_night':N('k_night','bg-home.jpg'), 'k_rain':N('k_rain','bg-home.jpg',air='rain0'), 'k_rainN':N('k_rain','bg-home.jpg',air='rain0',f='brightness(.4) saturate(1.2)'), 'k_dawn':N('k_gold','bg-home.jpg',f='saturate(.8) brightness(.85)'), 
 'kitchen_old':N('k_morning','bg-home.jpg',f='sepia(.35) saturate(.7) brightness(.82)',air='dust'),
 'kitchen_core':N('core','bg-home.jpg'), 'kitchen_dawn':N('core_dawn','bg-home.jpg',air='dust'),
 'hole_ring':N('hole_ring','bg-slumD.jpg'), 'hole_wall':N('hole_wall','bg-slumD.jpg'),
 'hole':N('hole','bg-slumD.jpg',f='brightness(.8)'),
 'archive':N('archive','bg-hall.jpg',air='dust'), 'archive_gate':N('archive_gate','bg-hall.jpg'),
 'city_title':N('city_title','cg-towndawn.jpg',air='sphere'), 'city_sphere':N('city_sphere','cg-towndawn.jpg',air='sphere'), 'k_star':N('k_star','cg-firstsky.jpg',air='stars'),
 'hill_dawn':N('hill_dawn','bg-field.jpg',air='dust'), 'yard':N('yard','cg-firstsky.jpg'),
 'park11':N('park11','bg-field.jpg',air='dust'), 'homeN':N('homeN','bg-home.jpg'), 'homeN_day':N('homeN_day','bg-home.jpg',air='dust'), 'park_oct':N('park_oct','bg-field.jpg',air='dust'), 'park_dec':N('park_dec','bg-field.jpg'),
 't_room_night':N('t_room_night','bg-home.jpg'), 't_room':N('t_room','bg-home.jpg'), 't_office':N('t_office','bg-lab.jpg'),
 'street_night':N('street_night','cg-townplaza.jpg'), 'underground':N('underground','bg-collapse.jpg'),
 'danchi':N('danchi','cg-underlook.jpg'), 'datacenter':N('datacenter','bg-aicore.jpg'),
 'city_dawn':N('city_dawn','cg-towndawn.jpg'), 'city_night':N('city_night','cg-townplaza.jpg'),
 'city_grey':N('city_grey','bg-ruins.jpg',air='snow'), 'room0':N('room0','bg-home.jpg',air='dust'), 'room61':N('room61','bg-home.jpg'),
 'bridge':N('bridge','cg-shaft.jpg'), 'cafe11':N('cafe11','bg-home.jpg'), 'clinic11':N('clinic11','bg-lab.jpg'),
 'tunnel11':N('tunnel11','bg-hall.jpg'), 'tunnel_dark':N('tunnel_dark','bg-collapse.jpg'), 'sleepship':N('sleepship','bg-lab.jpg'),
 'slum0':N('slum0','bg-slumB.jpg'), 'slum1':N('slum1','bg-slumA.jpg'),
 'rain_night':N('rain_night','cg-townplaza.jpg',air='rain'), 'town_dark':N('rain_night','cg-townplaza.jpg'),
 'aicore':dict(img='bg-aicore.jpg',pano='aicore'), 'collapse':dict(img='bg-collapse.jpg',pano='collapse',air='dust'),
 'duct':dict(img='bg-duct.jpg',pano='duct'), 'hall':dict(img='bg-hall.jpg',pano='hall'), 'lab':dict(img='bg-lab.jpg',pano='lab'),
 'ration':dict(img='bg-ration.jpg',pano='ration'), 'surface':dict(img='bg-surface.jpg',pano='surface',yaw=-.22,f='brightness(1.08)'), 'town':dict(img='bg-town.jpg',pano='town',yaw=-.41,f='brightness(.86)'),
 'town_eve':dict(img='bg-town.jpg',pano='town',yaw=-.41,f='sepia(.38) saturate(1.5) hue-rotate(-12deg) brightness(.76)'), 'town_dawn':dict(img='bg-town.jpg',pano='town',yaw=-.41,f='sepia(.55) hue-rotate(180deg) saturate(1.05) brightness(.5)'),
 'cg_shaft':dict(img='cg-shaft.jpg'), 'hideout':dict(img='bg-hideout.jpg',pano='hideout'),
 'cut_hideout':dict(img='bg-hideout.jpg'),'cut_hall':dict(img='bg-hall.jpg',f='brightness(.6)'),'cut_firstsky':dict(img='cg-firstsky.jpg'),
 'cut_slum':dict(img='cg-slumcanyon.jpg'),'cut_lab':dict(img='bg-lab.jpg',f='brightness(.7)'),'cut_void':dict(img='cg-shaft.jpg',f='brightness(.7)'),
}
for v in B.values():
    if v.get('air') in (None,'rain0'): v.pop('air',None)
json.dump(B,open(ROOT+'/bgs.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
print(len(B),'件 仮の絵:',[k for k,v in B.items() if v.get('img') and not v['img'].startswith('saga/') and not v.get('pano') and not k.startswith(('cut','cg_'))])

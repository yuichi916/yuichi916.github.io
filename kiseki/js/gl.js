// 画面を塗る（WebGL2）。空と景色と地面の水彩、未来の下絵、にじみ、消しゴムの消し跡、光、紙の目
(function (root) {
  'use strict';
  var K = root.K, C = K.C, G = K.gl = { ok: false, q: 0 };
  var TW = G.TW = 1280; // 景色の絵の横幅（論理）
  var gl, cv, progBg, progFx, progBl, vao, tNoise, tTrail, tFg, tGlow, fbBg, texBg, fbB, texB, sets = {}, U = {}, trailBuf = new Float32Array(1024 * 2), bgW, bgH;

  var VS = '#version 300 es\nin vec2 a;out vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
  var COMMON = '#version 300 es\nprecision highp float;precision highp sampler2D;in vec2 v;out vec4 o;\n' +
    'uniform sampler2D tNoise;uniform float uTime,uBoil;uniform vec4 uView;\n' +
    'vec4 nz(vec2 p){return texture(tNoise,p);}\n' +
    // 灯の輪（ミチが起きているあいだ、紙を照らす所）。x: 色の残り（1=塗る）, y: 旅人の灯りの暖かさ。w<.5 なら効かない
    'uniform vec4 uLampA,uLampB,uLampF,uLampN;uniform vec3 uLampC;\n' +
    // z: 夜の面で、灯りが紙を照らす所（水彩を二度塗り。ふちは、にじむ）
    'vec3 lampM(vec2 p){if(uLampA.w<.5)return vec3(1.,0.,0.);vec2 q=p-uLampA.xy;float n=nz(q/170.+vec2(uTime*.006,.61)).r-.5,n2=nz(q/44.+uBoil*.37).g-.5;' +
    'float e=length(q*vec2(1.,1.12))+n*(uLampA.z*.28+28.)+n2*7.;float a=smoothstep(uLampA.z+12.,uLampA.z-24.,e);' +
    'vec2 q2=p-uLampB.xy;float e2=length(q2)+(nz(q2/120.+.23).r-.5)*(uLampB.z*.34+14.)+n2*5.;float b=smoothstep(uLampB.z+8.,uLampB.z-16.,e2)*uLampB.w;' +
    'float c=0.;if(uLampN.x>1.){float r3=length(q*vec2(1.,1.1));float e3=r3+n*uLampN.x*.45+n2*5.;float e4=r3+(nz(q/64.+.5).r-.5)*uLampN.x*.6;c=.6*smoothstep(uLampN.x+8.,uLampN.x-30.,e3)+.4*smoothstep(uLampN.x*.55+6.,uLampN.x*.55-16.,e4);}' +
    'return vec3(max(a,b),a,c);}\n';
  // ---- 背景 ----
  var FS_BG = COMMON +
    'uniform float uCam,uNow,uSplit;uniform sampler2D tTrail,A0,A1,A2,B0,B1,B2;\n' +
    'uniform vec3 PA[12],PB[12];uniform vec4 FA[4],FB[4];\n' +
    'uniform float uGrid,uZeno;uniform vec3 uTint;uniform float uTintK;\n' +
    'const float W=960.,H=540.;\n' +
    'vec3 paperCol(vec2 p){float f=nz(p/240.).b;float g=nz(p/90.+.3).b;vec3 c=PA[0];c*=.965+.05*f+.025*g;return c;}\n' +
    // 1 枚の層を取る
    'vec4 lay(sampler2D t,vec2 p,float par,float warp){vec2 q=vec2(p.x+uCam*par,p.y);vec2 w=(nz(q/210.).rg-.5)*warp;q+=w;return texture(t,vec2(q.x/1280.,q.y/540.));}\n' +
    'float edgeOf(sampler2D t,vec2 p,float par){vec2 q=vec2(p.x+uCam*par,p.y);q+=(nz(q/60.+uBoil*.37).rg-.5)*2.2;vec2 e=vec2(.8/1280.,.8/540.);vec2 u=vec2(q.x/1280.,q.y/540.);' +
    'vec4 a=texture(t,u-vec2(e.x,0.)),b=texture(t,u+vec2(e.x,0.)),c=texture(t,u-vec2(0.,e.y)),d=texture(t,u+vec2(0.,e.y));' +
    'vec3 L=vec3(.35,.5,.15);float ga=length(vec2(b.a-a.a,d.a-c.a));float gll=length(vec2(dot(b.rgb-a.rgb,L),dot(d.rgb-c.rgb,L)));return smoothstep(.1,.42,ga*1.15+gll*1.15);}\n' +
    // 空（F: [種類, 日x, 日y, 日半径] [雲, 星, 光の強さ, 地面の種類] ）
    'vec3 sky(vec2 p,vec3 P1,vec3 P2,vec3 P3,vec3 Pc,vec3 Ps,vec4 F0,vec4 F1){' +
    'float y=p.y/H;vec2 q=vec2(p.x+uCam*.05,p.y);float n=nz(q/620.).r,n2=nz(q/170.+.5).g;float yy=y+(n-.5)*.22;' +
    'vec3 c=mix(P1,P2,smoothstep(.02,.5,yy));c=mix(c,P3,smoothstep(.42,.92,yy));' +
    'float cl=nz(vec2(q.x/900.+uTime*.0012,q.y/420.)).r*.62+nz(vec2(q.x/330.-uTime*.002,q.y/190.)).r*.38;float cm=smoothstep(.5,.66,cl)*F1.x*(1.-smoothstep(.35,.95,y));float ce=smoothstep(.5,.53,cl)*(1.-smoothstep(.53,.6,cl))*F1.x;' +
    'c=mix(c,Pc,cm*.8);c*=1.-ce*.09;' +
    'if(F0.w>0.){vec2 sc=F0.yz;float d=length(p-sc);float nn=(nz(p/160.).r-.5)*3.;float disc=1.-smoothstep(F0.w-1.5,F0.w+1.5,d+nn);c+=(Ps-c)*exp(-d/(F0.w*2.4))*.5*F1.z;c+=(Ps-c)*exp(-d/300.)*.33*F1.z;c=mix(c,Ps*1.02,disc*.96);c*=1.-.1*smoothstep(1.,0.,abs(d+nn-F0.w)/1.6);}' +
    // 1: 星の輪
    'if(F0.x>.5&&F0.x<1.5){vec2 pole=vec2(430.,150.);vec2 dp=p-pole;float r=length(dp);float rr=r/4.6;float i=floor(rr);float fr=fract(rr)-.5;float a=atan(dp.y,dp.x)/6.2831853;float h1=fract(sin(i*127.1)*43758.5),h2=fract(sin(i*311.7)*24634.6),h3=fract(sin(i*71.3)*9127.1);float ks=1.+floor(h3*3.);float ph=fract((a+uTime*.008+h1)*ks);float len=.03+F1.y*(.25+.65*h2);float on=smoothstep(.0,.004,ph)*(1.-smoothstep(len,len+.004,ph));float w=smoothstep(.34,.1,abs(fr+(nz(p/40.).g-.5)*.3));float br=(.35+.65*h1)*step(.2,h2);vec3 sc=mix(vec3(1.,.93,.75),vec3(.72,.85,1.),h3);float head=smoothstep(.02,0.,abs(ph-len));c+=sc*on*w*br*(.5+.5*smoothstep(0.,len,ph))*.8;c+=sc*w*head*br*.5;c+=vec3(1.,.95,.8)*exp(-r*r/18.)*1.2;}' +
    // 4: 月の空（星と地球）
    'if(F0.x>3.5&&F0.x<4.5){vec2 g=floor(q/7.);float h=fract(sin(dot(g,vec2(12.98,78.23)))*43758.5);vec2 gp=fract(q/7.)-.5;c+=vec3(.95,.95,1.)*step(.972,h)*smoothstep(.24,.0,length(gp))*(.55+.45*sin(uTime*2.+h*90.));' +
    'vec2 ep=vec2(250.,150.+F1.y);vec2 ed=p-ep;float er=length(ed);float R=58.;if(er<R+30.){float di=1.-smoothstep(R-1.2,R+1.2,er);vec2 eu=ed/R;float z=sqrt(max(0.,1.-dot(eu,eu)));vec2 sp=vec2(eu.x/(z+.6)+uTime*.006,eu.y/(z+.6));float land=smoothstep(.5,.54,nz(sp*.24+.1).r);float cld=smoothstep(.5,.62,nz(sp*.4+vec2(uTime*.002,.3)).r);vec3 ec=mix(vec3(.16,.36,.66),vec3(.42,.5,.3),land);ec=mix(ec,vec3(.96),cld*.85);float lit=smoothstep(-.35,.55,dot(normalize(vec3(eu,z)),normalize(vec3(.62,-.35,.5))));ec=mix(ec,vec3(.72,.82,.86),.18);ec*=.3+lit*.78;ec*=.94+.14*nz(sp*2.1).g;c=mix(c,ec,di);c+=vec3(.35,.6,1.)*exp(-max(0.,er-R)/7.)*.42*(1.-di)*smoothstep(-.6,.6,dot(normalize(ed),normalize(vec2(.62,-.35))));}}' +
    // 5: 煤の紙
    'if(F0.x>4.5&&F0.x<5.5){float st=nz(vec2(q.x/900.,q.y/26.)).g;c*=.86+.26*st;c+=.02*nz(q/40.).b;}' +
    // 7: 原子（色の輪）
    'if(F0.x>6.5&&F0.x<7.5){vec2 at=vec2(W*.5-mod(uCam*.16,900.)+0.,290.);for(int j=0;j<3;j++){vec2 dd=p-(at+vec2(float(j)*900.-450.,sin(float(j)*2.1)*46.));float r=length(dd*vec2(1.,1.04));float ring=0.;for(int m=1;m<5;m++){float R=float(m*m)*11.+26.;ring+=smoothstep(2.4,.2,abs(r-R+(nz(p/70.).r-.5)*6.))*(.65-.1*float(m));}c=mix(c,Ps,ring*.6);c+=(Ps-c)*exp(-r*r/520.)*.9;}}' +
    'float gr=(n2-.5);float lu=dot(c,vec3(.3,.5,.2));c*=1.+gr*mix(.05,.16,smoothstep(.1,.6,lu));return c;}\n' +
    // 地面
    'vec3 ground(vec2 p,float d,float X,vec3 G1,vec3 G2,vec3 G3,float typ){vec2 q=vec2(X,p.y);float n=nz(q/300.).r,n2=nz(q/90.).g,n3=nz(q/34.).b;' +
    'float dd=d+(n-.5)*64.+(n2-.5)*16.;vec3 c=mix(G1,G2,smoothstep(6.,110.,dd));c=mix(c,G3,smoothstep(110.,360.,dd));' +
    'if(typ<.5){float s=fract(dd/58.+n*.9);c*=1.-.11*smoothstep(.0,.07,s)*(1.-smoothstep(.07,.55,s));c=mix(c,vec3(1.,.96,.88),.1*smoothstep(.6,.95,s));float pb=nz(q/46.+.7).g;c*=1.-.16*smoothstep(.66,.7,pb)*(1.-smoothstep(.7,.8,pb))*smoothstep(20.,60.,d);}' +
    'else if(typ<1.5){float s=sin(dd*.2+n*9.+sin(X*.02+uTime*.9)*1.6);c=mix(c,mix(G1,vec3(1.),.5),smoothstep(.72,.98,s)*smoothstep(260.,10.,d)*.34);}' +
    'else if(typ<2.5){float cr=nz(q/190.+.4).r*.6+nz(q.yx/131.+.13).r*.4;c*=1.-.22*smoothstep(.56,.6,cr)*(1.-smoothstep(.6,.68,cr));c*=1.+.12*smoothstep(.44,.5,cr);}' +
    'else if(typ>4.5&&typ<5.5){c=mix(c,G1*1.05,smoothstep(.5,.62,n2)*.5);}' +
    'c=mix(c,vec3(.98,.93,.83),.2*smoothstep(150.,420.,d));c*=1.-.3*exp(-max(d,0.)/5.);c*=1.+(n2-.5)*.2+(n3-.5)*.08;return c;}\n' +
    'vec3 worldA(vec2 p){vec4 l0=lay(A0,p,.08,5.),l1=lay(A1,p,.22,5.),l2=lay(A2,p,.48,5.);vec4 F2=FA[2];vec3 fog=PA[9];vec3 c=sky(p,PA[1],PA[2],PA[3],PA[4],PA[5],FA[0],FA[1]);' +
    'c=c*(1.-l0.a)+mix(l0.rgb,fog*l0.a,F2.x);c=c*(1.-l1.a)+mix(l1.rgb,fog*l1.a,F2.y);float mist=smoothstep(.45,.95,p.y/H)*(.55+.45*nz(vec2((p.x+uCam*.3)/520.+uTime*.004,p.y/260.)).r);c=mix(c,fog,mist*F2.w);c=c*(1.-l2.a)+mix(l2.rgb,fog*l2.a,F2.z);return c;}\n' +
    'vec3 worldB(vec2 p){vec4 l0=lay(B0,p,.08,5.),l1=lay(B1,p,.22,5.),l2=lay(B2,p,.48,5.);vec4 F2=FB[2];vec3 fog=PB[9];vec3 c=sky(p,PB[1],PB[2],PB[3],PB[4],PB[5],FB[0],FB[1]);' +
    'c=c*(1.-l0.a)+mix(l0.rgb,fog*l0.a,F2.x);c=c*(1.-l1.a)+mix(l1.rgb,fog*l1.a,F2.y);float mist=smoothstep(.45,.95,p.y/H)*(.55+.45*nz(vec2((p.x+uCam*.3)/520.+uTime*.004,p.y/260.)).r);c=mix(c,fog,mist*F2.w);c=c*(1.-l2.a)+mix(l2.rgb,fog*l2.a,F2.z);return c;}\n' +
    'void main(){vec2 s=vec2(v.x*W,(1.-v.y)*H);vec2 p=(s-uView.xy)/uView.z+uView.xy;p.x-=uView.w;float X=p.x+uCam-uNow;' +
    'vec2 tt=texelFetch(tTrail,ivec2(clamp(int((p.x+32.)/1024.*1024.),0,1023),0),0).rg;float gh=tt.r,has=tt.g;' +
    'vec3 pap=paperCol(vec2(X,p.y));float n=nz(vec2(X,p.y)/430.).r,nb=nz(vec2(X,p.y)/120.+.2).r;float bx=uNow-p.x;float hx2=p.x+(nz(vec2(X,p.y)/130.).r-.5)*56.*smoothstep(0.,60.,p.y-tt.r)+(nz(vec2(X,p.y)/40.).r-.5)*12.;float has2=0.;for(int i=-4;i<=4;i++)has2+=texelFetch(tTrail,ivec2(clamp(int(hx2+32.+float(i)*3.),0,1023),0),0).g;has2/=9.;float land=step(.5,tt.g);has=step(.25,tt.g);float solid=max(smoothstep(.25,.85,has2),step(uNow-24.,p.x)*land);' +
    // 方眼（未来と余白だけ）
    'vec2 gq=mod(vec2(X,p.y-20.),28.);float gl1=min(min(gq.x,28.-gq.x),min(gq.y,28.-gq.y));vec2 g5=mod(vec2(X,p.y-20.),140.);float gl5=min(min(g5.x,140.-g5.x),min(g5.y,140.-g5.y));float grd=smoothstep(1.,.25,gl1)*.17+smoothstep(1.1,.25,gl5)*.2;vec3 paper=mix(pap,PA[10],grd*uGrid);' +
    // 塗りの先: いまを過ぎて にじむ
    'float m=smoothstep(0.,1.,(bx+(n-.5)*190.+(nb-.5)*60.-22.)/70.);' +
    'float top=smoothstep(0.,13.,p.y+(nb-.5)*16.+(n-.5)*12.);float bot=smoothstep(0.,20.,H-p.y+(nb-.5)*18.+(n-.5)*12.);' +
    'float left=smoothstep(4.,84.,p.x+(n-.5)*90.+(nb-.5)*30.);float M=m*top*bot*left;vec3 lmB=lampM(p);float M0=M,pw=mix(uLampF.x,1.,lmB.x);M*=pw;' +
    'float sx=p.x+(n-.5)*90.+(nb-.5)*30.;vec3 wa=vec3(0.),wb=vec3(0.);float sm=smoothstep(-20.,20.,sx-uSplit);if(M>.002){if(sm<1.)wa=worldA(p);if(sm>0.)wb=worldB(p);}vec3 w=mix(wa,wb,sm);' +
    'if(uTintK>0.)w=mix(w,w*uTint*1.35,uTintK);' +
    // ぬれたふち
    'float wet=smoothstep(.02,.3,m)*(1.-smoothstep(.3,.85,m));' +
    'vec3 col=paper;' +
    'bool second=sx>uSplit;' +
    // 下絵（鉛筆）
    'float pl=0.;if(M<.995){if(!second){float a2=lay(A2,p,.48,0.).a;float a1=lay(A1,p,.22,0.).a;pl=max(edgeOf(A2,p,.48)*.9,max(edgeOf(A1,p,.22)*(1.-a2)*.7,edgeOf(A0,p,.08)*(1.-a2)*(1.-a1)*.62));}else{float a2=lay(B2,p,.48,0.).a;float a1=lay(B1,p,.22,0.).a;pl=max(edgeOf(B2,p,.48)*.9,max(edgeOf(B1,p,.22)*(1.-a2)*.7,edgeOf(B0,p,.08)*(1.-a2)*(1.-a1)*.45));}' +
    'pl*=.35+.75*smoothstep(.36,.6,nz(p/26.+uBoil*.21).b);pl*=smoothstep(.0,.2,left)*top;}' +
    'col=mix(col,PA[11],pl*.72);' +
    'float dens=.93+.14*(nb-.5);col=mix(col,w,clamp(M*dens,0.,1.));col=mix(col,col*(w*.5+.45),wet*.5*top*left);' +
    // 灯の輪のふち: 絵の具がたまる
    'float wl=smoothstep(.05,.4,pw)*(1.-smoothstep(.4,.93,pw))*step(.5,uLampA.w)*M0;col=mix(col,col*(w*.5+.45),wl*.42);' +
    // 地面
    'if(has>.5&&p.x<uNow){float d=p.y-gh;float aa=smoothstep(-.8,.8,d);if(aa>0.){' +
    'float gm=smoothstep(0.,1.,(bx+(n-.5)*120.+(nb-.5)*50.-8.)/60.)*left*smoothstep(0.,24.,H-p.y+(nb-.5)*30.)*mix(uLampF.y,1.,lmB.x);' +
    'float typ=second?FB[1].w:FA[1].w;vec3 gA=second?PB[6]:PA[6],gB=second?PB[7]:PA[7],gC=second?PB[8]:PA[8];vec3 g=ground(p,d,X,gA,gB,gC,typ);if(uTintK>0.)g=mix(g,g*uTint*1.3,uTintK*.8);' +
    'if(typ>2.5&&typ<3.5){}else{float ht=smoothstep(.8,.2,abs(mod(X+p.y*.62+(nb-.5)*8.,9.)-4.5))*.34*smoothstep(.3,.62,nz(vec2(X,p.y)/48.).b);vec3 hp=mix(paper*.985,PA[11],ht);float dep=d+(n-.5)*90.+(nb-.5)*34.;float rib=(1.-smoothstep(120.,300.,dep))*solid;vec3 fogc=second?PB[9]:PA[9];vec3 wash=mix(fogc,gC,.12+.16*smoothstep(0.,420.,d));wash=mix(wash,vec3(1.,.97,.9),.16);wash*=1.+(nb-.5)*.1+(n-.5)*.07;wash=mix(wash,mix(wash,gC,.55),(1.-solid)*smoothstep(0.,160.,d)*.25);vec3 gg=mix(g,wash,.5*smoothstep(60.,230.,dep));vec3 gfin=mix(wash,gg,rib);float hk=(1.-smoothstep(60.,170.,dep))*solid;float ua=aa*clamp(gm*.97,0.,1.)*mix(smoothstep(10.,250.,d+(n-.5)*60.),1.,solid);col=mix(mix(col,hp,aa*hk*(1.-gm)),gfin,ua);}}}' +
    'o=vec4(col,1.);}';
  // ---- 仕上げ ----
  var FS_FX = COMMON +
    'uniform sampler2D tBg,tFg,tGlow,tBl;uniform vec2 uPx;uniform float uErase,uReveal,uSat,uDark,uFlash,uGlow,uVig,uBloom,uQuake,uNow,uCam;uniform vec2 uRev;uniform vec4 uHud;uniform vec3 uPaper,uFlashC,uDarkC;\n' +
    'vec2 fl(vec2 u){return vec2(u.x,1.-u.y);}void main(){vec2 p=vec2(v.x*960.,(1.-v.y)*540.);' +
    'vec2 uv=v;float b=uBoil*.173;vec2 wb=(nz(p/52.+b).rg-.5)*1.5+(nz(p/17.+b).rg-.5)*.7;vec2 fuv=uv+vec2(wb.x/960.,-wb.y/540.);' +
    'vec4 bg=texture(tBg,uv);vec4 fg=texture(tFg,fl(fuv));float fib=nz(p/64.).b;float fib2=nz(p/170.+.4).b;' +
    'fg*=mix(1.,.86+.26*fib,.5);fg=min(fg,vec4(1.));vec3 col=bg.rgb*(1.-fg.a)+fg.rgb;' +
    'vec3 gw=texture(tGlow,fl(uv)).rgb;vec3 bl=texture(tBl,fl(uv)).rgb;col+=gw*uGlow*(1.-col*.6);col+=bl*uBloom*(1.-col*.5);' +
    // 消しゴムの消し跡: かすれて残る
    'if(uErase>-100.){float n=nz(vec2(p.x+uCam,p.y)/150.).r,n2=nz(vec2((p.x+uCam)/420.,p.y/30.)).g;float ex=uErase+(n-.5)*60.+(n2-.5)*36.;float e=smoothstep(16.,-16.,p.x-ex);e*=1.-step(uHud.x,p.x)*step(p.x,uHud.z)*step(uHud.y,p.y)*step(p.y,uHud.w);if(e>0.){vec2 so=vec2((n2-.5)*70./960.,0.);vec4 fs=texture(tFg,fl(uv+so*.6));vec3 sm=texture(tBg,uv+so).rgb*(1.-fs.a)+fs.rgb;float L=dot(sm,vec3(.3,.5,.2));float keep=.05+.17*smoothstep(.52,.75,n2);vec3 pp=uPaper*(.97+.05*fib2);vec3 gh=mix(pp,mix(pp,vec3(L)*vec3(.95,.93,.98),.8),keep);gh*=1.-.05*smoothstep(.5,.8,nz(vec2(p.x+uCam,p.y*3.)/200.).b);col=mix(col,gh,e);}}' +
    // 色の抜け: 灯の輪の中は、抜けない
    'vec2 pw=(p-uView.xy)/uView.z+uView.xy;pw.x-=uView.w;vec3 lm=lampM(pw);float sat=mix(uSat,max(uSat,1.),lm.x*step(.5,uLampA.w));' +
    'float L=dot(col,vec3(.3,.59,.11));if(sat<1.)col=mix(vec3(L)*vec3(1.,.985,.95),col,sat);col*=mix(vec3(1.),uLampC,lm.y*uLampF.z);col+=lm.z*uLampN.yzw*(1.-col*.6);' +
    // 紙の目と周りの影
    'float h0=nz(p/150.).b,hx=nz((p+vec2(1.2,0.))/150.).b,hy=nz((p+vec2(0.,1.2))/150.).b;float li=((h0-hx)+(h0-hy))*.55;col*=1.+li*.2;col*=.99+.02*fib;' +
    'vec2 pq=vec2(p.x+uCam,p.y);float th=nz(pq/170.+.17).a*.55+nz(pq/170.+.53).b*.45,tx=nz((pq+vec2(1.,0.))/170.+.17).a*.55+nz((pq+vec2(1.,0.))/170.+.53).b*.45,ty=nz((pq+vec2(0.,1.))/170.+.17).a*.55+nz((pq+vec2(0.,1.))/170.+.53).b*.45;' +
    'float sh=((th-tx)+(th-ty))*.7;col*=1.+clamp(sh,-.022,.022);' +
    'float pk=clamp(dot(abs(uPaper-col),vec3(1.))*1.4,0.,1.);col*=1.-pk*clamp(.5-th,0.,.5)*.12;' +
    'float fz=nz(p/88.+.71).r,fm=smoothstep(.6,.72,nz(p/330.+.9).g);float fb=smoothstep(.016,.0,abs(fz-.5))*fm;col*=1.-fb*.045*(1.-pk*.5);' +
    'vec2 c=(p-vec2(480.,270.))/vec2(560.,330.);float vg=smoothstep(.62,1.5,dot(c,c));col*=1.-vg*uVig;' +
    'if(uDark>0.)col=mix(col,uDarkC,uDark);if(uFlash>0.)col=mix(col,uFlashC,uFlash);' +
    // はじまり: 点からにじむ
    'if(uReveal<1.){float d=length(p-uRev);float rn=(nz(p/210.).r-.5)*260.+(nz(p/60.).r-.5)*70.;float R=uReveal*1250.-120.;float mk=smoothstep(26.,-26.,d+rn-R);float ed=smoothstep(60.,0.,abs(d+rn-R))*.12;vec3 pp=uPaper*(.97+.05*fib2);pp*=1.+li*.2;col=mix(pp,col,mk)*(1.-ed*step(.02,uReveal));}' +
    'o=vec4(col,1.);}';
  var FS_BL = '#version 300 es\nprecision highp float;in vec2 v;out vec4 o;uniform sampler2D tS;uniform vec2 uD;void main(){vec3 c=vec3(0.);float s=0.;for(int i=-4;i<=4;i++){float w=exp(-float(i*i)/9.);c+=texture(tS,v+uD*float(i)).rgb*w;s+=w;}o=vec4(c/s,1.);}';

  var pend = [], par = null;
  function prog(fs) { // コンパイルは始めるだけ。終わったかは後で聞く
    var p = gl.createProgram(), a = gl.createShader(gl.VERTEX_SHADER), f = gl.createShader(gl.FRAGMENT_SHADER); gl.shaderSource(a, VS); gl.compileShader(a); gl.shaderSource(f, fs); gl.compileShader(f); gl.attachShader(p, a); gl.attachShader(p, f); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); p._f = f; p._src = fs; pend.push(p); return p;
  }
  function fin(p) { if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error((gl.getShaderInfoLog(p._f) || '') + (gl.getProgramInfoLog(p) || '')); var n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS), m = {}; for (var i = 0; i < n; i++) { var u = gl.getActiveUniform(p, i); m[u.name.replace('[0]', '')] = gl.getUniformLocation(p, u.name); } p.u = m; }
  // 使えるようになったか（待たせない）
  G.poll = function (force) {
    if (!gl) return false; if (G.ok) return true; if (G.err) return false;
    if (!force && par) for (var i = 0; i < pend.length; i++) if (!gl.getProgramParameter(pend[i], par.COMPLETION_STATUS_KHR)) return false;
    try { pend.forEach(fin); G.ok = true; pend = []; } catch (e) { G.err = String(e); if (root.console) console.warn('WebGL2: ' + String(e.message).slice(0, 900)); return false; }
    return true;
  };
  function tex(w, h, filt, wrap) { var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); if (w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); return t; }

  // 継ぎ目のない雑音（R 大きなにじみ, G 中くらい, B 紙の繊維, A 予備）
  function makeNoise() {
    var S = 256, d = new Uint8Array(S * S * 4), ch;
    function grid(n, seed) { var g = new Float32Array(n * n); for (var i = 0; i < n * n; i++) g[i] = K.hash(i, seed, 31); return g; }
    function smp(g, n, x, y) { var xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); var a = g[(yi % n) * n + xi % n], b = g[(yi % n) * n + (xi + 1) % n], c = g[((yi + 1) % n) * n + xi % n], e = g[((yi + 1) % n) * n + (xi + 1) % n]; return (a + (b - a) * fx) * (1 - fy) + (c + (e - c) * fx) * fy; }
    var defs = [[[4, 1], [8, 0.55], [16, 0.3], [32, 0.16]], [[8, 1], [16, 0.7], [32, 0.5], [64, 0.35]], [[32, 0.5], [64, 0.8], [128, 1]], [[16, 1], [32, 0.6], [64, 0.4]]];
    for (ch = 0; ch < 4; ch++) {
      var gs = defs[ch].map(function (o, i) { return [grid(o[0], ch * 10 + i), o[0], o[1]]; }), tot = 0; gs.forEach(function (q) { tot += q[2]; });
      var buf = new Float32Array(S * S), mn = 9, mx = -9, x, y;
      for (y = 0; y < S; y++) for (x = 0; x < S; x++) { var s = 0; for (var k = 0; k < gs.length; k++) s += smp(gs[k][0], gs[k][1], x / S * gs[k][1], y / S * gs[k][1] * 1) * gs[k][2]; s /= tot; buf[y * S + x] = s; if (s < mn) mn = s; if (s > mx) mx = s; }
      for (x = 0; x < S * S; x++) d[x * 4 + ch] = 255 * (buf[x] - mn) / (mx - mn);
    }
    var t = tex(0, 0, gl.LINEAR, gl.REPEAT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, S, S, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); return t;
  }

  G.init = function (canvas) {
    cv = canvas; G.cv = cv;
    try {
      gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
      if (!gl) return false;
      par = gl.getExtension('KHR_parallel_shader_compile'); progBg = prog(FS_BG); progFx = prog(FS_FX); progBl = prog(FS_BL);
      vao = gl.createVertexArray(); gl.bindVertexArray(vao); var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      tNoise = makeNoise(); tTrail = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tTrail); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG32F, 1024, 1, 0, gl.RG, gl.FLOAT, trailBuf);
      tFg = tex(0, 0, gl.LINEAR, gl.CLAMP_TO_EDGE); tGlow = tex(0, 0, gl.LINEAR, gl.CLAMP_TO_EDGE);
      G.alive = true; return true;
    } catch (e) { G.err = String(e); if (root.console) console.warn('WebGL2 は使えません: ' + e.message.slice(0, 900)); gl = null; return false; }
  };
  G.resize = function (w, h, bgScale) {
    if (!gl) return; cv.width = w; cv.height = h; bgW = Math.max(2, Math.round(w * bgScale)); bgH = Math.max(2, Math.round(h * bgScale));
    if (texBg) { gl.deleteTexture(texBg); gl.deleteFramebuffer(fbBg); } texBg = tex(bgW, bgH, gl.LINEAR, gl.CLAMP_TO_EDGE); fbBg = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbBg); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texBg, 0);
    if (!texB) { texB = []; fbB = []; for (var i = 0; i < 2; i++) { texB[i] = tex(240, 135, gl.LINEAR, gl.CLAMP_TO_EDGE); fbB[i] = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbB[i]); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texB[i], 0); } }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };
  // 景色の絵 3 枚を GPU へ
  G.upload = function (id, canvases) {
    if (!gl) return; if (sets[id]) return; var s = [];
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    canvases.forEach(function (c) { var t = tex(0, 0, gl.LINEAR, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); s.push(t); });
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); sets[id] = s;
  };
  G.has = function (id) { return !!sets[id]; };
  G.drop = function (keep) { Object.keys(sets).forEach(function (k) { if (keep.indexOf(k) < 0) { sets[k].forEach(function (t) { gl.deleteTexture(t); }); delete sets[k]; } }); };
  function bind(u, t, p, name) { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); if (p.u[name] != null) gl.uniform1i(p.u[name], u); }
  function v3(p, name, c) { if (p.u[name] != null) gl.uniform3f(p.u[name], c[0] / 255, c[1] / 255, c[2] / 255); }
  function f1(p, n, v) { if (p.u[n] != null) gl.uniform1f(p.u[n], v); }
  // 灯の輪（o.lamp: [x, y, 半径, 1], o.lamp2: 点のまわり, o.lampF: [輪の外に残る色, 地面に残る色, 暖かさ], o.lampC: 暖かい色）。無ければ効かない
  function lampU(p, o) { var a = o.lamp || [0, 0, 0, 0], b = o.lamp2 || [0, 0, 0, 0], f = o.lampF || [0.05, 0.2, 0, 0], c = o.lampC || [1, 1, 1]; if (p.u.uLampA != null) gl.uniform4f(p.u.uLampA, a[0], a[1], a[2], a[3]); if (p.u.uLampB != null) gl.uniform4f(p.u.uLampB, b[0], b[1], b[2], b[3]); if (p.u.uLampF != null) gl.uniform4f(p.u.uLampF, f[0], f[1], f[2], f[3] || 0); if (p.u.uLampC != null) gl.uniform3f(p.u.uLampC, c[0], c[1], c[2]); var nn = o.lampN || [0, 0, 0, 0]; if (p.u.uLampN != null) gl.uniform4f(p.u.uLampN, nn[0], nn[1], nn[2], nn[3]); }
  var ORDER = ['paper', 'top', 'mid', 'bot', 'cloud', 'sun', 'g1', 'g2', 'g3', 'fog', 'grid', 'pencil'];
  function palArr(th) { if (th._pal) return th._pal; var a = new Float32Array(36), i, j; for (i = 0; i < 12; i++) { var c = K.wc.hex(th.pal[ORDER[i]]); for (j = 0; j < 3; j++) a[i * 3 + j] = c[j] / 255; } th._pal = a; return a; }
  function fxArr(th, anim) { var a = new Float32Array(16), s = th.sun || [0, 0, 0]; a[0] = th.fx || 0; a[1] = s[0]; a[2] = s[1]; a[3] = s[2]; a[4] = th.cloud == null ? 0.5 : th.cloud; a[5] = (th.star || 0) + (anim && anim.star || 0); a[6] = th.sunK == null ? 1 : th.sunK; a[7] = th.ground || 0; var f = th.fog || [0.35, 0.2, 0.05, 0.35]; a[8] = f[0]; a[9] = f[1]; a[10] = f[2]; a[11] = f[3]; if (anim && anim.sun) { a[1] = anim.sun[0]; a[2] = anim.sun[1]; } return a; }

  // o: {sim, cam, A:theme, B:theme, split, time, boil, view:[cx,cy,zoom], fg:canvas, glow:canvas, erase, reveal, rev, sat, dark, darkC, flash, flashC, tint, tintK, animA, animB}
  G.draw = function (o) {
    if (!G.ok) return false; var i, A = o.A, B = o.B || o.A; G.frameN = (G.frameN || 0) + 1;
    if (!sets[A.id] || !sets[B.id]) return false;
    // 跡の高さ（x = -32 … 992）
    for (i = 0; i < 1024; i++) { var x = i - 32 + 0.5, g = null; if (o.ground && x < (o.nowX == null ? C.NOW_X : o.nowX)) g = o.ground(x); if (g == null) { trailBuf[i * 2] = 9999; trailBuf[i * 2 + 1] = 0; } else if (g < 0) { trailBuf[i * 2] = -g; trailBuf[i * 2 + 1] = 0.3; } else { trailBuf[i * 2] = g; trailBuf[i * 2 + 1] = 1; } }
    gl.disable(gl.BLEND); gl.bindVertexArray(vao);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tTrail); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 1024, 1, gl.RG, gl.FLOAT, trailBuf);
    // 背景
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbBg); gl.viewport(0, 0, bgW, bgH); gl.useProgram(progBg); var p = progBg;
    bind(0, tTrail, p, 'tTrail'); bind(1, tNoise, p, 'tNoise'); for (i = 0; i < 3; i++) { bind(2 + i, sets[A.id][i], p, 'A' + i); bind(5 + i, sets[B.id][i], p, 'B' + i); }
    gl.uniform3fv(p.u.PA, palArr(A)); gl.uniform3fv(p.u.PB, palArr(B)); gl.uniform4fv(p.u.FA, fxArr(A, o.animA)); gl.uniform4fv(p.u.FB, fxArr(B, o.animB || o.animA));
    f1(p, 'uCam', o.cam); f1(p, 'uNow', o.nowX == null ? C.NOW_X : o.nowX); f1(p, 'uSplit', o.B ? o.split : 99999); f1(p, 'uTime', o.time); f1(p, 'uBoil', o.boil); f1(p, 'uGrid', o.grid == null ? 1 : o.grid);
    gl.uniform4f(p.u.uView, o.view[0], o.view[1], o.view[2], o.pan || 0); lampU(p, o); f1(p, 'uTintK', o.tintK || 0); if (p.u.uTint) gl.uniform3f(p.u.uTint, o.tint ? o.tint[0] : 1, o.tint ? o.tint[1] : 1, o.tint ? o.tint[2] : 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // 手前の絵と光を送る
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tFg); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, o.fg);
    gl.bindTexture(gl.TEXTURE_2D, tGlow); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, o.glow);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    // 光のにじみ
    gl.useProgram(progBl); gl.viewport(0, 0, 240, 135); gl.bindFramebuffer(gl.FRAMEBUFFER, fbB[0]); bind(0, tGlow, progBl, 'tS'); gl.uniform2f(progBl.u.uD, 1 / 150, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbB[1]); bind(0, texB[0], progBl, 'tS'); gl.uniform2f(progBl.u.uD, 0, 1 / 84); gl.drawArrays(gl.TRIANGLES, 0, 3);
    // 仕上げ
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.useProgram(progFx); p = progFx;
    bind(0, texBg, p, 'tBg'); bind(1, tNoise, p, 'tNoise'); bind(2, tFg, p, 'tFg'); bind(3, tGlow, p, 'tGlow'); bind(4, texB[1], p, 'tBl');
    f1(p, 'uTime', o.time); f1(p, 'uBoil', o.boil); f1(p, 'uErase', o.erase == null ? -999 : o.erase); f1(p, 'uReveal', o.reveal == null ? 1 : o.reveal); if (p.u.uRev) gl.uniform2f(p.u.uRev, o.rev ? o.rev[0] : 700, o.rev ? o.rev[1] : 300);
    if (p.u.uHud) { var hd = o.hud || [0, 0, -1, -1]; gl.uniform4f(p.u.uHud, hd[0], hd[1], hd[2], hd[3]); } f1(p, 'uSat', o.sat == null ? 1 : o.sat); f1(p, 'uDark', o.dark || 0); f1(p, 'uFlash', o.flash || 0); f1(p, 'uGlow', A.glowK == null ? 0.42 : A.glowK); f1(p, 'uBloom', A.bloomK == null ? 0.3 : A.bloomK); f1(p, 'uVig', Math.max(A.vig == null ? 0.16 : A.vig * 0.6, o.vig || 0)); f1(p, 'uCam', o.cam); f1(p, 'uNow', o.nowX == null ? C.NOW_X : o.nowX); if (p.u.uView != null) gl.uniform4f(p.u.uView, o.view[0], o.view[1], o.view[2], o.pan || 0); lampU(p, o);
    v3(p, 'uPaper', K.wc.hex(A.pal.paper)); v3(p, 'uFlashC', o.flashC || [255, 250, 235]); v3(p, 'uDarkC', o.darkC || [20, 18, 30]);
    gl.drawArrays(gl.TRIANGLES, 0, 3); return true;
  };
  G.finish = function () { if (gl) { var b = new Uint8Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); } };
})(typeof window !== 'undefined' ? window : globalThis);

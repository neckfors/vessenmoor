/* Vessenmoor - the picture. Sprites carry colour, normal and height, so every pixel has a place in the
 * room and is lit there: shapes first, then one soft shadowed pass per light, then mist, bloom and tone. */
(function () {
  'use strict';
  const VM = window.VM, G = VM.gl = {}, UP = 78.4, ANG = 512, MAXL = 28, PARTS = 2500, LEVELS = 5;
  let gl, cv, P = {}, B = {}, W = 0, H = 0, F = {}, world = null, T = {}, quad;
  const view = VM.view = { x: 0, y: 0, zoom: 1, w: 1, h: 1, css: 1 };
  G.UP = UP;

  const HEAD = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n';
  const SPACE = `
const vec3 RI=vec3(.70711,-.70711,0.),UPV=vec3(-.35355,-.35355,.86603),CA=vec3(.61237,.61237,.5);
vec3 toWorld(vec3 n){return RI*n.x+UPV*n.y+CA*n.z;}
vec3 toView(vec3 n){return vec3(dot(n,RI),dot(n,UPV),dot(n,CA));}
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float fbm(vec2 p){return vn(p)*.5+vn(p*2.1+7.3)*.27+vn(p*4.3+3.1)*.15+vn(p*8.7)*.08;}
`;
  const OUTS = 'layout(location=0)out vec4 oC;layout(location=1)out vec4 oD;layout(location=2)out vec4 oE;\n';
  const DEPTH = 'float zd(float h){return clamp((12.-h)/16.,0.,1.);}\n';
  const VS_FULL = HEAD + 'layout(location=0)in vec2 a;out vec2 v;void main(){v=a;gl_Position=vec4(a*2.-1.,0,1);}';

  /* one sprite; two neighbouring frames can melt into each other */
  const VS_SPR = HEAD + `layout(location=0)in vec2 a;uniform vec4 uR,uUV,uV;uniform vec2 uRes;out vec2 v,q;
void main(){q=a;v=uUV.xy+a*uUV.zw;vec2 p=((uR.xy+a*uR.zw)-uV.xy)*uV.z;gl_Position=vec4(p.x/uRes.x*2.,-p.y/uRes.y*2.,0,1);}`;
  const FS_SPR = HEAD + SPACE + DEPTH + OUTS + `in vec2 v,q;uniform sampler2D uC,uD;uniform vec2 uH,uRimD;uniform float uZ,uA,uFlash,uGhost,uGlow,uMix,uDis,uFrz,uBump;
uniform vec3 uTint,uRimC,uBurn;uniform vec4 uRim,uLine,uUV,uUV2,uQa,uQb,uR;uniform vec2 uHb,uOff;
/* On the outline the shape sheet has already begun to fade into nothing, so shape and colour are weighted by coverage: smooth when magnified, no dark crumbs. */
vec4 pick(vec4 uv,vec4 r,out vec3 d){vec2 t=(q-r.xy)/r.zw;vec2 k=step(vec2(0),t)*step(t,vec2(1));vec2 w=uv.xy+clamp(t,0.,1.)*uv.zw;vec4 c=texture(uC,w);
 if(c.a>.985||c.a<.03)d=texture(uD,w).rgb;else{ivec2 z=textureSize(uC,0);vec2 f=w*vec2(z)-.5,fl=floor(f);f-=fl;vec4 s=vec4(0);
  for(int i=0;i<4;i++){ivec2 e=ivec2(i&1,i>>1);vec4 t=texelFetch(uC,clamp(ivec2(fl)+e,ivec2(0),z-1),0);vec2 m=mix(1.-f,f,vec2(e));s+=vec4(t.rgb*t.a,t.a)*m.x*m.y;}c.rgb=s.rgb/max(s.a,.001);
  vec4 m=vec4(0);for(int i=0;i<9;i++){vec2 o=vec2(i%3-1,i/3-1),p=w+o*1.6/vec2(z);float a=texture(uC,p).a;a*=a;a=a*a*exp(-dot(o,o)*.5)+1e-5;m+=vec4(texture(uD,p).rgb*a,a);}d=m.rgb/m.a;}
 return c*k.x*k.y;}
void main(){vec3 d;vec4 c=pick(uUV,uQa,d);
 if(uMix>0.){vec3 d2;vec4 c2=pick(uUV2,uQb,d2);float wa=c.a*(1.-uMix),wb=c2.a*uMix;d=(d*wa+d2*wb)/max(wa+wb,.001);c=vec4((c.rgb*wa+c2.rgb*wb)/max(wa+wb,.001),wa+wb);}
 float a=c.a*uA;if(a<.04)discard;
 vec3 col=pow(c.rgb,vec3(2.2));
 vec2 n=(d.rg-.5)/.46;vec2 hr=mix(uH,uHb,uMix);float h=mix(hr.x,hr.y,d.b)+uZ,g=smoothstep(1.55,1.9,n.x+n.y);n*=mix(uBump,1.,g);
 float nz=sqrt(max(0.,1.-min(1.,dot(n,n))));gl_FragDepth=zd(h+.02);
 if(uGhost>0.){oC=vec4(0);oD=vec4(0);oE=vec4(vec3(.022,.033,.05)*(1.2-nz)*uGhost*a,0);return;}
 vec3 e=vec3(0);vec2 sp=q*uR.zw+uOff;
 if(uFrz>0.){float l=dot(col,vec3(.4)),fr=vn(sp*.35)*.6+vn(sp*1.1)*.4;col=mix(col,vec3(.2,.33,.46)*(.35+l*2.2)+vec3(.3,.38,.44)*smoothstep(.45,.75,fr+n.y*.25)*.7,uFrz*.85);e+=vec3(.02,.05,.09)*uFrz*pow(1.-nz,2.);}
 if(uDis>0.){float m=fbm(sp*.055)*.8+d.b*-.25+.22,t=uDis*1.12-.06,k=m-t;if(k<0.)discard;col*=mix(.12,1.,smoothstep(0.,.22,k));e+=uBurn*(smoothstep(.05,.0,k)*3.2+smoothstep(.13,.02,k)*.35)*smoothstep(0.,.08,uDis);}
 e+=col*g*uGlow+vec3(1.,.9,.8)*uFlash*(.22+col*1.4);
 float ed=pow(1.-nz,2.2)*(1.-g);
 e+=uRim.rgb*uRim.a*ed*smoothstep(-.3,.7,n.y*.8-n.x*.6)*(.35+col*2.);
 e+=uRimC*pow(1.-nz,1.5)*smoothstep(.0,.9,dot(n,uRimD))*(.12+col*2.4)*(1.-g);
 if(uLine.a>0.){vec2 px=1.6/vec2(textureSize(uC,0)),w=uUV.xy+clamp((q-uQa.xy)/uQa.zw,0.,1.)*uUV.zw;float m=min(min(texture(uC,w+vec2(px.x,0)).a,texture(uC,w-vec2(px.x,0)).a),min(texture(uC,w+vec2(0,px.y)).a,texture(uC,w-vec2(0,px.y)).a));e+=uLine.rgb*uLine.a*(1.-smoothstep(.1,.75,m));}
 oC=vec4(col*uTint*(1.-g*.8)*a,a);float b=step(.5,c.a)*smoothstep(.45,.95,uA);oD=vec4(mix(n,vec2(0.,.3),g)*b,h*b,b);oE=vec4(e*a,a);}`;

  /* flames: additive, no body */
  const FS_FLAME = HEAD + DEPTH + OUTS + `in vec2 v;uniform sampler2D uC;uniform vec3 uTint;uniform float uA,uZ;uniform vec4 uCell;
void main(){vec2 q=clamp(v,vec2(.004),vec2(.996));vec3 c=pow(texture(uC,uCell.xy+q*uCell.zw).rgb,vec3(2.2))*uTint*uA;gl_FragDepth=zd(uZ);oC=vec4(0);oD=vec4(0);oE=vec4(c,0);}`;

  /* soft dark patch below things that stand on the ground, and other flat marks */
  const FS_BLOB = HEAD + DEPTH + OUTS + `in vec2 v;uniform vec3 uTint;uniform float uA;
void main(){float r=length(v*2.-1.);float a=smoothstep(1.,.1,r)*uA;if(a<.004)discard;gl_FragDepth=zd(.09);oC=vec4(uTint*a,a);oD=vec4(0);oE=vec4(0);}`;

  /* the ring under a person or thing being pointed at */
  const FS_RING = HEAD + DEPTH + OUTS + `in vec2 v;uniform vec3 uTint;uniform float uA;
void main(){float r=length(v*2.-1.);float a=smoothstep(.1,.0,abs(r-.84))*uA+smoothstep(.84,.3,r)*step(r,.84)*uA*.12;if(a<.004)discard;gl_FragDepth=zd(.1);oC=vec4(0);oD=vec4(0);oE=vec4(uTint*a,0);}`;

  /* what a fight leaves on the floor: 0 blood, 1 scorch, 2 frost, 3 crack, 4 dust */
  const FS_MARK = HEAD + SPACE + DEPTH + OUTS + `in vec2 v;uniform vec4 uM;uniform float uA,uSeed;uniform float uT;
float cr(vec2 p,float w){vec2 i=floor(p),f=fract(p);float a=8.,b=8.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y);float h=hash(i+g+uSeed);vec2 r=g+vec2(h,fract(h*57.3))-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return smoothstep(w,0.,sqrt(b)-sqrt(a));}
void main(){vec2 p=v*2.-1.;float c=cos(uM.y),s=sin(uM.y);p=vec2(p.x*c-p.y*s,p.x*s+p.y*c);float r=length(p),t=atan(p.y,p.x);int k=int(uM.x);if(r>1.)discard;
 vec3 col=vec3(0),e=vec3(0);float a=0.,n=fbm(p*3.+uSeed*7.);
 if(k==0){float sp=vn(vec2(t*2.6+uSeed*9.,uSeed*3.));a=smoothstep(.06,-.04,r-(.28+.34*sp*sp+.3*(n-.4)));vec2 q=p*5.+uSeed*13.,i=floor(q);float h=hash(i);a=max(a,smoothstep(.3*h,.3*h-.12,length(fract(q)-.5))*step(.62,h)*smoothstep(1.,.5,r));col=mix(vec3(.05,.003,.002),vec3(.016,.002,.0015),smoothstep(.2,.7,n));a*=.92;}
 else if(k==1){float b=smoothstep(1.,.15,r+(n-.45)*.8);a=b*.88;col=vec3(.006,.005,.0045);float g=cr(p*4.5,.09)*smoothstep(.85,.1,r+(n-.4)*.6);float w=.6+.4*sin(uT*3.+n*20.);e=vec3(2.6,.62,.09)*g*uM.z*w+vec3(.5,.09,.01)*b*b*uM.z*uM.z*.5;}
 else if(k==2){float f=.5+.5*sin(t*12.+n*8.),b=smoothstep(1.,.3,r+(n-.4)*.7+f*.12);a=b*(.35+.4*cr(p*5.,.12)+.25*vn(p*30.));col=vec3(.34,.44,.52);}
 else if(k==3){float b=smoothstep(1.,.2,r+(n-.4)*.5);a=max(cr(p*3.2,.075)*b,b*.22);col=vec3(.004);e=vec3(1.6,.4,.06)*cr(p*3.2,.05)*b*uM.z;}
 else{a=smoothstep(1.,.1,r+(n-.4)*.7)*.4;col=vec3(.11,.1,.085)*(.6+n);}
 a*=uA;if(a<.006)discard;gl_FragDepth=zd(.085);oC=vec4(col*a,a);oD=vec4(0);oE=vec4(e*uA,0);}`;

  /* ground and walls */
  const VS_W = HEAD + `layout(location=0)in vec3 a;layout(location=1)in vec4 b;uniform vec4 uV;uniform vec2 uRes;uniform sampler2D uTall;uniform float uTop;
out vec3 w;flat out vec2 k;out float th;void main(){float t=texelFetch(uTall,ivec2(b.zw),0).r*uTop;float z=a.z*t;w=vec3(a.xy,z);k=b.xy;th=t;
vec2 s=vec2((a.x-a.y)*64.,(a.x+a.y)*32.-z*${UP});vec2 p=(s-uV.xy)*uV.z;gl_Position=vec4(p.x/uRes.x*2.,-p.y/uRes.y*2.,0,1);}`;
  const FS_CRYPT = HEAD + SPACE + DEPTH + OUTS + `in vec3 w;flat in vec2 k;in float th;uniform sampler2D uF,uFn,uWl,uWn,uOcc;uniform float uN,uT;
void main(){vec3 c,n;float h=w.z,wet=0.;
 if(k.x<.5){vec2 uv=vec2(w.x,-w.y)/8.;c=pow(texture(uF,uv).rgb,vec3(2.2));vec3 d=texture(uFn,uv).rgb;n=vec3((d.rg-.5)/.46*vec2(1,-1),0);n.z=sqrt(max(.05,1.-dot(n.xy,n.xy)));h=mix(-.1,.06,d.b);
  float m=fbm(w.xy*.31),big=fbm(w.xy*.115+17.),st=fbm(w.xy*1.3+40.);
  c*=.42+.95*m;c*=mix(vec3(1.22,1.02,.8),vec3(.7,.86,.98),smoothstep(.3,.62,big));c*=mix(1.,.5,smoothstep(.52,.72,st)*.8);
  float moss=smoothstep(.52,.7,fbm(w.xy*.55+9.)+(.5-d.b)*.35);c=mix(c,vec3(.028,.036,.015)*(.6+st),moss*.62);
  float pool=smoothstep(.5,.62,fbm(w.xy*.24+31.)+(.55-d.b)*.24);wet=max(pool,.22*smoothstep(.35,.7,big));wet*=1.-moss*.6;
  c*=mix(1.,.42,pool);n=normalize(mix(n,vec3((vn(w.xy*3.+uT*.12)-.5)*.05,(vn(w.xy*3.+9.-uT*.1)-.5)*.05,1.),pool*.86));
  float o=texture(uOcc,w.xy/uN).r;c*=1.-.72*o*o;}
 else if(k.x<2.5){float al=k.x<1.5?-w.y:w.x;vec2 uv=vec2(al/8.,1.-w.z/2.6);vec3 d=texture(uWn,uv).rgb;c=pow(texture(uWl,uv).rgb,vec3(2.2));vec2 q=(d.rg-.5)/.46;float nz=sqrt(max(.05,1.-dot(q,q)));
  n=k.x<1.5?vec3(nz,-q.x,q.y):vec3(q.x,nz,q.y);float s=fbm(vec2(al*.7,w.z*1.3)+w.xy*.13),big=fbm(vec2(al*.16+5.,w.z*.3));c*=.4+1.05*s;c*=mix(vec3(1.18,1.,.82),vec3(.74,.88,.98),smoothstep(.3,.62,big));c*=mix(.3,1.,smoothstep(0.,.5,w.z));
  float run=smoothstep(.5,.72,vn(vec2(al*2.7,w.z*.35+big*3.))*.7+big*.5);c*=mix(1.,.5,run);wet=run*.55;
  c=mix(c,vec3(.026,.034,.014)*(.5+s),smoothstep(.48,.7,fbm(vec2(al*1.9,w.z*.6)+3.))*smoothstep(1.3,.0,w.z)*.75);
  c*=mix(.5,1.,smoothstep(0.,.16,th-w.z));}
 else{float r=fbm(w.xy*5.),lo=smoothstep(1.6,.5,th),j=min(min(fract(w.x*2.),fract(w.y*2.)),.12)/.12;c=mix(vec3(.007,.0065,.006),vec3(.075,.068,.058)*(.45+.55*j),lo)*(.3+1.4*r);n=normalize(vec3(vn(w.xy*9.)-.5,vn(w.xy*9.+5.)-.5,1.));}
 if(k.y>.5){c=vec3(.003);n=vec3(0,0,1);wet=0.;}
 vec3 v=toView(n);gl_FragDepth=zd(h);oC=vec4(c,1);oD=vec4(v.xy,h,1);oE=vec4(0,0,0,1.-wet);}`;
  const FS_VILL = HEAD + SPACE + DEPTH + OUTS + `in vec3 w;flat in vec2 k;in float th;uniform sampler2D uF,uFn,uWl,uWn,uC2,uC2n,uMask,uOcc;uniform float uN,uT;
vec3 nm(vec3 q){vec3 n=vec3((q.rg-.5)/.46*vec2(1,-1),0);n.z=sqrt(max(.05,1.-dot(n.xy,n.xy)));return n;}
void pk(sampler2D c,sampler2D d,vec2 u,float m,out vec3 o,out vec3 n,out float h){vec2 z=u*1.31+vec2(.37,.61);vec3 a=texture(d,u).rgb,b=texture(d,z).rgb;m=smoothstep(.42,.58,m+(b.b-a.b)*.4);vec3 q=mix(a,b,m);n=nm(q);h=q.b;o=pow(mix(texture(c,u).rgb,texture(c,z).rgb,m),vec3(2.2));}
vec2 rip(vec2 p,float t){vec2 i=floor(p),f=fract(p);float h=hash(i),x=t*1.15+h*9.,u=fract(x);h=hash(i+floor(x));vec2 d=f-vec2(.3+.4*h,.3+.4*fract(h*31.7));float r=length(d);return d/max(r,.01)*sin((r-u*.42)*46.)*smoothstep(.09,.0,abs(r-u*.42))*(1.-u);}
void main(){vec2 uv=vec2(w.x,-w.y)/8.;vec4 m=texture(uMask,w.xy/uN);vec3 n0,n1,n2,g,d,s;float h0,h1,h2,sw=fbm(w.xy*.47+60.);
 pk(uF,uFn,uv,sw,g,n0,h0);pk(uWl,uWn,uv,sw,d,n1,h1);vec3 sn=texture(uC2n,uv).rgb;s=pow(texture(uC2,uv).rgb,vec3(2.2));n2=nm(sn);h2=sn.b;float f=fbm(w.xy*1.1),q=fbm(w.xy*3.7+8.),big=fbm(w.xy*.14+3.);
 float km=smoothstep(.42,.58,m.r+(q-.5)*.8+(h0-.5)*-.25),kc=smoothstep(.45,.6,m.g+(h2-.5)*.7+(q-.5)*.5);
 g*=(.4+f)*mix(vec3(1.18,1.,.62),vec3(.62,.86,.72),smoothstep(.34,.6,big));d*=(.45+.95*f)*mix(vec3(1.15,.95,.74),vec3(.8,.86,.9),smoothstep(.36,.62,sw));
 g=mix(vec3(dot(g,vec3(.3,.59,.11))),g,.5)*vec3(.74,.88,.95);d=mix(vec3(dot(d,vec3(.3,.59,.11))),d,.5)*vec3(.8,.86,.92);
 vec3 c=mix(g,d,km),n=mix(n0,n1,km);c=mix(c,s*(.42+1.*f)*mix(vec3(.92,.92,.9),vec3(.7,.8,.86),smoothstep(.4,.62,sw)),kc);n=normalize(mix(n,n2,kc));
 float pud=smoothstep(.52,.62,fbm(w.xy*.45+3.)+m.b*.5+(.5-h1)*.16)*km*(1.-kc);pud=max(pud,smoothstep(.54,.64,fbm(w.xy*.6+71.)+(.5-h2)*.3)*kc);
 float wet=max(pud,max(km*.24,kc*.42)*(.55+.6*f));c*=mix(1.,.34,pud);vec2 rp=pud>.05?rip(w.xy*2.3,uT)+rip(w.xy*1.7+4.3,uT*.9):vec2(0);
 n=normalize(mix(n,vec3(rp*.3+(vec2(vn(w.xy*4.+uT*.5),vn(w.xy*4.+7.-uT*.4))-.5)*.07,1.),pud*.93));
 float o=texture(uOcc,w.xy/uN).r;c*=1.-.6*o;c*=1.-m.a;
 vec2 eb=min(w.xy,uN-w.xy);float ed=smoothstep(.2,5.5,min(eb.x,eb.y)+(f-.5)*3.);c*=ed*ed;wet*=ed;
 vec3 v=toView(n);gl_FragDepth=zd(0.);oC=vec4(c,1);oD=vec4(v.xy,-.02-pud*.02,1);oE=vec4(0,0,0,1.-wet);}`;

  /* sparks, blood, smoke, ice */
  const VS_P = HEAD + `layout(location=0)in vec2 a;layout(location=1)in vec4 i0;layout(location=2)in vec4 i1;layout(location=3)in vec4 i2;uniform vec4 uV;uniform vec2 uRes;out vec2 v;out vec4 c;flat out vec2 q;
void main(){vec2 s=vec2((i0.x-i0.y)*64.,(i0.x+i0.y)*32.-i0.z*${UP});float cs=cos(i1.z),sn=sin(i1.z);vec2 o=(a*2.-1.)*i1.xy;o=vec2(o.x*cs-o.y*sn,o.x*sn+o.y*cs);v=a*2.-1.;c=i2;q=vec2(i1.w,i0.z);
vec2 p=(s+o-uV.xy)*uV.z;gl_Position=vec4(p.x/uRes.x*2.,-p.y/uRes.y*2.,0,1);}`;
  const FS_P = HEAD + SPACE + DEPTH + OUTS + `in vec2 v;in vec4 c;flat in vec2 q;uniform float uT;
void main(){float r=length(v);gl_FragDepth=zd(q.y+.25);
 if(q.x<.5){float a=pow(max(0.,1.-r),1.6);oC=oD=vec4(0);oE=vec4(c.rgb*c.a*a,0);}
 else if(q.x<1.5){float a=step(r,.95)*c.a;if(a<.02)discard;oC=vec4(c.rgb*a,a);oD=vec4(v*.7*vec2(1,-1)*a,q.y*a,a);oE=vec4(0,0,0,a*.4);}
 else if(q.x<2.5){float n=vn(v*2.3+q.y*3.+c.rg*40.);float a=smoothstep(1.,.2,r+(n-.5)*.7)*c.a;if(a<.01)discard;oC=vec4(c.rgb*a,a);oD=vec4(0.);oE=vec4(0,0,0,a*.6);}
 else if(q.x>3.5&&q.x<4.5){vec2 p=v;float a=step(abs(p.x)+abs(p.y)*.7+p.x*p.y*.5,.82)*step(abs(p.y),.9)*c.a;if(a<.02)discard;float f=p.y>p.x*.4?1.:-1.;oC=vec4(c.rgb*(f>0.?.75:1.15)*a,a);oD=vec4(vec2(.35*f,f*-.45+.2)*a,q.y*a,a);oE=vec4(0,0,0,a);}
 else if(q.x>4.5){float a=smoothstep(1.,.2,r)*c.a;if(a<.01)discard;gl_FragDepth=zd(.09);oC=vec4(0,0,0,a);oD=vec4(0);oE=vec4(0);}
 else{float a=smoothstep(1.,.0,abs(v.y))*smoothstep(1.,.75,abs(v.x));float core=smoothstep(.35,.0,abs(v.y));oC=oD=vec4(0);oE=vec4((c.rgb*a*a+vec3(core)*.9)*c.a,0);}}`;

  /* one light */
  const VS_L = HEAD + `layout(location=0)in vec2 a;uniform vec4 uBox;out vec2 v;void main(){v=mix(uBox.xy,uBox.zw,a);gl_Position=vec4(v*2.-1.,0,1);}`;
  const POS = `uniform vec4 uV;uniform vec2 uRes;vec3 place(vec2 t,float h){vec2 s=(t-.5)*uRes*vec2(1,-1)/uV.z+uV.xy;float d=s.x/64.,q=(s.y+h*${UP})/32.;return vec3((q+d)*.5,(q-d)*.5,h);}\n`;
  const NRM = 'vec3 nv=vec3(g.rg,sqrt(max(0.,1.-min(1.,dot(g.rg,g.rg))))),n=toWorld(nv);';
  /* Seven looks into the reach map give the wall shadow its soft edge, a wider reading of the same seven gives the
   * light that crawls round corners. Alpha carries the shine: on floors it is pulled into a streak towards the eye. */
  const FS_L = HEAD + SPACE + POS + `in vec2 v;out vec4 o;uniform sampler2D uD,uPolar;uniform vec3 uL,uCol;uniform float uRad,uRow,uSoft;uniform int uCount;uniform vec4 uCast[12];
void main(){vec4 g=texelFetch(uD,ivec2(gl_FragCoord.xy),0);if(g.a<.02)discard;vec3 p=place(v,g.b),l=uL-p;float d=length(l);if(d>uRad)discard;
 ${NRM}l/=max(d,.001);
 float x=d/uRad,win=1.-x*x;win*=win;float at=win/(1.+d*d*.19),up=step(.2,p.z)*smoothstep(.55,.9,n.z)*max(0.,p.z+.55-uL.z),nl=max(0.,dot(n,normalize(l*d+vec3(0,0,up)))*.88+.12)*(up>0.?.9:1.),s=1.,sb=1.;vec2 q=p.xy-uL.xy;float dd=length(q);
 if(uRow>=0.){float an=atan(q.y,q.x)/6.28318+.5,j=ign(gl_FragCoord.xy)-.5,wd=uSoft*clamp(1.2/(dd+.4),.1,1.),top=.3+step(.2,p.z)*step(.8,n.z)*1.1;s=sb=0.;
  for(int i=0;i<7;i++){float t=fract(an+(float(i)-3.+j)*wd/7.),D=texelFetch(uPolar,ivec2(int(t*${ANG}.),int(uRow)),0).r;s+=smoothstep(.0,.22,D+top-dd);sb+=smoothstep(0.,1.5,D+1.15-dd);}s/=7.;sb/=7.;}
 if(sb<=.003)discard;
 vec2 ab=uL.xy-p.xy;float L2=max(dot(ab,ab),.0001);
 for(int i=0;i<uCount;i++){vec4 c=uCast[i];vec2 pc=c.xy-p.xy;if(dot(pc,pc)<c.z*c.z*1.7||(up>0.&&c.w<p.z+.45))continue;float t=clamp(dot(pc,ab)/L2,0.,1.),e=length(ab*t-pc),pe=.04+.34*t*(1.-t*.4),k=smoothstep(c.z-pe,c.z+pe,e),hz=mix(p.z,uL.z,t);k=max(k,smoothstep(c.w-.25,c.w+.2,hz));s*=mix(1.,k,.92);}
 float sp;if(g.b<.12){float a=dot(l,RI)-nv.x*1.1,u=max(0.,dot(l,vec3(-.61237,-.61237,.5))-(nv.y-.86)*.35);sp=exp(-a*a*110.)*pow(min(u,1.),7.)*win/(1.+d*d*.07);}else sp=pow(max(0.,dot(n,normalize(l+CA))),34.)*at;
 o=vec4(uCol*at*(nl*s+.13*sb),dot(uCol,vec3(.33))*s*sp);}`;

  /* The air: drifting mist, moon beams, and what every light does to the dust between the stone and the eye.
   * Drawn small and blurred. Walking up a sight line is only a change of height, as the view has no perspective. */
  const FS_MIST = HEAD + SPACE + POS + `in vec2 v;out vec4 o;uniform sampler2D uD;uniform vec3 uMist,uMoon;uniform float uT,uFog;
void main(){float h=max(texture(uD,v).b,0.),j=ign(gl_FragCoord.xy),f=0.,b=0.;
 for(int i=0;i<4;i++){float z=h+(float(i)+j)*.45;vec2 w=place(v,z).xy;f+=vn(w*.42+vec2(uT*.05,-uT*.03))*vn(w*1.1-vec2(uT*.07,uT*.04)+z)*exp(-z*1.5);}
 f*=1.5;if(uMoon.b>0.)for(int i=0;i<6;i++){float z=h+(float(i)+j)*.8;vec3 w=place(v,z);vec2 m=w.xy+vec2(.55,-.35)/.75*z;b+=smoothstep(.52,.86,vn(m*.55+vec2(uT*.02,3.)))*smoothstep(.35,.7,vn(m*.13+20.))*(.35+.65*vn(w.xy*.9+vec2(uT*.1,z)))*exp(-z*.22);}
 o=vec4((uMist*f+uMoon*b*.3)*uFog,min(.6,f*uFog*.35));}`;
  const FS_AIR = HEAD + SPACE + POS + `in vec2 v;out vec4 o;uniform sampler2D uD,uPolar;uniform vec3 uL,uCol;uniform float uRad,uRow,uT,uDust;uniform int uCount;uniform vec4 uCast[12];
void main(){float h=max(texture(uD,v).b,0.),j=ign(gl_FragCoord.xy+uRow*7.),top=max(uL.z+1.3,2.2),st=(top-h)/7.,a=0.;if(st<=0.)discard;
 for(int i=0;i<7;i++){vec3 p=place(v,h+(float(i)+j)*st),l=uL-p;float d2=dot(l,l),x=d2/(uRad*uRad);if(x>=1.)continue;vec2 q=p.xy-uL.xy;float dd=length(q),s=1.;
  if(uRow>=0.)s=smoothstep(-.1,.15,texelFetch(uPolar,ivec2(int(fract(atan(q.y,q.x)/6.28318+.5)*${ANG}.),int(uRow)),0).r-dd);
  if(s<=0.)continue;float L2=max(dot(q,q),.0001);
  for(int k=0;k<uCount;k++){vec4 c=uCast[k];vec2 pc=c.xy-p.xy;float t=clamp(-dot(pc,q)/L2,0.,1.);if(mix(p.z,uL.z,t)<c.w)s*=mix(.12,1.,smoothstep(c.z*.6,c.z*1.5,length(-q*t-pc)));}
  a+=s*(1.-x)*(1.-x)/(d2+.22)*(.35+1.1*vn(p.xy*1.3+vec2(uT*.13,-uT*.09))*vn(vec2(p.x+p.y,p.z*1.7-uT*.22)*1.9)*1.6);}
 o=vec4(uCol*a*st*uDust,0);}`;

  /* everything together */
  const FS_C = HEAD + SPACE + POS + `in vec2 v;out vec4 o;uniform sampler2D uC,uD,uE,uLt,uSeen,uAir;uniform vec3 uAmb,uSky,uMoon;uniform float uN,uWet,uAo;
void main(){ivec2 ip=ivec2(gl_FragCoord.xy);vec4 c=texelFetch(uC,ip,0),g=texelFetch(uD,ip,0),e=texelFetch(uE,ip,0),l=texelFetch(uLt,ip,0);vec3 p=place(v,g.b);${NRM}
 float ao=0.;if(uAo>0.){float j=ign(gl_FragCoord.xy)*6.283;for(int i=0;i<8;i++){float r=sqrt((float(i)+.6)/8.)*52.,a=j+float(i)*2.4;vec2 t=v+vec2(cos(a),sin(a))*r*uV.z/uRes;vec4 k=texture(uD,t);vec3 q=place(t,k.b)-p;float L=length(q)+.02;ao+=max(0.,dot(n,q)/L-.16)*smoothstep(.95,.1,L)*k.a;}ao=min(.85,ao*.3);}
 vec3 li=l.rgb*(1.-ao*.55)+(uAmb+uSky*(.5+.5*n.z+step(.5,uN)*smoothstep(1.2,2.4,p.z)*(max(0.,n.z)*4.+.8))+uMoon*max(0.,dot(n,normalize(vec3(-.55,.35,.75)))))*(1.-ao);
 float wet=(1.-e.a)*uWet;vec3 lc=l.rgb/(max(max(l.r,l.g),l.b)+.001);vec4 air=texture(uAir,v);
 vec3 r=(c.rgb*li+lc*l.a*wet)*(1.-air.a)+air.rgb;
 float s=1.;if(uN>0.)s=g.a<.5?0.:smoothstep(.12,.85,texture(uSeen,p.xy/uN).r);
 if(s>0.)s*=.12+.88*smoothstep(.05,.7,texture(uSeen,(p.xy+.9)/uN).r);
 o=vec4(r*s+e.rgb*max(s,step(uN,.5)),1);}`;

  /* Standing water shows what stands behind it. Fires have no body to hit, so their light is gathered on the way. */
  const FS_REFL = HEAD + SPACE + POS + `in vec2 v;out vec4 o;uniform sampler2D uS,uD,uE;uniform float uWet;
void main(){o=vec4(0,0,0,1);vec4 g=texture(uD,v);float wet=(1.-texture(uE,v).a)*uWet;if(g.b>.12||wet<.12||g.a<.5)return;float j=ign(gl_FragCoord.xy);vec3 c=vec3(0),f=c;bool hit=false;
 for(int i=0;i<16;i++){float t=.06+(float(i)+j)*.21;t*=1.+t*.12;vec2 u=v+vec2(g.r*26.*min(t,1.5),${UP}*t*(1.+(g.g-.866)*.12))*uV.z/uRes;if(u.y>.995)break;float z=.5*t,b=texture(uD,u).b;
  f+=min(texture(uE,u).rgb,vec3(5.))*.1*exp(-t*.3);if(!hit&&b>z-.08&&b<z+.5&&b>.12){hit=true;c=min(texture(uS,u).rgb,vec3(3.))*exp(-t*.28);}}
 o.rgb=(c*.62+f)*smoothstep(.1,.9,wet);}`;

  const FS_DOWN = HEAD + 'in vec2 v;out vec4 o;uniform sampler2D uS;uniform vec2 uP;uniform float uK;void main(){vec3 c=vec3(0);float w=0.;for(int i=0;i<4;i++){vec3 s=min(texture(uS,v+uP*(vec2(i&1,i>>1)*2.-1.)).rgb,vec3(9.));float k=uK>0.?1./(1.+max(s.r,max(s.g,s.b))):1.;c+=s*k;w+=k;}c/=w;float m=max(c.r,max(c.g,c.b));o=vec4(uK>0.?c*smoothstep(uK*.3,uK*2.4,m):c,1);}';
  const FS_UP = HEAD + 'in vec2 v;out vec4 o;uniform sampler2D uS;uniform vec2 uP;uniform float uK;void main(){vec3 c=texture(uS,v).rgb*4.;for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)*2.-1.;c+=texture(uS,v+uP*d).rgb;c+=2.*texture(uS,v+uP*(i<2?vec2(d.x,0):vec2(0,d.x))).rgb;}o=vec4(c*uK/16.,1);}';
  const FS_BLUR = HEAD + 'in vec2 v;out vec4 o;uniform sampler2D uS;uniform vec2 uP;void main(){vec4 c=texture(uS,v)*.227;c+=(texture(uS,v+uP*1.385)+texture(uS,v-uP*1.385))*.316;c+=(texture(uS,v+uP*3.23)+texture(uS,v-uP*3.23))*.0703;o=c;}';
  const FS_END = HEAD + SPACE + `in vec2 v;out vec4 o;uniform sampler2D uS,uB,uAir;uniform float uT,uGam,uHurt,uExp,uFade,uFlash,uBend,uRain,uDust;uniform vec2 uRes,uMood;uniform vec4 uV,uWave,uHz[10];uniform int uHn;
vec3 tone(vec3 x){return clamp(x*(2.51*x+.02)/(x*(2.43*x+.62)+.12),0.,1.);}
float drops(vec2 s,vec2 c,float sp,float k){s.x+=s.y*.1;s.y-=uT*sp;vec2 q=s/c;float id=floor(q.x);q.y+=hash(vec2(id,k))*17.;float h=hash(vec2(id,floor(q.y)+k));vec2 f=fract(q);return step(.72,h)*smoothstep(.5*1.5/c.x*2.,0.,abs(f.x-.5))*smoothstep(0.,.5,f.y)*smoothstep(1.,.75,f.y);}
float mote(vec2 s,float c,float k){s+=vec2(sin(uT*.21+k)*30.+uT*5.,cos(uT*.17+k)*18.-uT*(4.+k));vec2 q=s/c,i=floor(q);float h=hash(i+k);vec2 p=vec2(.2)+.6*vec2(h,fract(h*91.7))+.12*vec2(sin(uT*.7+h*40.),cos(uT*.6+h*70.));return smoothstep(1.7,.3,length(fract(q)-p)*c)*(.4+.6*sin(uT*1.3+h*60.))*step(.35,h);}
void main(){vec2 t=v,px=gl_FragCoord.xy,q=(v-.5)*vec2(1.,.94);float rr=length(q);
 for(int i=0;i<uHn;i++){vec2 d=(v-uHz[i].xy)*uRes/uHz[i].z;float k=exp(-dot(d,d)*1.3)*uHz[i].w;if(k>.01){vec2 w=px/uV.z;t+=k*uV.z*vec2(vn(vec2(w.x*.09,w.y*.05-uT*5.))-.5,vn(vec2(w.x*.08+9.,w.y*.06-uT*4.))-.5)*5./uRes;}}
 if(uWave.w>0.){vec2 d=(v-uWave.xy)*uRes*vec2(1,2);float r=length(d),k=(r-uWave.z)/(26.*uV.z+uWave.z*.12);t-=d/max(r,1.)*vec2(1,.5)*exp(-k*k)*uWave.w/uRes;}
 vec3 c;if(uBend>.001){vec2 b=q*rr*uBend*2./uRes,e=smoothstep(.3,.68,rr)*uBend*3.2*uV.z/uRes;c=vec3(texture(uS,t-b).r,texture(uS,t).g,texture(uS,t+b).b)*.24;for(int i=0;i<8;i++){float a=float(i)*2.4;c+=texture(uS,t+vec2(cos(a),sin(a))*e*sqrt(float(i)+1.)*.6).rgb*.095;}}else c=texture(uS,t).rgb;
 vec3 air=texture(uAir,t).rgb;vec2 s=(v-.5)*uRes*vec2(1,-1)/uV.z+uV.xy;
 if(uRain>0.)c+=(air*1.1+vec3(.016,.021,.03))*uRain*(drops(s,vec2(9.,170.),1150.,1.)*.5+drops(s*1.35,vec2(8.,150.),1000.,7.)*.35);
 if(uDust>0.)c+=min(air,vec3(1.2))*uDust*(max(0.,mote(s,58.,1.))+max(0.,mote(s*1.3,47.,5.))*.7);
 c+=texture(uB,t).rgb*.2;
 c*=uExp*(1.+uFlash*.7)*(1.-uMood.y*.62);c*=1.-smoothstep(.3-uMood.y*.16,.84,rr)*(.7+.25*uMood.y);
 c=mix(c,dot(c,vec3(.35,.5,.15))*vec3(1.75,.3,.2),uMood.x*.62);c=tone(c);
 float y=dot(c,vec3(.3,.59,.11));c=mix(vec3(y),c,1.04);c=mix(c*vec3(.86,.98,1.12),c*vec3(1.05,1.,.92),smoothstep(.0,.35,y));
 float hb=uHurt*smoothstep(.26,.8,rr+(vn(v*7.)-.5)*.1);c=mix(c,vec3(y*.7+.1,.003,.0),hb*.75);
 c=pow(max(c,0.),vec3(1./(2.2*uGam)));c+=(hash(px+fract(uT)*vec2(71.,113.))-.5)*.032*(1.-y*.7);o=vec4(c*uFade,1);}`;

  function prog(vs, fs) {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); h.src = s; if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(h)); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = { p }; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i), k = a.name.replace('[0]', ''); u[k] = gl.getUniformLocation(p, a.name); }
    return u;
  }
  const tex = (w, h, ifmt, fmt, type, data, filt = gl.LINEAR, wrap = gl.CLAMP_TO_EDGE) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, type, data || null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); return t;
  };
  const target = (...ts) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); ts.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0)); gl.drawBuffers(ts.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); return f; };
  const bind = (unit, t, loc) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); if (loc) gl.uniform1i(loc, unit); };

  /* Colour in the files is not multiplied by coverage; the sprite shader does that, so the browser must not. */
  G.texture = (img, o = {}) => {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, o.rgb ? gl.RGB8 : gl.RGBA8, o.rgb ? gl.RGB : gl.RGBA, gl.UNSIGNED_BYTE, img);
    const w = o.tile ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, o.tile === 'x' ? gl.CLAMP_TO_EDGE : w);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.tile ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (o.tile) gl.generateMipmap(gl.TEXTURE_2D);
    return { t, w: img.width, h: img.height };
  };
  G.drop = t => gl.deleteTexture(t.t);

  G.init = canvas => {
    cv = canvas; gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return false;
    gl.getExtension('OES_texture_float_linear');
    P = { spr: prog(VS_SPR, FS_SPR), flame: prog(VS_SPR, FS_FLAME), blob: prog(VS_SPR, FS_BLOB), ring: prog(VS_SPR, FS_RING), mark: prog(VS_SPR, FS_MARK), crypt: prog(VS_W, FS_CRYPT), village: prog(VS_W, FS_VILL), part: prog(VS_P, FS_P), light: prog(VS_L, FS_L), air: prog(VS_L, FS_AIR), mist: prog(VS_FULL, FS_MIST), refl: prog(VS_FULL, FS_REFL), comp: prog(VS_FULL, FS_C), down: prog(VS_FULL, FS_DOWN), up: prog(VS_FULL, FS_UP), blur: prog(VS_FULL, FS_BLUR), end: prog(VS_FULL, FS_END) };
    quad = gl.createVertexArray(); gl.bindVertexArray(quad); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    B.part = gl.createVertexArray(); gl.bindVertexArray(B.part); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); B.pbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, B.pbuf); gl.bufferData(gl.ARRAY_BUFFER, 48 * PARTS, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(1 + i); gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(1 + i, 1); }
    T.polar = tex(ANG, MAXL, gl.R32F, gl.RED, gl.FLOAT, null, gl.NEAREST); polar = new Float32Array(ANG * MAXL);
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); G.lost = true; }); canvas.addEventListener('webglcontextrestored', () => location.reload());
    return true;
  };

  /* Internal picture size follows the window; phones draw fewer pixels. */
  G.quality = 1;
  G.size = (cw, ch, dpr) => {
    const phone = Math.min(cw, ch) < 560, want = Math.min(dpr, phone ? 1.5 : 1.25) * G.quality, cap = Math.sqrt(2.6e6 / (cw * ch * want * want)), s = want * Math.min(1, cap), w = Math.max(2, Math.round(cw * s)), h = Math.max(2, Math.round(ch * s));
    view.base = Math.max(.72, Math.min(2, (phone ? Math.max(cw, ch) / 900 : ch / 800) * (phone ? 1.06 : 1.18))); view.scale = s; view.cw = cw; view.ch = ch; G.zoom(view.k || 1);
    if (w === W && h === H) return; W = w; H = h; cv.width = w; cv.height = h;
    for (const k in F) gl.deleteFramebuffer(F[k]); for (const k of ['c', 'd', 'e', 'l', 'x', 'r', 'a0', 'a1', 'm0', 'm1', 'm2', 'm3', 'm4']) if (T[k]) gl.deleteTexture(T[k]); if (T.z) gl.deleteRenderbuffer(T.z); F = {};
    T.c = tex(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, gl.NEAREST); const half = (a, b, f) => tex(a, b, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, null, f), size = n => [Math.max(1, Math.round(w / n)), Math.max(1, Math.round(h / n))];
    T.d = half(w, h, gl.NEAREST); T.e = half(w, h, gl.NEAREST); T.l = half(w, h, gl.NEAREST); T.x = half(w, h); T.qa = size(3); T.qr = size(2); T.a0 = half(...T.qa); T.a1 = half(...T.qa); T.r = half(...T.qr);
    F.g = target(T.c, T.d, T.e); T.z = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, T.z); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, T.z);
    for (const k of ['l', 'x', 'r', 'a0', 'a1']) F[k] = target(T[k]); T.qm = []; for (let i = 0; i < LEVELS; i++) { T.qm[i] = size(2 << i); T['m' + i] = half(...T.qm[i]); F['m' + i] = target(T['m' + i]); }
  };
  /* The camera's own zoom; everything that asks where a pixel lies reads the same numbers. */
  G.zoom = k => { view.k = k; view.css = view.base * k; view.zoom = view.css * view.scale; view.w = view.cw / view.css; view.h = view.ch / view.css; };

  /* Ground and walls of the live world. void_ marks cells that a sprite fills (stairs). */
  G.build = (w, void_, mask) => {
    world = w; const N = w.N, v = [], at = (x, y) => x < 0 || y < 0 || x >= N || y >= N ? 0 : void_ && void_[y * N + x] ? 3 : w.cell[y * N + x], vill = w.place === 'village';
    const q = (a, b, c, d, k, dark, x, y) => { for (const p of [a, b, c, b, d, c]) v.push(p[0], p[1], p[2], k, dark, x, y); };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const c = at(x, y);
      if (vill || c === 1) q([x, y, 0], [x + 1, y, 0], [x, y + 1, 0], [x + 1, y + 1, 0], 0, 0, x, y);
      else if (c === 2) {
        const e = at(x + 1, y), s = at(x, y + 1);
        q([x + 1, y + 1, 0], [x + 1, y, 0], [x + 1, y + 1, 1], [x + 1, y, 1], 1, e === 0 ? 1 : 0, x, y); q([x, y + 1, 0], [x + 1, y + 1, 0], [x, y + 1, 1], [x + 1, y + 1, 1], 2, s === 0 ? 1 : 0, x, y); q([x, y, 1], [x + 1, y, 1], [x, y + 1, 1], [x + 1, y + 1, 1], 3, 0, x, y);
      }
    }
    if (B.w) { gl.deleteBuffer(B.wb); gl.deleteVertexArray(B.w); for (const k of ['tall', 'seen', 'occ', 'mask']) if (T[k]) gl.deleteTexture(T[k]); }
    B.w = gl.createVertexArray(); gl.bindVertexArray(B.w); B.wb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, B.wb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); B.wn = v.length / 7;
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12); gl.bindVertexArray(null);
    w.tall = new Uint8Array(N * N).fill(255); w.shown = new Uint8Array(N * N);
    T.tall = tex(N, N, gl.R8, gl.RED, gl.UNSIGNED_BYTE, w.tall, gl.NEAREST); T.seen = tex(N, N, gl.R8, gl.RED, gl.UNSIGNED_BYTE, w.shown);
    const occ = new Uint8Array(N * N); for (let i = 0; i < occ.length; i++) occ[i] = w.cell[i] === 1 ? 0 : 255; T.occ = tex(N, N, gl.R8, gl.RED, gl.UNSIGNED_BYTE, occ);
    T.mask = null; if (mask) T.mask = tex(mask.n, mask.n, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, mask.a);
  };
  G.cells = () => { const w = world; gl.activeTexture(gl.TEXTURE0); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.bindTexture(gl.TEXTURE_2D, T.tall); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w.N, w.N, gl.RED, gl.UNSIGNED_BYTE, w.tall); gl.bindTexture(gl.TEXTURE_2D, T.seen); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w.N, w.N, gl.RED, gl.UNSIGNED_BYTE, w.shown); };

  /* How far each light reaches in every direction before a wall stops it. */
  let polar;
  function reach(l, row) {
    if (l._r && l._x === l.x && l._y === l.y && l._w === world) { polar.set(l._r, row * ANG); return; }
    const w = world, N = w.N, c = w.cell, o = row * ANG;
    for (let i = 0; i < ANG; i++) {
      const a = (i + .5) / ANG * 6.283185 - Math.PI, dx = Math.cos(a), dy = Math.sin(a), sx = dx < 0 ? -1 : 1, sy = dy < 0 ? -1 : 1, ax = Math.abs(1 / dx), ay = Math.abs(1 / dy);
      let x = Math.floor(l.x), y = Math.floor(l.y), tx = (dx < 0 ? l.x - x : x + 1 - l.x) * ax, ty = (dy < 0 ? l.y - y : y + 1 - l.y) * ay, t = 0, inside = c[y * N + x] !== 1;
      while (t < l.r) { if (tx < ty) { x += sx; t = tx; tx += ax; } else { y += sy; t = ty; ty += ay; } if (x < 0 || y < 0 || x >= N || y >= N) break; const s = c[y * N + x] !== 1; if (s && !inside) break; if (!s) inside = false; if (inside && t > 1.5) break; }
      polar[o + i] = t < l.r ? t : 1e3;
    }
    if (l.still) { l._x = l.x; l._y = l.y; l._w = w; l._r = polar.slice(o, o + ANG); }
  }

  const part = new Float32Array(12 * PARTS), WHITE = [1, 1, 1], NONE = [0, 0, 0, 0], BLACK = [0, 0, 0], KIND = { blood: 0, scorch: 1, frost: 2, crack: 3, dust: 4 }, haze = new Float32Array(40), FULL = [0, 0, 1, 1];
  const views = u => { gl.uniform4f(u.uV, view.x, view.y, view.zoom, 0); gl.uniform2f(u.uRes, W, H); };
  const full = f => { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  const f1 = (l, v) => { if (l) gl.uniform1f(l, v); };
  let cur = null, last = null;

  function flatOne(o, u, sx, sy) {
    const m = o.mark, r = m ? m.r * 1.25 : o.blob || o.ring; gl.uniform4f(u.uR, sx - r * 90.5, sy - r * 45.25, r * 181, r * 90.5); gl.uniform4fv(u.uUV, FULL); f1(u.uA, m ? Math.min(1, m.a) : o.a);
    if (m) { gl.uniform4f(u.uM, KIND[m.kind] ?? 0, m.rot || 0, m.glow || 0, 0); f1(u.uSeed, (m.x * 7.3 + m.y * 3.1) % 5); f1(u.uT, VM.time % 1000); } else gl.uniform3fv(u.uTint, o.tint || BLACK);
    gl.depthMask(false); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthMask(true);
  }
  function flameOne(o, u, sx, sy) {
    const S = o.f.s, w = o.w, h = w * S.fh / S.fw, n = Math.floor(o.n) % S.n; if (S !== last) { bind(0, S.t.t, u.uC); last = S; }
    gl.uniform4f(u.uR, sx - w / 2, sy - h * (1 - (S.foot || .05)), w, h); gl.uniform4fv(u.uUV, FULL); gl.uniform4f(u.uCell, (n % S.cols) / S.cols, Math.floor(n / S.cols) / S.rows, 1 / S.cols, 1 / S.rows); gl.uniform3fv(u.uTint, o.tint || WHITE); f1(u.uA, o.a ?? 1); f1(u.uZ, (o.z || 0) + .4 + (o.near || 0));
    gl.depthMask(false); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthMask(true);
  }
  function one(o, ghost) {
    const u = o.f ? P.flame : o.mark ? P.mark : o.blob ? P.blob : o.ring ? P.ring : P.spr; if (u !== cur) { cur = u; last = null; gl.useProgram(u.p); views(u); }
    const sx = (o.x - o.y) * 64, sy = (o.x + o.y) * 32 - (o.z || 0) * UP;
    if (o.f) return flameOne(o, u, sx, sy); if (u !== P.spr) return flatOne(o, u, sx, sy);
    const S = o.s, m = S.meta, r = m.f[o.k]; if (!r) { if (!G.miss) G.miss = {}; G.miss[S.name + ':' + o.k] = 1; return; }
    if (S !== last) { bind(0, S.c.t, u.uC); bind(1, S.d.t, u.uD); last = S; }
    const q = o.scale || 1, g = 90.5 / m.ppm * q, r2 = o.mix > .02 && m.f[o.k2] || null, z = r2 || r;
    /* two frames share one rectangle that holds both */
    const ax = Math.min(r[4], z[4]), ay = Math.min(r[5], z[5]), w = Math.max(r[4] + r[2], z[4] + z[2]) - ax, h = Math.max(r[5] + r[3], z[5] + z[3]) - ay;
    gl.uniform4f(u.uR, sx + ax * g, sy + ay * g, w * g, h * g); gl.uniform2f(u.uOff, ax * g, ay * g); gl.uniform4f(u.uUV, r[0] / m.w, r[1] / m.h, r[2] / m.w, r[3] / m.h); gl.uniform4f(u.uQa, (r[4] - ax) / w, (r[5] - ay) / h, r[2] / w, r[3] / h);
    const h2 = m.h2 && m.h2[o.k], h3 = r2 && m.h2 ? m.h2[o.k2] : h2, lo = m.hmin || 0; gl.uniform2f(u.uH, (h2 ? h2[0] : lo) * q, (h2 ? h2[1] : m.hmax) * q); f1(u.uMix, r2 ? o.mix : 0);
    if (r2) { gl.uniform4f(u.uUV2, z[0] / m.w, z[1] / m.h, z[2] / m.w, z[3] / m.h); gl.uniform4f(u.uQb, (z[4] - ax) / w, (z[5] - ay) / h, z[2] / w, z[3] / h); } gl.uniform2f(u.uHb, (h3 ? h3[0] : lo) * q, (h3 ? h3[1] : m.hmax) * q);
    f1(u.uZ, (o.z || 0) + (o.lift || 0)); f1(u.uA, o.a ?? 1); f1(u.uFlash, o.flash || 0); f1(u.uGlow, o.glow ?? 2.2); f1(u.uGhost, ghost || 0); f1(u.uDis, o.dissolve || 0); f1(u.uFrz, o.frozen || 0); f1(u.uBump, o.bump || 1); if (o.dissolve) gl.uniform3fv(u.uBurn, o.burn || BLACK);
    gl.uniform3fv(u.uTint, o.tint || WHITE); gl.uniform4fv(u.uRim, o.rim || NONE); gl.uniform4fv(u.uLine, o.line || NONE); const e = o.edge; if (e) { gl.uniform3f(u.uRimC, e[0], e[1], e[2]); gl.uniform2f(u.uRimD, e[3], e[4]); } else gl.uniform3f(u.uRimC, 0, 0, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  /* Sets one light up for the lit pass or the air pass. False when it is off the picture. */
  function aim(u, l, i, s, high, most) {
    const e = l.r * 90.5, x = ((l.x - l.y) * 64 - view.x) * view.zoom / W + .5, y = .5 - ((l.x + l.y) * 32 - view.y) * view.zoom / H, a = e * view.zoom / W, b = (l.r * 45.3 + 8) * view.zoom / H, c = Math.min(1, x + a), d = Math.min(1, y + b + high * UP * view.zoom / H), x0 = Math.max(0, x - a), y0 = Math.max(0, y - b);
    if (x0 >= c || y0 >= d) return false; const q = l.i ?? 1; gl.uniform4f(u.uBox, x0, y0, c, d); gl.uniform3f(u.uL, l.x + (l.jx || 0), l.y + (l.jy || 0), l.z); gl.uniform3f(u.uCol, l.c[0] * q, l.c[1] * q, l.c[2] * q); f1(u.uRad, l.r); f1(u.uRow, s.ground ? i : -1); f1(u.uSoft, l.soft || .035);
    let m = 0; for (const o of s.casters) { if (m >= most) break; if (o.own === l.own && l.own) continue; const dx = o.x - l.x, dy = o.y - l.y, q2 = dx * dx + dy * dy; if (q2 > l.r * l.r || q2 < o.r * o.r) continue; cast[m * 4] = o.x; cast[m * 4 + 1] = o.y; cast[m * 4 + 2] = o.r; cast[m * 4 + 3] = o.h; m++; }
    gl.uniform1i(u.uCount, m); if (m) gl.uniform4fv(u.uCast, cast); return true;
  }

  /* s: {ground, flat:[], list:[], lights:[], casters:[], np, ghost, look:{...}} */
  G.draw = s => {
    if (G.lost || !W) return; const k = s.look, t = VM.time % 1000, vill = world && world.place === 'village', good = G.quality > .7;
    gl.bindFramebuffer(gl.FRAMEBUFFER, F.g); gl.viewport(0, 0, W, H); gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 1]); gl.clearBufferfv(gl.COLOR, 1, [0, 0, -2, 0]); gl.clearBufferfv(gl.COLOR, 2, [0, 0, 0, 1]); gl.depthMask(true); gl.clearBufferfv(gl.DEPTH, 0, [1]);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND);
    if (s.ground && B.w) {
      const u = P[world.place]; gl.useProgram(u.p); views(u); f1(u.uTop, 2.6); f1(u.uN, world.N); f1(u.uT, t); bind(0, T.tall, u.uTall); bind(1, T.occ, u.uOcc); s.ground.forEach((g, i) => bind(2 + i, g.t.t, u[g.u])); if (T.mask) bind(9, T.mask, u.uMask);
      gl.bindVertexArray(B.w); gl.drawArrays(gl.TRIANGLES, 0, B.wn);
    }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(quad); cur = last = null;
    for (const o of s.flat) one(o); for (const o of s.list) one(o);
    if (s.ghost) { gl.depthFunc(gl.GREATER); gl.depthMask(false); one(s.ghost, 1); gl.depthFunc(gl.LEQUAL); }
    if (s.np) { const u = P.part; gl.useProgram(u.p); views(u); f1(u.uT, t); gl.depthMask(false); gl.bindVertexArray(B.part); gl.bindBuffer(gl.ARRAY_BUFFER, B.pbuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, part, 0, s.np * 12); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, s.np); gl.bindVertexArray(quad); }
    gl.depthMask(true); gl.disable(gl.DEPTH_TEST);

    const L = s.lights, n = Math.min(L.length, MAXL); if (world && s.ground) { for (let i = 0; i < n; i++) reach(L[i], i); bind(1, T.polar, null); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, ANG, n || 1, gl.RED, gl.FLOAT, polar); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, F.l); gl.clearBufferfv(gl.COLOR, 0, NONE); gl.blendFunc(gl.ONE, gl.ONE); let u = P.light; gl.useProgram(u.p); views(u); bind(0, T.d, u.uD); bind(1, T.polar, u.uPolar);
    for (let i = 0; i < n; i++) if (aim(u, L[i], i, s, vill ? 7.2 : 3, 12)) gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    gl.disable(gl.BLEND); gl.viewport(0, 0, ...T.qa); u = P.mist; gl.useProgram(u.p); views(u); bind(0, T.d, u.uD); gl.uniform3fv(u.uMist, k.mist); gl.uniform3fv(u.uMoon, k.beam || BLACK); f1(u.uT, t); f1(u.uFog, k.fog); full(F.a0);
    gl.enable(gl.BLEND); u = P.air; gl.useProgram(u.p); views(u); bind(0, T.d, u.uD); bind(1, T.polar, u.uPolar); f1(u.uT, t); f1(u.uDust, k.air);
    for (let i = 0; i < n; i++) if (aim(u, L[i], i, s, 4, good ? 5 : 2)) f1(u.uDust, k.air * (L[i].own ? .35 : 1)), gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.disable(gl.BLEND); u = P.blur; gl.useProgram(u.p); bind(0, T.a0, u.uS); gl.uniform2f(u.uP, 1 / T.qa[0], 0); full(F.a1); bind(0, T.a1, u.uS); gl.uniform2f(u.uP, 0, 1 / T.qa[1]); full(F.a0);

    gl.viewport(0, 0, W, H); u = P.comp; gl.useProgram(u.p); views(u); bind(0, T.c, u.uC); bind(1, T.d, u.uD); bind(2, T.e, u.uE); bind(3, T.l, u.uLt); bind(4, T.seen || T.l, u.uSeen); bind(5, T.a0, u.uAir); gl.uniform3fv(u.uAmb, k.amb); gl.uniform3fv(u.uSky, k.sky); gl.uniform3fv(u.uMoon, k.moon); f1(u.uN, k.mask ? world.N : 0); f1(u.uWet, k.wet); f1(u.uAo, good ? 1 : 0); full(F.x);
    if (good) {
      gl.viewport(0, 0, ...T.qr); u = P.refl; gl.useProgram(u.p); views(u); bind(0, T.x, u.uS); bind(1, T.d, u.uD); bind(2, T.e, u.uE); f1(u.uWet, k.wet); full(F.r);
      gl.enable(gl.BLEND); gl.viewport(0, 0, W, H); u = P.up; gl.useProgram(u.p); bind(0, T.r, u.uS); gl.uniform2f(u.uP, 1 / T.qr[0], 1.6 / T.qr[1]); f1(u.uK, 1); full(F.x); gl.disable(gl.BLEND);
    }
    u = P.down; gl.useProgram(u.p); for (let i = 0; i < LEVELS; i++) { const a = i ? T.qm[i - 1] : [W, H]; gl.viewport(0, 0, ...T.qm[i]); bind(0, i ? T['m' + (i - 1)] : T.x, u.uS); gl.uniform2f(u.uP, 1 / a[0], 1 / a[1]); f1(u.uK, i ? 0 : .5); full(F['m' + i]); }
    gl.enable(gl.BLEND); u = P.up; gl.useProgram(u.p); for (let i = LEVELS - 1; i; i--) { gl.viewport(0, 0, ...T.qm[i - 1]); bind(0, T['m' + i], u.uS); gl.uniform2f(u.uP, 1 / T.qm[i][0], 1 / T.qm[i][1]); f1(u.uK, .95); full(F['m' + (i - 1)]); } gl.disable(gl.BLEND);

    u = P.end; gl.useProgram(u.p); views(u); gl.viewport(0, 0, W, H); bind(0, T.x, u.uS); bind(1, T.m0, u.uB); bind(2, T.a0, u.uAir); f1(u.uT, t); f1(u.uGam, (VM.settings && VM.settings.gamma) || 1); f1(u.uHurt, (k.hurt || 0) * .5); f1(u.uExp, k.exp || 1); f1(u.uFade, k.fade ?? 1); f1(u.uFlash, k.flash || 0); f1(u.uBend, k.bend || 0); f1(u.uRain, k.rain || 0); f1(u.uDust, k.dust || 0); gl.uniform2f(u.uMood, k.red || 0, k.dark || 0);
    const uv = (x, y, z) => [((x - y) * 64 - view.x) * view.zoom / W + .5, .5 - ((x + y) * 32 - z * UP - view.y) * view.zoom / H], w = k.wave; if (w) { const p = uv(w.x, w.y, .2), q = Math.min(1, w.t / .7); gl.uniform4f(u.uWave, p[0], p[1], (1 - (1 - q) * (1 - q)) * 620 * view.zoom, w.power * 34 * (1 - q) * view.zoom); } else gl.uniform4f(u.uWave, 0, 0, 0, 0);
    let hn = 0; for (const h of k.haze || []) { if (hn > 9) break; const p = uv(h.x, h.y, h.z); if (p[0] < -.1 || p[0] > 1.1 || p[1] < -.1 || p[1] > 1.1) continue; haze.set(p, hn * 4); haze[hn * 4 + 2] = h.r * 90 * view.zoom; haze[hn * 4 + 3] = h.power; hn++; } gl.uniform1i(u.uHn, hn); if (hn) gl.uniform4fv(u.uHz, haze);
    full(null);
  };
  const cast = new Float32Array(48); G.parts = part; G.MAXP = PARTS;
  G.size0 = () => [W, H];
})();

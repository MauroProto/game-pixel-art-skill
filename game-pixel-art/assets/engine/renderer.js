/* Low-resolution 3D pixel renderer. Draw color, normals and depth, apply marks, composite edges and atmosphere, then finish with bloom, tone mapping and dithering. Enable effects as needed. */
import * as T from 'three';
export { T };

export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => {
  x = clamp((x - a) / (b - a));
  return x * x * (3 - 2 * x);
};
export const damp = (a, b, k, dt) => mix(a, b, 1 - Math.exp(-k * dt)); // Frame-rate independent smoothing
export const angDiff = (a, b) => ((((b - a + Math.PI) % TAU) + TAU) % TAU) - Math.PI; // Shortest turn from a to b
export const V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const rand = (a, b) => a + Math.random() * (b - a);
export const seeded = (s) => {
  s = Math.abs(Math.floor(s) || 0) % 2147483647 || 7;
  const r = () => ((s = (s * 16807) % 2147483647), (s - 1) / 2147483646);
  r.range = (a, b) => a + r() * (b - a);
  r.pick = (l) => l[Math.floor(r() * l.length)];
  return r;
};

/* Probe hardware support before creating the renderer. */
/* Repeatable smooth noise in [0,1]. fbm combines four scales. */
const hash2 = (x, y) => {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export const noise = (x, y) => {
  const i = Math.floor(x),
    j = Math.floor(y),
    u = x - i,
    v = y - j,
    a = u * u * (3 - 2 * u),
    b = v * v * (3 - 2 * v);
  return mix(mix(hash2(i, j), hash2(i + 1, j), a), mix(hash2(i, j + 1), hash2(i + 1, j + 1), a), b);
};
export const fbm = (x, y) => {
  let s = 0,
    a = 0.5;
  for (let k = 0; k < 4; k++) {
    s += a * noise(x, y);
    x = x * 2 + 17;
    y = y * 2 + 5;
    a /= 2;
  }
  return s / 0.9375;
};
export function compatible() {
  try {
    const g = document.createElement('canvas').getContext('webgl2');
    if (!g)
      return {
        ok: false,
        reason: 'WebGL 2 is unavailable. Enable hardware acceleration or try another browser.',
      };
    const ok = g.getExtension('EXT_color_buffer_float') || g.getExtension('EXT_color_buffer_half_float');
    g.getExtension('WEBGL_lose_context')?.loseContext();
    return ok ? { ok: true } : { ok: false, reason: 'This graphics device cannot render the game.' };
  } catch {
    return { ok: false, reason: 'Could not start the 3D renderer.' };
  }
}

/* Shaders */
const glCommon = (n) => /*glsl*/ `
precision highp float; precision highp sampler2D;
uniform float uTime,uBeamI,uBeamR,uCloud; uniform vec3 uBeamP,uBeamD,uBeamC; uniform vec2 uBeamA;
uniform mat4 uSunM,uBeamM; uniform sampler2D tSun,tBeam;
uniform vec3 uKeyD,uKeyC,uAmbA,uAmbB; uniform int uNL; uniform vec4 uLP[${n}]; uniform vec3 uLC[${n}];
float h21(vec2 p){p=mod(p,487.);p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.3+vn(p*4.3+3.)*.15;}
float cloudSh(vec3 w){if(uCloud<.01)return 1.;return mix(1.,smoothstep(.40,.56,fbm(w.xz*.05+uTime*vec2(.024,.015))),uCloud);}
float bay(vec2 p){ivec2 i=ivec2(p)&3;int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);return (float(m[i.x+i.y*4])+.5)/16.;}
float sunSh(vec3 w){vec3 c=(uSunM*vec4(w,1.)).xyz*.5+.5;float k=cloudSh(w);if(any(lessThan(c,vec3(0)))||any(greaterThan(c,vec3(1))))return k;return texture(tSun,c.xy).r+.0016<c.z?0.:k;}
float sunSoft(vec3 w){vec3 c=(uSunM*vec4(w,1.)).xyz*.5+.5;float k=cloudSh(w);if(any(lessThan(c,vec3(0)))||any(greaterThan(c,vec3(1))))return k;vec2 tx=1.25/vec2(textureSize(tSun,0));float a=bay(gl_FragCoord.xy)*6.28,v=0.;for(int i=0;i<4;i++){vec2 o=vec2(cos(a+float(i)*1.57),sin(a+float(i)*1.57));v+=step(c.z,texture(tSun,c.xy+o*tx).r+.0018);}return v*.25*k;}
float beamSh(vec3 w){vec4 q=uBeamM*vec4(w,1.);if(q.w<.1)return 1.;vec3 c=q.xyz/q.w*.5+.5;if(any(lessThan(c.xy,vec2(0)))||any(greaterThan(c.xy,vec2(1))))return 1.;return texture(tBeam,c.xy).r+.0016<c.z?0.:1.;}
float beamAt(vec3 w){if(uBeamI<.001)return 0.;vec3 v=w-uBeamP;float d=length(v),c=dot(v/d,uBeamD);return smoothstep(uBeamA.x,uBeamA.y,c)*uBeamI/(1.+d*d*.0035)*smoothstep(uBeamR,uBeamR*.55,d);}
float band(float x){float q=floor(x*5.+bay(gl_FragCoord.xy)*.8+.1)/5.;return mix(x,q,.8);} /* Five dithered light bands */
`;
const glVert = /*glsl*/ `
in vec4 aCol; in float aFx,aMat;
#ifdef USE_INSTANCING
in vec4 iData;
#endif
uniform float uTime,uMirror,uLit,uWind; uniform int uMask;
/*DECL*/
out vec3 vW,vN,vO,vL; out vec4 vC; flat out float vM;
void main(){
  vec3 p=position; vO=position; vL=normal; vM=aMat; vC=aCol; mat4 M=modelMatrix;
  #ifdef USE_INSTANCING
  M=modelMatrix*instanceMatrix; vC*=iData;
  #endif
  /*VERTEX*/
  if(aFx<0.){float k=-aFx-1.;float on=max(step(k+.5,uLit),float((uMask>>int(k+.5))&1));vC.a*=on;vC.rgb*=mix(.2,1.,on);}
  vec4 w=M*vec4(p,1.);
  if(aFx>0.){float s=sin(uTime*1.6+w.x*.5+w.z*.4)+.5*sin(uTime*3.7+w.x*1.3);w.xz+=vec2(.07,.05)*s*aFx*uWind;}
  vN=normalize(mat3(M)*normal); vW=w.xyz; if(uMirror>.5)w.y=-w.y;
  gl_Position=projectionMatrix*viewMatrix*w;
}`;
/* Procedural materials at art-pixel scale. g controls gloss and e controls sparkle. */
const MATERIALS = [
  '',
  'metal',
  'sheet',
  'wood',
  'brick',
  'rock',
  'grass',
  'sand',
  'snow',
  'concrete',
  'tile',
  'dirt',
  'fabric',
  'glass',
  'wet',
  'paint',
  'roof',
  'bark',
  'asphalt',
];
export const materialId = (n) => {
  const i = MATERIALS.indexOf(n);
  if (i < 0) throw new Error(`Unknown material "${n}". Available: ${MATERIALS.slice(1).join(', ')}`);
  return i;
};
const glMat = /*glsl*/ `
uniform float uTexel;
vec3 surface(vec3 c,int m,vec3 o,vec3 n,inout float g,inout float e){
  vec3 a=abs(n);vec2 u=a.y>.6?o.xz:a.x>a.z?o.zy:o.xy;vec2 q=floor(u*uTexel)/uTexel;float s=vn(q*2.6)*.6+vn(q*6.3+9.)*.4,h=h21(floor(u*uTexel)+7.);
  if(m==1){float l=vn(vec2(q.x*1.3,q.y*17.)),ox=smoothstep(.56,.66,fbm(q*.8+3.));g=.42*(1.-ox*.8);c*=.8+.32*floor(l*4.)/3.;return mix(c,c*vec3(1.15,.68,.45)*(.6+.5*s),ox*.55);}
  if(m==2){vec2 f=fract(u/vec2(2.,1.5)),id=floor(u/vec2(2.,1.5));vec2 b=min(f,1.-f)*vec2(2.,1.5);float j=step(min(b.x,b.y),.07),rv=step(length(abs(b-.2)),.075);float mu=smoothstep(.45,.8,vn(vec2(q.x*3.,q.y*.35)+id*3.));g=.22;c*=(.9+.16*h21(id))*(1.-mu*.22)*(.94+.12*floor(s*4.)/3.);c*=1.-j*.42;return c+rv*.09;}
  if(m==3){float pl=floor(u.y/.36),k=h21(vec2(pl,floor((u.x+pl*1.7)/2.6)));float gn=vn(vec2(q.x*1.6+pl*9.,q.y*15.));float j=step(fract(u.y/.36),.16)+step(fract((u.x+pl*1.7)/2.6),.035);g=.05;c*=(.76+.36*k)*(.84+.3*floor(gn*4.)/3.);return c*(1.-min(j,1.)*.45);}
  if(m==4){float ro=floor(u.y/.3);vec2 w=vec2(u.x/.66+mod(ro,2.)*.5,u.y/.3),f=fract(w);float j=step(f.x,.09)+step(f.y,.18),k=h21(floor(w)+3.);c*=.74+.42*k;c=mix(c,c*vec3(.7,.66,.72),step(.86,k));return mix(c*(.9+.2*s),c*.5+.06,min(j,1.));}
  if(m==5){float y=o.y+(vn(o.xz*.5)-.5)*1.1,ca=floor(y*3.2),k=h21(vec2(ca,5.)),gr=smoothstep(.62,.7,vn(vec2(dot(q,vec2(1.4,.3)),y*.7)*2.2));float ve=a.y>.75?0.:1.;c*=mix(.88+.24*floor(s*4.)/3.,(.72+.5*k)*(.86+.28*floor(vn(vec2(q.x*1.2,y*8.))*4.)/3.),ve);return c*(1.-gr*.3*ve);}
  if(m==6){float bl=vn(vec2(u.x*9.+vn(q)*2.,u.y*3.4)),pa=fbm(u*.35);c*=.72+.5*floor(bl*5.)/4.;c=mix(c,c*vec3(1.35,1.12,.5),smoothstep(.5,.75,pa)*.5);c=mix(c,c*vec3(.7,.9,.85),smoothstep(.5,.3,pa)*.5);return h>.985?c*1.6:c;}
  if(m==7){float on=sin(dot(u,vec2(2.6,4.4))+fbm(u*.45)*9.);c*=.92+.13*floor((on*.5+.5)*4.)/3.;c*=.93+.13*floor(s*4.)/3.;if(h>.978)c*=.72;else if(h<.02)c*=1.2;e=.5;return c;}
  if(m==8){float b=fbm(u*.5);c=mix(c*vec3(.86,.92,1.06),c,smoothstep(.3,.6,b));c*=.96+.06*floor(s*4.)/3.;g=.06;e=1.;return c;}
  if(m==9){float st=smoothstep(.5,.72,fbm(u*.55+4.)),cr=step(abs(vn(q*1.1+20.)-.5),.012);vec2 f=fract(u/3.);float j=step(min(f.x,f.y),.022);c*=(.88+.2*floor(s*4.)/3.)*(1.-st*.2);c*=1.-max(cr,j)*.35;return h>.985?c*1.14:c;}
  if(m==10){vec2 f=fract(u),id=floor(u);float ve=1.-smoothstep(.0,.05,abs(fbm(q*1.3+id*7.)-.5));g=.62;c*=.93+.12*h21(id+2.);c*=1.-ve*.13;return c*(1.-step(min(f.x,f.y),.055)*.28);}
  if(m==11){c*=.8+.34*floor(s*5.)/4.;c*=.9+.2*vn(vec2(q.x*.7,q.y*.7)+30.);if(h>.96)c*=1.3;else if(h<.04)c*=.62;return c;}
  if(m==12){vec2 t=floor(u*uTexel);return c*(.93+.12*mod(t.x+t.y,2.))*(.92+.14*s);}
  if(m==13){float d=fract((u.x+u.y)*.34);g=.8;return c*(1.+.5*step(.7,d)*step(d,.86)+.3*step(.9,d)*step(d,.94));}
  if(m==14){float ch=smoothstep(.42,.56,fbm(u*.4+2.));g=.25+.65*ch;c*=(.86+.2*floor(s*4.)/3.);return c*mix(1.,.6,ch);}
  if(m==15){g=.5;return c*(.98+.04*s);}
  if(m==16){float ro=floor(u.y/.34);vec2 w=vec2(u.x/.42+mod(ro,2.)*.5,u.y/.34),f=fract(w);c*=.76+.4*h21(floor(w));g=.08;return c*(1.-.45*step(f.y,.2+.24*abs(f.x-.5)));}
  if(m==17){float l=vn(vec2(q.x*7.,q.y*1.3));return c*(.68+.5*floor(l*4.)/3.);}
  if(m==18){g=.1;c*=.84+.22*floor(s*4.)/3.;return h>.95?c*1.35:h<.05?c*.7:c;}
  return c;}`;
const glSpotlight = (n) => /*glsl*/ `
uniform int uNF;uniform vec4 uFP[${n}],uFD[${n}];uniform vec3 uFC[${n}];uniform mat4 uFM[${n}];uniform sampler2D ${Array.from({ length: n }, (_, i) => 'tF' + i).join(',')};
float tSpotlight(int i,vec2 u){${Array.from({ length: n }, (_, i) => `if(i==${i})return texture(tF${i},u).r;`).join('')}return 1.;}
float spotShadow(int i,vec3 w){vec4 q=uFM[i]*vec4(w,1.);if(q.w<.05)return 1.;vec3 c=q.xyz/q.w*.5+.5;if(any(lessThan(c.xy,vec2(0)))||any(greaterThan(c.xy,vec2(1))))return 1.;float a=bay(gl_FragCoord.xy)*6.28,v=0.;for(int k=0;k<4;k++){vec2 o=vec2(cos(a+float(k)*1.57),sin(a+float(k)*1.57))*(.0016+.0016*float(k&1));v+=step(c.z,tSpotlight(i,c.xy+o)+.0012);}return v*.25;}`;
const glFrag =
  glMat +
  /*glsl*/ `
in vec3 vW,vN,vO,vL; in vec4 vC; flat in float vM; uniform float uMirror,uCover,uGrain; uniform int uPass; uniform vec3 uView; uniform vec4 uHero;
layout(location=0) out vec4 oC; layout(location=1) out vec4 oN;
void main(){
  if(uPass==1){oC=vec4(1.);oN=vec4(0.);return;}
  if(uMirror>.5&&vW.y<-.02)discard;
  if(uMirror<.5&&uHero.w>0.){vec3 hd=vW-uHero.xyz;float al=dot(hd,uView);if(al>.9&&hd.y>.7&&smoothstep(uHero.w,uHero.w*.5,length(hd-uView*al))*.82>bay(gl_FragCoord.xy))discard;}
  vec3 n=normalize(vN),vd=uView;if(uMirror>.5)vd.y=-vd.y;if(dot(n,vd)<0.)n=-n;
  vec3 wb=vW+n*.07;
  vec3 L=mix(uAmbB,uAmbA,n.y*.5+.5);
  float k=max(0.,dot(n,uKeyD));if(k>0.)k*=sunSoft(wb);
  float g=0.,e=0.;int m=int(vM+.5);vec3 al=vC.rgb;if(m>0)al=surface(al,m,vO,normalize(vL),g,e);
  L+=uKeyC*band(k);vec3 S=vec3(0.);float ex=mix(14.,70.,g);
  if(g>.01&&k>0.)S+=uKeyC*smoothstep(.25,.6,pow(max(0.,dot(n,normalize(uKeyD+vd))),ex))*g*1.3*step(.001,k);
  if(e>0.&&k>0.){vec2 ce=floor(vW.xz*7.);float z=h21(ce+13.);S+=uKeyC*step(.955,z)*smoothstep(.55,.95,sin(uTime*(.8+z*2.)+h21(ce)*50.))*e*1.1*k;}
  float b=beamAt(vW);if(b>.001)L+=uBeamC*b*beamSh(wb)*(.2+band(max(0.,dot(n,normalize(uBeamP-vW)))))*.95;
  for(int i=0;i<uNL;i++){vec3 v=uLP[i].xyz-vW;float d2=dot(v,v);float a=uLP[i].w/(1.+d2*1.3)*smoothstep(90.,30.,d2);if(a>.004){vec3 l=v/sqrt(d2);L+=uLC[i]*a*(.35+band(max(0.,dot(n,l))));if(g>.01)S+=uLC[i]*uLP[i].w/(1.+d2*.35)*smoothstep(.2,.7,pow(max(0.,dot(n,normalize(l+vd))),ex))*g;}}
  for(int i=0;i<uNF;i++){vec3 v=uFP[i].xyz-vW;float d=length(v);vec3 l=v/d;float co=smoothstep(uFD[i].w,mix(uFD[i].w,1.,.45),dot(-l,uFD[i].xyz)),a=co/(1.+d*d*.055)*smoothstep(uFP[i].w,uFP[i].w*.45,d);if(a>.003){a*=spotShadow(i,vW+n*.06);L+=uFC[i]*a*(.18+band(max(0.,dot(n,l))));if(g>.01)S+=uFC[i]*a*smoothstep(.2,.7,pow(max(0.,dot(n,normalize(l+vd))),ex))*g*1.5;}}
  float flatc=step(vC.a,.3)*(m>0?0.:1.);
  float gr=vn(vO.xz*2.6+vO.y*vec2(3.1,1.7))*.6+vn(vO.zx*6.3+vO.y*5.)*.4;
  al*=mix(1.,1.-uGrain*.5+uGrain*floor(gr*4.)/3.,flatc);
  al=mix(al,vec3(.84,.90,1.),smoothstep(.5,.72,n.y+(gr-.5)*.35)*uCover*step(vC.a,.3));
  oC=vec4(al*(L+vC.a)+S,uMirror>.5?1.:g); oN=vec4(n*.5+.5,clamp(vC.a,0.,1.));
}`;
const glQuad = /*glsl*/ `out vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const glComp = /*glsl*/ `
in vec2 vUv; layout(location=0) out vec4 o;
uniform sampler2D tCol,tNor,tDep,tRef,tFx;
uniform vec3 uCamO,uCamR,uCamU,uCamF,uSkyA,uSkyB,uSea1,uSea2,uMoonC,uGlow,uMistC; uniform vec2 uHalf,uRes,uPar,uPan,uMoonP,uRim,uEdge,uRimC,uHaze;
uniform float uNear,uFar,uStars,uAur,uRain,uSnow,uMist,uWave,uGlit,uSteps,uWater,uVolTop,uVol,uFoam;
uniform float uSwell,uAO,uRefl; uniform vec3 uIs[8]; uniform vec2 uShaft;
float swA(vec2 p){float a=1.;for(int i=0;i<8;i++){if(uIs[i].z<.5)break;a*=mix(.2,1.,smoothstep(uIs[i].z,uIs[i].z+12.,distance(p,uIs[i].xy)));}return a*uSwell;}
float swH(vec2 p){return .5*sin(dot(p,vec2(.17,.11))+uTime*.95)+.3*sin(dot(p,vec2(-.13,.27))+uTime*1.25)+.2*sin(dot(p,vec2(.42,.2))+uTime*1.8);}
vec2 pant(vec3 q){vec3 d=q-uCamO;return vec2(dot(d,uCamR)/uHalf.x,dot(d,uCamU)/uHalf.y)*.5+.5;}
float dAt(vec2 uv){return mix(uNear,uFar,texture(tDep,uv).r);}
vec2 wav(vec2 p){float t=uTime;vec2 g=vec2(.8,.6)*cos(dot(p,vec2(.8,.6))*.8+t*1.1)*.4+vec2(-.5,.87)*cos(dot(p,vec2(-.5,.87))*1.6+t*1.5)*.3;
  vec2 q=p*1.4+vec2(t*.35,-t*.2);float c=vn(q);g+=vec2(vn(q+vec2(.35,0))-c,vn(q+vec2(0,.35))-c)*2.4;return g*uWave;}
vec3 sky(vec2 uv,vec2 px,vec2 n){
  float asp=uRes.x/uRes.y,y=uv.y+n.y*.12;vec3 c=mix(uSkyA,uSkyB,smoothstep(.05,1.05,y));
  float cl=smoothstep(.45,.85,fbm(vec2(uv.x*asp*2.2,uv.y*5.)+uPar*.004+vec2(uTime*.01,0)+n*.12));c=mix(c,c*1.7+uSkyB*.12,cl*.6);
  vec2 sp=px+uPar+n*vec2(3.,7.),ce=floor(sp/8.);float h=h21(ce+3.);vec2 q=floor(sp-ce*8.),g=floor(vec2(h21(ce+17.),h21(ce+31.))*8.);
  if(h>.6&&all(equal(q,g)))c+=mix(vec3(.6,.75,1.),vec3(1.,.85,.6),h21(ce+5.))*(.55+.45*sin(uTime*(1.+h*3.)+h*60.))*uStars*(h>.93?2.6:.75)*(1.-cl);
  vec2 mp=(uv-uMoonP)*vec2(asp,1.);mp.x+=n.x*.045;mp.y+=n.y*.03;float r=length(mp);
  c+=uMoonC*(smoothstep(.088,.08,r)*(1.-.35*vn(mp*38.+4.))*1.5+.3*exp(-r*7.));
  if(uAur>.01){float x=uv.x*asp*1.6+n.x*.2+uPar.x*.0012;float w=fbm(vec2(x*1.1+uTime*.05,uTime*.07))*1.3-.1+uv.y*.12;
    float d=uv.y-w*.75-.02;float cur=smoothstep(-.02,.05,d)*exp(-max(0.,d)*4.2)*(.45+.75*vn(vec2(x*13.+uTime*.3,uTime*.2)));
    float d2=uv.y-fbm(vec2(x*.8-uTime*.04+9.,2.))*1.1+.35;float cu2=smoothstep(-.02,.05,d2)*exp(-max(0.,d2)*5.)*(.4+.7*vn(vec2(x*17.-uTime*.2,4.)));
    c+=(mix(vec3(.12,1.,.55),vec3(.75,.2,1.),clamp(d*2.6,0.,1.))*cur+mix(vec3(.1,.8,.9),vec3(1.,.25,.6),clamp(d2*3.,0.,1.))*cu2*.7)*uAur*1.25;}
  return c;}
void main(){
  vec2 px=floor(vUv*uRes),tx=1./uRes,c2=vUv*2.-1.;
  vec3 ro=uCamO+uCamR*c2.x*uHalf.x+uCamU*c2.y*uHalf.y,rd=uCamF;
  float z=texture(tDep,vUv).r,t=mix(uNear,uFar,z);bool hit=z<1.;vec3 P=ro+rd*t;
  float tw=rd.y<-.03?min(-ro.y/rd.y,uFar):uFar;vec3 W=ro+rd*tw;vec3 col;float am=0.,sh0=0.,hw=0.;if(uWater>.5&&uSwell>.001){am=swA(W.xz);for(int i=0;i<4;i++){sh0=swH(W.xz);hw=am*sh0;tw=(hw-ro.y)/rd.y;W=ro+rd*tw;}}float tEnd=tw;vec3 G=(uWater>.5||!hit)?W:P;
  bool sea=uWater>.5,wet=sea?(!hit||t>tw):!hit;vec4 fx=texture(tFx,vUv);vec2 wuv=vUv-vec2(0.,hw*uCamU.y/(2.*uHalf.y));
  if(wet&&!sea){col=sky(vUv,px,vec2(0.));}
  else if(!wet){
    /* One-pixel edges from depth and normals */
    tEnd=t;col=texture(tCol,vUv).rgb;vec4 nn=texture(tNor,vUv);vec3 n=nn.xyz*2.-1.;
    float far=0.,near=0.,cvx=0.;vec2 dd[4]=vec2[4](vec2(1,0),vec2(-1,0),vec2(0,1),vec2(0,-1));
    for(int i=0;i<4;i++){vec2 u=vUv+dd[i]*tx;float df=dAt(u)-t;far=max(far,df);near=max(near,-df);
      vec3 m=texture(tNor,u).xyz*2.-1.;if(abs(df)<.5)cvx=max(cvx,(1.-dot(n,m))*step(.0,dot(n-m,vec3(.3,1.,.2))));}
    if(uAO>0.&&nn.a<.5){float oc=0.;for(int i=0;i<10;i++){float an=float(i)*2.4+bay(px)*6.28,ra=(.35+float(i)*.17);vec2 u=vUv+vec2(cos(an),sin(an))*ra/(2.*uHalf);vec3 v=uCamO+uCamR*(u.x*2.-1.)*uHalf.x+uCamU*(u.y*2.-1.)*uHalf.y+rd*dAt(u)-P;float l=length(v);oc+=max(0.,dot(n,v)/(l+.001)-.12)/(1.+l*l*.5);}
      oc=clamp(oc*.24,0.,.8);col*=mix(vec3(1.),uAmbA*.35/(max(uAmbA.r,max(uAmbA.g,uAmbA.b))+.01),floor(oc*5.+bay(px))/5.*uAO);}
    float gl=texture(tCol,vUv).a;if(gl>.03&&uRefl>0.){vec3 nr=normalize(n+vec3(vn(P.xz*3.+P.y)-.5,0.,vn(P.zx*3.+7.)-.5)*.05),re=reflect(rd,nr),rc=mix(uSkyA,uSkyB,clamp(re.y*.7+.3,0.,1.));float hitR=0.,s=.12+.08*bay(px);
      for(int i=0;i<22;i++){if(float(i)>uSteps*1.25)break;vec3 q=P+n*.04+re*s;vec2 u=pant(q);if(any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.))))break;float df=dot(q-uCamO,uCamF)-dAt(u);float pa=.12+s*.16;if(df>.02&&df<.5+s*.3){float lo=s-pa*.86,hi=s;for(int k=0;k<4;k++){float md=(lo+hi)*.5;vec3 q2=P+n*.04+re*md;if(dot(q2-uCamO,uCamF)>dAt(pant(q2))+.02)hi=md;else lo=md;}rc=mix(rc,texture(tCol,pant(P+n*.04+re*hi)).rgb,exp(-hi*.13));hitR=1.;break;}s+=pa;}
      float fr=pow(1.-max(0.,dot(-rd,n)),3.);col=mix(col,rc*(.75+.5*vn(P.xz*1.7+P.y)),clamp(gl*(.34+.66*fr)*uRefl*(hitR>0.?1.:.62),0.,.92));}
    if(nn.a<.5){if(far>.75)col*=uEdge.x;else if(cvx>.25&&near<.6)col=col*uEdge.y+uAmbA*.05;}
    if(sea)col+=uSea2*.25*smoothstep(.5,0.,P.y-hw);
    vec3 lit=uAmbA+uKeyC*.6*sunSh(P+vec3(0,.1,0))+uBeamC*beamAt(P)*.5;
    col*=1.-clamp(fx.b,0.,.8);col=mix(col,lit*.8,clamp(fx.r*.55,0.,.8));col+=uGlow*fx.g*(.35+.5*step(.62,vn(P.xz*5.+uTime*.5)));
    if(uRain>.01&&n.y>.8){vec2 g=P.xz*2.2,rc=floor(g);float a=h21(rc)*9.,rh=h21(rc+floor(uTime*3.+a)),rt=fract(uTime*3.+a);if(rh>.72)col+=uAmbA*.5*step(length(fract(g)-.5),.16)*step(rt,.3)*uRain;}
  }else{
    /* Water refraction, reflections, crests, moonlight and foam */
    fx=texture(tFx,wuv);vec2 n=wav(W.xz);n+=(fx.r-texture(tFx,wuv+tx*vec2(1.,2.)).r)*vec2(1.4);
    vec2 sl=vec2(0.);if(am>.001){sl=am*vec2(swH(W.xz+vec2(.4,0.))-sh0,swH(W.xz+vec2(0.,.4))-sh0)/.4;n+=sl*1.5;}
    float a=dot(W.xz,uCamR.xz),b=dot(W.xz,normalize(uCamF.xz));
    float cr=vn(vec2(a*.42+uTime*.12,b*1.5-uTime*.32)+n*.3)*.7+vn(vec2(a*1.1-uTime*.1,b*3.2+uTime*.2))*.3;
    float crest=smoothstep(.72,.76,cr)*uWave;
    vec3 under=uSea1;vec2 u2=vUv+n*vec2(.004,.006);float t2=dAt(u2);if(t2<=tw)u2=vUv,t2=t;
    if(texture(tDep,u2).r<1.){vec3 Q=ro+rd*t2;float th=max(0.,hw-Q.y);under=mix(uSea1,texture(tCol,u2).rgb*(uSea2*1.6+.12)+uSea2*.16,exp(-th*.55));}
    vec4 rf=texture(tRef,clamp(vUv-vec2(0.,hw*uCamU.y/uHalf.y)+n*vec2(.012,.03),tx,1.-tx));vec3 re=mix(sky(vUv,px,n),rf.rgb,rf.a);
    float F=clamp(.52+n.y*.22+n.x*.08,.2,.9),sh=.55+.45*sunSh(W);
    col=under*(1.-F*.75)+re*F*mix(1.,sh,.5)+uSea2*.05*sh;
    col+=re*crest*.55+uSea2*crest*.1;
    if(am>.001){float li=clamp(-dot(sl,normalize(uKeyD.xz+vec2(.001)))*3.4,-.55,.6)+clamp(sh0*.3*min(am,1.3),-.28,.3);li=mix(li,floor(li*8.+.5)/8.,.75);col*=1.+li;col+=uSea2*(.12+uAmbA*.5)*smoothstep(.25,.8,sh0)*min(am,1.2);float wc=smoothstep(.5,.72,sh0+.16*vn(vec2(a*.35,b*.8)))*smoothstep(.45,1.3,am);col=mix(col,uAmbA*.8+uKeyC*.45*sh+uSea2*.2,wc*smoothstep(.5,.56,vn(vec2(a*.55,b*1.7)+uTime*vec2(.25,-.15))*.75+vn(vec2(a*2.1,b*5.))*.25)*.8);}
    vec2 gc=floor(vec2(a*3.,b*9.));
    float gl=step(1.-uGlit*.2*exp(-pow((vUv.x-uMoonP.x)*3.4,2.)),h21(gc+floor(uTime*4.+h21(gc)*4.)*.13)*(.7+cr*.42));
    col+=uKeyC*gl*1.1*sh;
    float bm=beamAt(W);if(bm>.001){bm*=beamSh(W+vec3(0,.05,0));float sp=smoothstep(.55,.72,cr);col+=uBeamC*bm*(uSea2*1.1+.1+sp*.55)+uBeamC*bm*under*.8;}
    vec3 lit=uAmbA*1.1+uKeyC*.7*sh+uBeamC*bm*.8;
    for(int i=0;i<uNL;i++){vec3 v=uLP[i].xyz-W;float d2=dot(v,v);float q=uLP[i].w/(1.+d2*.9)*smoothstep(90.,20.,d2);if(q>.003)col+=uLC[i]*q*(uSea2*.9+.05+smoothstep(.6,.75,cr)*.55);lit+=uLC[i]*uLP[i].w/(1.+d2);}
    col*=1.-clamp(fx.b,0.,.85);
    float fo=smoothstep(.28,.4,fx.r-.25*vn(W.xz*3.+uTime*.3));
    float ed=hit?smoothstep(.34+.2*sin(uTime*1.4+vn(W.xz)*6.),.1,hw-P.y):0.;
    col=mix(col,lit*.75+uSea2*.1,clamp(fo*.75+ed*.85*uFoam,0.,.9));
    col+=uGlow*fx.g*(.55+.9*step(.62,vn(W.xz*5.+uTime*.5)));
    if(uRain>.01){vec2 rc=floor(W.xz*1.4);float a2=h21(rc)*9.,rh=h21(rc+floor(uTime*2.+a2)),rt=fract(uTime*2.+a2),r2=length(fract(W.xz*1.4)-.5);if(rh>.6)col+=uAmbA*.7*step(abs(r2-rt*.45),.07)*(1.-rt)*uRain;}
  }
  /* Dither a short ray march to hide volumetric steps. */
  float vol=0.;
  if(uBeamI>.001){vec3 bv=uBeamP-ro;float bs=dot(bv,rd),bh=uBeamR*uBeamR-dot(bv,bv)+bs*bs,bq=sqrt(max(bh,0.)),t0=max(max(rd.y<-.03?(uVolTop-ro.y)/rd.y:uNear,uNear),bs-bq),j=bay(px),st=bh>0.?(min(tEnd,bs+bq)-t0)/uSteps:0.;
    if(st>0.){for(float i=0.;i<uSteps;i++){vec3 p=ro+rd*(t0+st*(i+j));float b=beamAt(p);if(b>.002)vol+=b*(.55+1.3*vn(p.xz*.32+vec2(uTime*.25,p.y*.4))*exp(-max(0.,p.y)*.16))*beamSh(p);}
    vol*=st*.034*uVol;col+=uBeamC*vol;}}
  /* Key light shafts between shadows */
  if(uShaft.x>.001){float t1=tEnd,t0=max(t1-30.,rd.y<-.03?(uShaft.y-ro.y)/rd.y:0.);if(t1>t0){float st=(t1-t0)/uSteps,q=t0+st*bay(px),v=0.;for(int i=0;i<32;i++){if(float(i)>=uSteps)break;vec3 w=ro+rd*q;v+=sunSh(w)*(.55+.9*vn(w.xz*.55+vec2(uTime*.12,w.y*.5-uTime*.05)));q+=st;}col+=uKeyC*v*st*.005*uShaft.x;}}
  /* Point light halos */
  for(int i=0;i<uNL;i++){vec3 v=uLP[i].xyz-ro;float s=dot(v,rd);if(s<tEnd+.5){float h2=dot(v,v)-s*s;col+=uLC[i]*uLP[i].w*.03/(h2+.2)*smoothstep(14.,0.,h2);}}
  /* Mist, world boundary and weather */
  float mi=smoothstep(.42,.85,fbm(G.xz*.055+vec2(uTime*.02,uTime*.013)))*uMist*exp(-max(0.,wet?0.:P.y)*.5);
  col=mix(col,uMistC+uBeamC*vol*.5,mi*.55);
  if(uRim.y>0.&&(hit||sea))col=mix(col,uMistC*.8,smoothstep(uRim.x,uRim.y,length(G.xz-uRimC))*.85);
  if(uHaze.x>0.&&hit)col=mix(col,uMistC,clamp((t-uHaze.y)*uHaze.x,0.,.8));
  if(uRain>.01){vec2 q=px;q.x+=q.y*.28;float cx=floor(q.x),hh=h21(vec2(cx,3.)),yy=fract(q.y/uRes.y*1.6+uTime*(2.6+hh)+hh*17.);if(hh>.55)col+=(uAmbA*.55+uBeamC*vol*2.2)*smoothstep(.09,0.,yy)*uRain;}
  vec3 cop=vec3(0.);if(uSnow>.01&&uNL>0){vec3 q=ro+rd*(tEnd-1.6);for(int i=0;i<uNL;i++){vec3 v=uLP[i].xyz-q;cop+=uLC[i]*uLP[i].w*.8/(1.+dot(v,v)*.35);}}
  if(uSnow>.01)for(int l=0;l<3;l++){float fl=float(l);vec2 q=floor(px+uPan*(1.+fl*.12)+vec2(sin(uTime*.5+fl*2.)*7.+uTime*(3.+fl*3.),uTime*(15.+fl*9.)));vec2 ce=floor(q/20.);float h=h21(ce+fl*37.);vec2 g=floor(vec2(h21(ce+fl+11.),h21(ce+fl+23.))*18.),r=q-ce*20.-g;if(h>.45&&max(abs(r.x-.0),abs(r.y))<(h>.86?1.5:.5)&&r.x>=0.&&r.y>=0.)col=mix(col,uAmbA*1.1+uKeyC*.35+uBeamC*vol*2.+cop+.06,.85*uSnow);}
  o=vec4(max(col,0.),1.);
}`;
const glBlur = /*glsl*/ `precision highp float;in vec2 vUv;layout(location=0) out vec4 o;uniform sampler2D tA;uniform vec2 uDir;uniform float uTh;
void main(){vec3 c=vec3(0);float w[5]=float[5](.227,.194,.121,.054,.016);for(int i=-4;i<=4;i++){vec3 s=texture(tA,vUv+uDir*float(i)).rgb;if(uTh>0.){float l=max(s.r,max(s.g,s.b));s*=smoothstep(uTh,uTh*2.4,l);s=min(s,vec3(6.));}c+=s*w[abs(i)];}o=vec4(c,1.);}`;
const glFinal = (n) =>
  glCommon(n) +
  /*glsl*/ `layout(location=0) out vec4 o;uniform sampler2D tA,tB,tC;uniform vec2 uRes,uSub;uniform float uS,uSat,uFade,uBloom,uVig,uLevels;uniform vec3 uTint,uShade,uHigh;
void main(){vec2 p=floor(gl_FragCoord.xy/uS+1.+uSub),uv=(p+.5)/uRes;
  vec3 c=texelFetch(tA,ivec2(p),0).rgb+(texture(tB,uv).rgb*.42+texture(tC,uv).rgb*.4)*uBloom;
  c*=uTint;vec2 q=uv-.5;c*=1.-dot(q,q)*uVig;
  c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);float l=dot(c,vec3(.3,.59,.11));c=max(mix(vec3(l),c,uSat),0.);c*=mix(uShade,uHigh,smoothstep(.02,.6,l));
  c=pow(clamp(c,0.,1.),vec3(1./2.2));c=floor(c*uLevels+bay(p))/uLevels;o=vec4(c*uFade,1.);}`;
const glFxV = /*glsl*/ `in vec4 iData;out vec2 vP;out vec4 vD;void main(){vP=position.xz;vD=iData;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}`;
const glFxF = /*glsl*/ `precision highp float;in vec2 vP;in vec4 vD;uniform sampler2D tDep;uniform vec2 uRes;uniform float uTol;layout(location=0) out vec4 o;
void main(){float r=length(vP);if(r>1.||texture(tDep,gl_FragCoord.xy/uRes).r<gl_FragCoord.z-uTol)discard;float a=vD.y;
 if(vD.x<.5)o=vec4(smoothstep(.16,.0,abs(r-.82))*a,0.,0.,1.);
 else if(vD.x<1.5)o=vec4((1.-r)*a*1.3,0.,0.,1.);
 else if(vD.x<2.5)o=vec4(0.,(1.-r*r)*a,0.,1.);
 else if(vD.x<3.5)o=vec4(0.,0.,smoothstep(1.,.35,r)*a,1.);
 else o=vec4(smoothstep(.02,0.,abs(r-.97))*a,smoothstep(.16,0.,.97-r)*step(r,.97)*a*.5,0.,1.);}`;

/* Ground and water marks */
export const MARK = { ring: 0, foam: 1, glow: 2, shadow: 3, pulse: 4 };

/* Engine */
export function createEngine(o = {}) {
  const O = {
    yaw: 0.62,
    pitch: 0.66,
    viewHeight: 32,
    minWidth: 24,
    pixelsPerUnit: 11.6,
    maxLights: 28,
    maxSpots: 3,
    water: false,
    worldRadius: 0,
    worldFollow: false,
    quality: 'auto',
    shadowArea: 40,
    shadowSize: 1536,
    volumeTop: 9,
    shaftTop: 14,
    maxBits: 900,
    maxMarks: 700,
    ...o,
  };
  const cv = O.canvas,
    NF = O.maxSpots,
    NL = O.maxLights,
    COMMON = glCommon(NL),
    u = (v) => ({ value: v }),
    C = (h) => new T.Color(h);
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const ren = new T.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' }); // Throws if WebGL 2 is unavailable.
  ren.outputColorSpace = T.LinearSRGBColorSpace;
  ren.autoClear = false;
  ren.info.autoReset = false;
  const dum = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  dum.needsUpdate = true;

  /* Orthographic basis with G pointing up the screen along the ground. */
  const F = V3(),
    Rv = V3(),
    Up = V3(),
    Gv = V3(),
    orient = (yaw, pitch) => {
      O.yaw = yaw;
      O.pitch = pitch;
      F.set(-Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
      Rv.set(Math.cos(yaw), 0, -Math.sin(yaw));
      Up.copy(Rv).cross(F);
      Gv.set(-Math.sin(yaw), 0, -Math.cos(yaw));
    };
  orient(O.yaw, O.pitch);
  const CD = 110,
    NEAR = 1,
    FAR = 240;
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, NEAR, FAR),
    sunCam = new T.OrthographicCamera(-O.shadowArea, O.shadowArea, O.shadowArea, -O.shadowArea, 1, 170),
    beamCam = new T.PerspectiveCamera(46, 1, 0.6, 60);

  const U = {
    uTime: u(0),
    uCloud: u(0),
    uBeamP: u(V3()),
    uBeamD: u(V3(0, -1, 0)),
    uBeamC: u(C('#ffd998')),
    uBeamA: u(new T.Vector2(0.96, 0.98)),
    uBeamI: u(0),
    uBeamR: u(34),
    uSunM: u(new T.Matrix4()),
    uBeamM: u(new T.Matrix4()),
    tSun: u(dum),
    tBeam: u(dum),
    uKeyD: u(V3(0, 1, 0)),
    uKeyC: u(C('#fff')),
    uAmbA: u(C('#fff')),
    uAmbB: u(C('#fff')),
    uNL: u(0),
    uLP: u(Array.from({ length: NL }, () => new T.Vector4())),
    uLC: u(Array.from({ length: NL }, () => V3())),
    uMirror: u(0),
    uPass: u(0),
    uHero: u(new T.Vector4(0, 0, 0, 0)),
    uView: u(F.clone().negate()),
    uWind: u(1),
    uCover: u(0),
    uGrain: u(0.36),
    uTexel: u(O.pixelsPerUnit),
    uNF: u(0),
    uFP: u(Array.from({ length: NF }, () => new T.Vector4())),
    uFD: u(Array.from({ length: NF }, () => new T.Vector4(0, -1, 0, 0))),
    uFC: u(Array.from({ length: NF }, () => V3())),
    uFM: u(Array.from({ length: NF }, () => new T.Matrix4())),
  };
  for (let i = 0; i < NF; i++) U['tF' + i] = u(dum);
  const X = {
    tCol: u(null),
    tNor: u(null),
    tDep: u(null),
    tRef: u(null),
    tFx: u(null),
    uCamO: u(V3()),
    uCamR: u(Rv),
    uCamU: u(Up),
    uCamF: u(F),
    uSkyA: u(C()),
    uSkyB: u(C()),
    uSea1: u(C()),
    uSea2: u(C()),
    uMoonC: u(C()),
    uGlow: u(C('#39e8d0')),
    uMistC: u(C()),
    uHalf: u(new T.Vector2()),
    uRes: u(new T.Vector2()),
    uPar: u(new T.Vector2()),
    uPan: u(new T.Vector2()),
    uMoonP: u(new T.Vector2(0.72, 0.74)),
    uRim: u(new T.Vector2(O.worldRadius * 0.86, O.worldRadius * 1.13)),
    uEdge: u(new T.Vector2(0.5, 1.45)),
    uRimC: u(new T.Vector2()),
    uHaze: u(new T.Vector2()),
    uNear: u(NEAR),
    uFar: u(FAR),
    uStars: u(1),
    uAur: u(0),
    uRain: u(0),
    uSnow: u(0),
    uMist: u(0.5),
    uWave: u(1),
    uGlit: u(1),
    uSteps: u(18),
    uWater: u(O.water ? 1 : 0),
    uVolTop: u(O.volumeTop),
    uVol: u(1),
    uFoam: u(1),
    uSwell: u(0),
    uAO: u(1),
    uRefl: u(1),
    uShaft: u(new T.Vector2(0, O.shaftTop)),
    uIs: u(Array.from({ length: 8 }, () => V3())),
  };

  const scene = new T.Scene(),
    fxS = new T.Scene();
  /* vertex modifies local position p. Supply extra declarations and uniforms separately. */
  const material = ({ vertex = '', decl = '', uniforms = {}, lit = u(1e6), mask = u(0) } = {}) =>
    new T.ShaderMaterial({
      glslVersion: T.GLSL3,
      vertexShader: glVert.replace('/*DECL*/', decl).replace('/*VERTEX*/', vertex),
      fragmentShader: COMMON + glSpotlight(NF) + glFrag,
      uniforms: { ...U, uLit: lit, uMask: mask, ...uniforms },
      side: T.DoubleSide,
    });
  /* lit enables pieces in order. mask selects up to 31 pieces independently. */
  const base = material();
  const group = (parent = scene) => {
    const g = new T.Group();
    parent.add(g);
    return g;
  };
  const mesh = (
    geo,
    {
      material: m = base,
      parent = scene,
      x = 0,
      y = 0,
      z = 0,
      ry = 0,
      s = 1,
      noBeam = false,
      noReflect = false,
      shadowOnly = false,
      noFocus = false,
      cull = false,
    } = {},
  ) => {
    const q = new T.Mesh(geo, m);
    q.frustumCulled = cull;
    /* Cull large stationary pieces outside the view. */ q.position.set(x, y, z);
    q.rotation.y = ry;
    q.scale.setScalar(s);
    q.userData = { noBeam, noReflect, shadowOnly, noFocus };
    parent.add(q);
    q.updateMatrixWorld();
    return q;
  };
  const _o = new T.Object3D(),
    _y = V3(0, 1, 0),
    _d = V3();
  const instanced = (
    geo,
    max,
    { material: m = base, parent = scene, noBeam = false, noReflect = false, noFocus = false } = {},
  ) => {
    const src = geo;
    geo = new T.BufferGeometry();
    for (const k in src.attributes) if (k !== 'iData') geo.setAttribute(k, src.attributes[k]);
    if (src.index) geo.setIndex(src.index); // Shared models keep separate instance data per group.
    const D = new T.InstancedBufferAttribute(new Float32Array(max * 4).fill(1), 4);
    geo.setAttribute('iData', D);
    const I = new T.InstancedMesh(geo, m, max);
    I.frustumCulled = false;
    I.count = 0;
    I.userData = { noBeam, noReflect, noFocus };
    parent.add(I);
    const set = (r, g, b, e) => {
      _o.updateMatrix();
      I.setMatrixAt(I.count, _o.matrix);
      D.setXYZW(I.count++, r, g, b, e);
    };
    I.begin = () => {
      I.count = 0;
      return I;
    };
    I.put = (x, y, z, { ry = 0, rx = 0, rz = 0, s = 1, sy = s, r = 1, g = 1, b = 1, glow = 1 } = {}) => {
      if (I.count >= max) return;
      _o.position.set(x, y, z);
      _o.rotation.set(rx, ry, rz, 'YXZ');
      _o.scale.set(s, sy, s);
      set(r, g, b, glow);
    };
    I.bone = (a, b, w = 1, c = [1, 1, 1]) => {
      if (I.count >= max) return;
      _d.copy(b).sub(a);
      const l = _d.length() || 0.001;
      _o.position.copy(a);
      _o.quaternion.setFromUnitVectors(_y, _d.multiplyScalar(1 / l));
      _o.scale.set(w, l, w);
      set(c[0], c[1], c[2], 1);
    }; // Stretch a unit-height part between endpoints.
    I.end = () => {
      I.instanceMatrix.needsUpdate = D.needsUpdate = true;
    };
    return I;
  };

  /* Group [x,y,z,options] instances by region and draw visible regions only. */
  const scatter = (geo, itemsList, { cell = 26, ...o } = {}) => {
    const Z = new Map();
    for (const p of itemsList) {
      const k = Math.floor(p[0] / cell) + ',' + Math.floor(p[2] / cell);
      Z.has(k) ? Z.get(k).push(p) : Z.set(k, [p]);
    }
    return [...Z.values()].map((l) => {
      const I = instanced(geo, l.length, o);
      I.begin();
      for (const p of l) I.put(...p);
      I.end();
      I.computeBoundingSphere();
      I.frustumCulled = true;
      return I;
    });
  };

  /* Render targets */
  const depT = (w, h) => new T.DepthTexture(w, h, T.UnsignedIntType),
    near = { minFilter: T.NearestFilter, magFilter: T.NearestFilter },
    li = { minFilter: T.LinearFilter, magFilter: T.LinearFilter };
  const shRT = (n) => new T.WebGLRenderTarget(n, n, { ...near, depthTexture: depT(n, n) }),
    Q = { low: 2, medium: 1 }[O.quality] || 0,
    sunSize = Q > 1 ? Math.min(1024, O.shadowSize) : O.shadowSize,
    sunRT = shRT(sunSize);
  let beamRT = null;
  let RT = {},
    W = 2,
    H = 2,
    S = 3,
    VH = 30,
    cw = 1,
    ch = 1,
    cost = 0,
    extra = Q > 1 ? 1 : 0,
    px = 1;
  const tri = new T.BufferGeometry();
  tri.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  tri.setAttribute('uv', new T.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
  const qS = new T.Scene(),
    qM = new T.Mesh(tri),
    qC = new T.Camera();
  qM.frustumCulled = false;
  qS.add(qM);
  const pass = (m, rt) => {
    qM.material = m;
    ren.setRenderTarget(rt);
    ren.render(qS, qC);
  };
  const full = (f, un) =>
    new T.ShaderMaterial({
      glslVersion: T.GLSL3,
      vertexShader: glQuad,
      fragmentShader: f,
      uniforms: un,
      depthTest: false,
      depthWrite: false,
    });
  const mComp = full(COMMON + glComp, { ...U, ...X }),
    mBlur = full(glBlur, { tA: u(null), uDir: u(new T.Vector2()), uTh: u(0) });
  const mFin = full(glFinal(1), {
    ...U,
    uLP: u([new T.Vector4()]),
    uLC: u([V3()]),
    tA: u(null),
    tB: u(null),
    tC: u(null),
    uRes: X.uRes,
    uSub: u(new T.Vector2()),
    uS: u(3),
    uSat: u(1.02),
    uFade: u(1),
    uTint: u(C('#fff')),
    uShade: u(C('#fff')),
    uHigh: u(C('#fff')),
    uBloom: u(1),
    uVig: u(0.75),
    uLevels: u(26),
  });

  function resize() {
    const d = Math.min(devicePixelRatio || 1, 3);
    [cw, ch] = O.size ? O.size() : [innerWidth, innerHeight];
    const w = Math.max(2, Math.round(cw * d)),
      h = Math.max(2, Math.round(ch * d));
    VH = Math.max(O.viewHeight, O.minWidth / (w / h));
    S = Math.max(1, Math.round(h / (VH * O.pixelsPerUnit))) + cost + extra;
    W = Math.ceil(w / S) + 3;
    H = Math.ceil(h / S) + 3;
    ren.setPixelRatio(1);
    ren.setSize(w, h, false);
    cv.style.width = cw + 'px';
    cv.style.height = ch + 'px';
    /* The key shadow is the costliest pass without a GPU, so quality levels shrink it too. */
    const n = Math.round(sunSize / (cost + 1));
    sunRT.setSize(n, n);
    for (const k in RT) RT[k].dispose();
    const hf = { type: T.HalfFloatType, depthBuffer: false };
    RT = {
      a: new T.WebGLRenderTarget(W, H, {
        ...near,
        type: T.HalfFloatType,
        count: 2,
        depthTexture: depT(W, H),
      }),
      ...(O.water ? { r: new T.WebGLRenderTarget(W, H, { ...li, type: T.HalfFloatType }) } : {}),
      f: new T.WebGLRenderTarget(W, H, { ...li, ...hf }),
      c: new T.WebGLRenderTarget(W, H, { ...near, ...hf }),
    };
    for (const [k, q] of [
      ['b1', 2],
      ['b2', 2],
      ['b3', 5],
      ['b4', 5],
    ])
      RT[k] = new T.WebGLRenderTarget(Math.ceil(W / q), Math.ceil(H / q), { ...li, ...hf });
    px = (VH * S) / h;
    cam.top = (H * px) / 2;
    cam.bottom = -cam.top;
    cam.right = (W * px) / 2;
    cam.left = -cam.right;
    cam.updateProjectionMatrix();
    X.uHalf.value.set(cam.right, cam.top);
    X.uRes.value.set(W, H);
    mFin.uniforms.uS.value = S;
  }

  /* Flat decals tint ground or water. */
  const fxG = new T.PlaneGeometry(2, 2);
  fxG.rotateX(-Math.PI / 2);
  const fxD = new T.InstancedBufferAttribute(new Float32Array(O.maxMarks * 4), 4);
  fxG.setAttribute('iData', fxD);
  const iFx = new T.InstancedMesh(
    fxG,
    new T.ShaderMaterial({
      glslVersion: T.GLSL3,
      vertexShader: glFxV,
      fragmentShader: glFxF,
      uniforms: { tDep: X.tDep, uRes: X.uRes, uTol: u(0.6 / (FAR - NEAR)) },
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: T.CustomBlending,
      blendSrc: T.OneFactor,
      blendDst: T.OneFactor,
      side: T.DoubleSide,
    }),
    O.maxMarks,
  );
  iFx.frustumCulled = false;
  fxS.add(iFx);
  const marks = [],
    bits = [],
    spots = [];
  const mark = (type, x, y, z, { r0 = 0.5, r1 = r0, life = 1, a = 1 } = {}) => {
    if (marks.length < O.maxMarks) marks.push({ type, x, y, z, r0, r1, l: life, m: life, a });
  };
  const spot = (type, x, y, z, r, a = 1) => spots.push([type, x, y, z, r, a]); // Single-frame contact shadow or aura

  /* Instanced lit or emissive cubes */
  const cube = new T.BoxGeometry(1, 1, 1).toNonIndexed();
  cube.deleteAttribute('uv');
  {
    const n = cube.attributes.position.count;
    cube.setAttribute('aCol', new T.BufferAttribute(new Float32Array(n * 4).fill(1), 4));
    cube.setAttribute('aFx', new T.BufferAttribute(new Float32Array(n), 1));
  }
  const iBit = instanced(cube, O.maxBits, { noBeam: true, noFocus: true });
  const _c = C(),
    lin = (h) => {
      _c.set(h);
      return [_c.r, _c.g, _c.b];
    };
  const bit = (x, y, z, q = {}) => {
    if (bits.length >= O.maxBits) return;
    const c = lin(q.color || '#fff');
    bits.push({
      x,
      y,
      z,
      vx: 0,
      vy: 0,
      vz: 0,
      g: 0,
      s: 0.12,
      grow: 0,
      drag: 0,
      sway: 0,
      blink: 0,
      glow: 0,
      life: 1,
      floor: -1e9,
      ...q,
      m: q.life || 1,
      l: q.life || 1,
      c,
    });
  };
  const burst = (x, y, z, n, color, { speed = 4, glow = 3, g = -5, size = 0.13, life = 0.8 } = {}) => {
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU),
        v = rand(0.3, 1) * speed;
      bit(x, y, z, {
        color,
        glow,
        g,
        drag: 1,
        s: size * rand(0.6, 1.3),
        life: life * rand(0.6, 1.4),
        vx: Math.cos(a) * v,
        vz: Math.sin(a) * v,
        vy: rand(0.4, 1.2) * speed,
      });
    }
  };
  /* Emit around a point or camera each frame. */
  const ambient = (kind, dt, { rate = 9, at = focus, area = 22, y = 0, color } = {}) => {
    let n = rate * dt;
    n = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0);
    while (n--) {
      const a = rand(0, TAU),
        r = Math.sqrt(Math.random()) * area,
        x = at.x + Math.cos(a) * r,
        z = at.z + Math.sin(a) * r;
      if (kind === 'fireflies')
        bit(x, y + rand(0.4, 2.6), z, {
          color: color || '#d8ff70',
          glow: 3,
          s: 0.1,
          life: rand(2.5, 5),
          vx: rand(-0.4, 0.4),
          vz: rand(-0.4, 0.4),
          vy: rand(-0.05, 0.2),
          sway: 1,
          blink: 1,
        });
      if (kind === 'petals')
        bit(x, y + rand(4, 7), z, {
          color: color || '#ff9cc4',
          glow: 0.12,
          s: 0.13,
          life: rand(5, 8),
          vx: rand(0.5, 1.4),
          vz: rand(-0.4, 0.6),
          vy: -0.65,
          sway: 1,
          floor: y + 0.04,
        });
      if (kind === 'smoke')
        bit(x, y, z, {
          color: color || '#9a94b0',
          s: 0.2,
          grow: 0.16,
          life: 2.4,
          vx: 0.35,
          vy: 0.9,
          glow: 0.05,
        });
      if (kind === 'embers')
        bit(x, y, z, {
          color: color || '#ff9a3c',
          glow: 5,
          s: 0.1,
          life: rand(1, 2.4),
          vx: rand(-0.4, 0.8),
          vz: rand(-0.4, 0.4),
          vy: rand(1, 2.4),
          sway: 1,
        });
    }
  };

  /* Persistent lamps and per-frame light() calls */
  const lamps = [],
    now = [],
    _col = {};
  const toC = (c) => (typeof c === 'string' ? (_col[c] ||= C(c)) : c);
  const light = (x, y, z, color, power = 2) => {
    now.push([x, y, z, toC(color), power]);
  };
  const lamp = (x, y, z, color, power = 2, flicker = 0.05) => {
    const l = { x, y, z, color: toC(color), power, flicker, ph: rand(0, 9) };
    lamps.push(l);
    return l;
  };
  /* Local shadow casters. Keep the nearest maxSpots lights. Use a half-angle up to 1.3 radians and flicker for variation. */
  const spotlights = [],
    fCam = new T.PerspectiveCamera(90, 1, 0.15, 60),
    slot = [];
  let nFrame = 0;
  const spotlight = (
    x,
    y,
    z,
    { target = [x, y - 1, z], color = '#ffb468', power = 4, angle = 1.1, range = 18, flicker = 0 } = {},
  ) => {
    const f = {
      pos: V3(x, y, z),
      target: V3(...target),
      color: toC(color),
      power,
      angle,
      range,
      flicker,
      ph: rand(0, 9),
      id: spotlights.length + 1,
    };
    spotlights.push(f);
    return f;
  };
  const beam = {
    pos: V3(0, 6, 0),
    target: V3(),
    color: C('#ffd998'),
    power: 0,
    range: 34,
    angle: 0.2,
    soft: 0.72,
  }; // Half-angle in radians
  const focus = V3(),
    E = { day: 0, rain: 0, flash: 0 };
  let quake = 0,
    time = 0,
    bloom = 1;
  let lampScale = 1;

  function applyMood(m) {
    const L = (t, k, p = 1) => t.copy(toC(m[k])).multiplyScalar(p);
    L(X.uSkyA.value, 'sky1');
    L(X.uSkyB.value, 'sky2');
    L(X.uSea1.value, 'water1');
    L(X.uSea2.value, 'water2');
    L(U.uKeyC.value, 'key', m.keyPower);
    L(U.uAmbA.value, 'amb1', m.ambPower);
    L(U.uAmbB.value, 'amb2', m.ambPower);
    L(X.uMoonC.value, 'moon', m.moonPower);
    L(X.uMistC.value, 'mistColor');
    L(mFin.uniforms.uTint.value, 'tint', m.exposure);
    L(mFin.uniforms.uShade.value, 'shadows');
    L(mFin.uniforms.uHigh.value, 'highlights');
    X.uMoonP.value.set(...m.moonPos);
    const d = m.keyDir;
    U.uKeyD.value.set(0, d[1], 0).addScaledVector(Rv, d[0]).addScaledVector(Gv, -d[2]).normalize();
    X.uStars.value = m.stars;
    X.uAur.value = m.aurora;
    X.uRain.value = E.rain = m.rain;
    X.uSnow.value = m.snow;
    X.uShaft.value.x = m.shafts;
    U.uCover.value = m.cover;
    X.uMist.value = m.mist;
    X.uWave.value = m.waves;
    X.uGlit.value = m.glitter;
    U.uCloud.value = m.clouds;
    U.uWind.value = m.wind;
    mFin.uniforms.uSat.value = m.saturation;
    lampScale = m.lamps;
    bloom = m.bloom;
    if (E.flash > 0) {
      const q = E.flash * E.flash * (calm ? 0.4 : 1);
      U.uKeyC.value.lerp(C('#dfe8ff').multiplyScalar(3.4), q * 0.8);
      U.uAmbA.value.lerp(C('#a8b8ff'), q * 0.5);
      X.uSkyB.value.lerp(C('#b8c8ff'), q * 0.5);
    }
  }

  function step(dt) {
    // Particles and marks
    time += dt;
    U.uTime.value = time;
    quake = Math.max(0, quake - dt);
    E.flash = Math.max(0, E.flash - dt * 1.7);
    for (const p of bits) {
      p.l -= dt;
      p.vy += p.g * dt;
      if (p.drag) {
        p.vx *= 1 - dt * p.drag;
        p.vz *= 1 - dt * p.drag;
      }
      p.x += (p.vx + (p.sway ? Math.sin(time * 1.3 + p.z) * 0.5 * p.sway : 0)) * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.s += p.grow * dt;
      if (p.y < p.floor) {
        p.y = p.floor;
        p.vx *= 0.9;
        p.vz *= 0.9;
      }
    }
    for (const m of marks) m.l -= dt;
    for (const A of [bits, marks])
      for (let i = A.length - 1; i >= 0; i--)
        if (A[i].l <= 0) {
          A[i] = A[A.length - 1];
          A.pop();
        }
  }
  function flush() {
    iBit.begin();
    for (const p of bits) {
      const f = Math.min(1, (p.l / p.m) * 2.5),
        k = p.blink ? f * (0.4 + 0.6 * Math.max(0, Math.sin(p.l * 4))) : f;
      iBit.put(p.x, p.y, p.z, {
        ry: p.l * 2,
        rx: p.l * 3,
        s: Math.max(0.09, p.s * (p.blink ? 1 : f)),
        r: p.c[0],
        g: p.c[1],
        b: p.c[2],
        glow: p.glow * k,
      });
    }
    iBit.end();
    let n = 0;
    const F2 = (type, x, y, z, r, a) => {
      if (n >= O.maxMarks) return;
      _o.position.set(x, y, z);
      _o.rotation.set(0, 0, 0);
      _o.scale.set(r, r, r);
      _o.updateMatrix();
      iFx.setMatrixAt(n, _o.matrix);
      fxD.setXYZW(n++, type, a, 0, 0);
    };
    for (const m of marks) {
      const f = 1 - m.l / m.m;
      F2(
        m.type,
        m.x,
        m.y,
        m.z,
        mix(m.r0, m.r1, m.type === 4 ? f : Math.sqrt(f)),
        m.a * (1 - f) * (m.type === 2 || m.type === 3 ? Math.min(1, f * 5) : 1),
      );
    }
    for (const s of spots) F2(...s);
    spots.length = 0;
    iFx.count = n;
    iFx.instanceMatrix.needsUpdate = fxD.needsUpdate = true;
    // Fade distant lights near the selection boundary.
    const L = [],
      add = (x, y, z, c, p) => {
        const d = Math.hypot(x - focus.x, z - focus.z);
        if (d < VH * 1.15 * Math.max(1, (cw / ch) * 0.62) && p > 0.02) L.push([d - p * 1.5, x, y, z, c, p]);
      };
    for (const l of lamps)
      add(
        l.x,
        l.y,
        l.z,
        l.color,
        l.power *
          lampScale *
          (1 + l.flicker * Math.sin(time * 7 + l.ph) + l.flicker * 0.5 * Math.sin(time * 17 + l.ph * 3)),
      );
    for (const l of now) add(l[0], l[1], l[2], l[3], l[4] * lampScale);
    now.length = 0;
    L.sort((a, b) => a[0] - b[0]);
    const c = Math.min(NL, L.length);
    U.uNL.value = c;
    for (let i = 0; i < c; i++) {
      const l = L[i],
        fd = L.length > NL ? clamp((NL - i) / 5) : 1;
      U.uLP.value[i].set(l[1], l[2], l[3], l[5] * fd);
      U.uLC.value[i].set(l[4].r, l[4].g, l[4].b);
    }
  }
  const _q = V3(),
    hide = (k, v) =>
      scene.traverse((q) => {
        if (!q.userData[k]) return;
        if (v) {
          q.userData.was = q.visible;
          q.visible = false;
        } else q.visible = q.userData.was;
      });
  function render() {
    ren.info.reset();
    flush();
    if (!W || !RT.a) resize();
    const sx = quake > 0 && !calm ? Math.sin(time * 70) * quake * 0.5 : 0,
      a = focus.dot(Rv) + sx,
      b = focus.dot(Up),
      sa = Math.round(a / px) * px,
      sb = Math.round(b / px) * px;
    cam.position
      .copy(focus)
      .addScaledVector(Rv, sa - a + sx)
      .addScaledVector(Up, sb - b)
      .addScaledVector(F, -CD);
    cam.up.copy(Up);
    cam.lookAt(_q.copy(cam.position).add(F));
    cam.updateMatrixWorld();
    X.uCamO.value.copy(cam.position);
    if (O.worldFollow) X.uRimC.value.set(focus.x, focus.z);
    X.uPan.value.set(Math.round(sa / px), Math.round(sb / px));
    X.uPar.value.set(Math.round((sa / px) * 0.12), Math.round((sb / px) * 0.12));
    mFin.uniforms.uSub.value.set((a - sa) / px, (b - sb) / px);
    scene.updateMatrixWorld();
    // Snap the key shadow camera to texels to prevent shimmer.
    U.uPass.value = 1;
    U.tSun.value = U.tBeam.value = dum;
    const kd = U.uKeyD.value;
    sunCam.up.set(0, Math.abs(kd.y) > 0.98 ? 0 : 1, Math.abs(kd.y) > 0.98 ? 1 : 0);
    sunCam.position.copy(kd).multiplyScalar(80);
    sunCam.lookAt(0, 0, 0);
    sunCam.updateMatrixWorld();
    const e = sunCam.matrixWorld.elements,
      tx = (2 * O.shadowArea) / sunRT.width,
      r = V3(e[0], e[1], e[2]),
      v = V3(e[4], e[5], e[6]),
      ra = Math.round(focus.dot(r) / tx) * tx,
      va = Math.round(focus.dot(v) / tx) * tx;
    sunCam.position
      .copy(kd)
      .multiplyScalar(80 + focus.dot(kd))
      .addScaledVector(r, ra)
      .addScaledVector(v, va);
    sunCam.updateMatrixWorld();
    U.uSunM.value.multiplyMatrices(sunCam.projectionMatrix, sunCam.matrixWorldInverse);
    ren.setRenderTarget(sunRT);
    ren.clear();
    ren.render(scene, sunCam);
    U.uBeamI.value = beam.power;
    if (beam.power > 0.001) {
      const bd = U.uBeamD.value.copy(beam.target).sub(beam.pos).normalize();
      U.uBeamP.value.copy(beam.pos);
      U.uBeamC.value.copy(toC(beam.color));
      U.uBeamR.value = beam.range;
      U.uBeamA.value.set(Math.cos(beam.angle), Math.cos(beam.angle * beam.soft));
      beamCam.fov = Math.min(140, beam.angle * 2 * 57.3 * 1.25 + 8);
      beamCam.far = beam.range * 1.4;
      beamCam.updateProjectionMatrix();
      beamCam.position.copy(beam.pos);
      beamCam.up.set(0, Math.abs(bd.y) > 0.98 ? 0 : 1, Math.abs(bd.y) > 0.98 ? 1 : 0);
      beamCam.lookAt(_q.copy(beam.pos).add(bd));
      beamCam.updateMatrixWorld();
      U.uBeamM.value.multiplyMatrices(beamCam.projectionMatrix, beamCam.matrixWorldInverse);
      beamRT ||= shRT(768);
      hide('noBeam', 1);
      ren.setRenderTarget(beamRT);
      ren.clear();
      ren.render(scene, beamCam);
      hide('noBeam', 0);
    }
    {
      // Rotate shadow map updates when three or more spots are active.
      const L0 = spotlights
          .filter((f) => f.power > 0.02)
          .map((f) => [
            Math.hypot(f.pos.x - focus.x, f.pos.y - focus.y, f.pos.z - focus.z) - f.range * 0.5,
            f,
          ])
          .filter((q) => q[0] < VH * Math.max(1, (cw / ch) * 0.6))
          .sort((a, b) => a[0] - b[0]),
        limit = cost > 1 ? 1 : NF,
        cut = L0[limit]?.[0] ?? 1e9,
        L = L0.slice(0, limit).map((q) => {
          q[1].fade = clamp((cut - q[0]) / 3);
          return q[1];
        });
      nFrame++;
      /* Fade the last visible light. */ const used = new Set(L);
      for (let i = 0; i < NF; i++) if (slot[i] && !used.has(slot[i].f)) slot[i].f = null;
      for (const f of L)
        if (!slot.some((q) => q?.f === f)) {
          let i = 0;
          while (slot[i]?.f) i++;
          (slot[i] ||= { rt: shRT(640) }).f = f;
          slot[i].fresh = 1;
        }
      let n = 0;
      if (L.length) {
        hide('noFocus', 1);
        for (let i = 0; i < NF; i++) {
          const q = slot[i],
            f = q?.f;
          if (!f) {
            U.uFC.value[i].set(0, 0, 0);
            continue;
          }
          n = i + 1;
          const d = _q.copy(f.target).sub(f.pos).normalize(),
            k =
              f.power *
              f.fade *
              lampScale *
              (1 + f.flicker * (Math.sin(time * 9 + f.ph) * 0.6 + Math.sin(time * 23 + f.ph * 3) * 0.4));
          U.uFP.value[i].set(f.pos.x, f.pos.y, f.pos.z, f.range);
          U.uFD.value[i].set(d.x, d.y, d.z, Math.cos(Math.min(1.45, f.angle)));
          U.uFC.value[i].set(f.color.r * k, f.color.g * k, f.color.b * k);
          if (!q.fresh && L.length > 2 && (nFrame + i) % 2) continue;
          q.fresh = 0;
          fCam.fov = Math.min(165, f.angle * 114.6 + 4);
          fCam.far = f.range * 1.3;
          fCam.updateProjectionMatrix();
          fCam.position.copy(f.pos);
          fCam.up.set(0, Math.abs(d.y) > 0.96 ? 0 : 1, Math.abs(d.y) > 0.96 ? 1 : 0);
          fCam.lookAt(V3().copy(f.pos).add(d));
          fCam.updateMatrixWorld();
          U.uFM.value[i].multiplyMatrices(fCam.projectionMatrix, fCam.matrixWorldInverse);
          U['tF' + i].value = dum;
          ren.setRenderTarget(q.rt);
          ren.clear();
          ren.render(scene, fCam);
          U['tF' + i].value = q.rt.depthTexture;
        }
        hide('noFocus', 0);
      }
      U.uNF.value = n;
      for (let i = 0; i < NF; i++) if (slot[i]) U['tF' + i].value = slot[i].rt.depthTexture;
    }
    hide('shadowOnly', 1);
    U.uPass.value = 0;
    U.tSun.value = sunRT.depthTexture;
    U.tBeam.value = beam.power > 0.001 ? beamRT.depthTexture : dum;
    ren.setClearColor(0, 0);
    ren.setRenderTarget(RT.a);
    ren.clear();
    ren.render(scene, cam);
    if (O.water) {
      ren.setRenderTarget(RT.r);
      ren.clear();
      U.uMirror.value = 1;
      hide('noReflect', 1);
      ren.render(scene, cam);
      hide('noReflect', 0);
      U.uMirror.value = 0;
    }
    hide('shadowOnly', 0);
    X.tDep.value = RT.a.depthTexture;
    ren.setRenderTarget(RT.f);
    ren.clear();
    ren.render(fxS, cam);
    X.tCol.value = RT.a.textures[0];
    X.tNor.value = RT.a.textures[1];
    X.tRef.value = O.water ? RT.r.texture : dum;
    X.tFx.value = RT.f.texture;
    pass(mComp, RT.c);
    const B = (s, d, th, x, y) => {
      const n = mBlur.uniforms;
      n.tA.value = s.texture;
      n.uTh.value = th;
      n.uDir.value.set(x / d.width, y / d.height);
      pass(mBlur, d);
    };
    B(RT.c, RT.b1, 0.95, 1, 0);
    B(RT.b1, RT.b2, 0, 0, 1);
    B(RT.b2, RT.b3, 0, 1, 0);
    B(RT.b3, RT.b4, 0, 0, 1);
    const f = mFin.uniforms;
    f.uBloom.value = bloom;
    f.tA.value = RT.c.texture;
    f.tB.value = RT.b2.texture;
    f.tC.value = RT.b4.texture;
    pass(mFin, null);
  }

  /* Screen and world coordinates */
  const rayBeam = (cx, cy) => {
    const q = cv.getBoundingClientRect(),
      nx = (cx - q.left) / (q.width || 1),
      ny = (cy - q.top) / (q.height || 1);
    return focus
      .clone()
      .addScaledVector(Rv, ((nx - 0.5) * VH * cw) / ch)
      .addScaledVector(Up, (0.5 - ny) * VH);
  };
  /* Intersect the pointer ray with a plane. Use (0,1,0) for ground or (0,0,1) for a side view. */
  const toPlane = (cx, cy, point, normal) => {
    const p = rayBeam(cx, cy),
      d = F.dot(normal);
    return Math.abs(d) < 1e-4 ? p : p.addScaledVector(F, (point.dot(normal) - p.dot(normal)) / d);
  };
  const toGround = (cx, cy, y = 0) => toPlane(cx, cy, V3(0, y, 0), V3(0, 1, 0));
  const toScreen = (p) => {
    const d = _q.copy(p).sub(focus),
      q = cv.getBoundingClientRect(),
      k = q.height / VH;
    return { x: q.left + q.width / 2 + d.dot(Rv) * k, y: q.top + q.height / 2 - d.dot(Up) * k };
  };
  const moveDir = (x, y) => V3().addScaledVector(Rv, x).addScaledVector(Gv, y); // Convert player input to ground direction.

  /* Adaptive loop. Tests set window.__manual to drive tick() directly. */
  /* Match shader waves so objects float at the visible surface. */
  const waveA = (x, z) => {
    let a = 1;
    for (const i of X.uIs.value) {
      if (i.z < 0.5) break;
      a *= mix(0.2, 1, smooth(i.z, i.z + 12, Math.hypot(x - i.x, z - i.y)));
    }
    return a * X.uSwell.value;
  };
  const wave = (x, z) =>
    waveA(x, z) *
    (0.5 * Math.sin(x * 0.17 + z * 0.11 + time * 0.95) +
      0.3 * Math.sin(-x * 0.13 + z * 0.27 + time * 1.25) +
      0.2 * Math.sin(x * 0.42 + z * 0.2 + time * 1.8));
  const isles = (l) => X.uIs.value.forEach((v, i) => (l[i] ? v.set(...l[i]) : v.set(0, 0, 0)));
  /* Cut between fixed angles to preserve the pixel grid. Side (0,.15), isometric (.62,.66), overhead (0,1.35). */
  const setCamera = (yaw, pitch) => {
    orient(yaw, pitch);
    U.uView.value.copy(F).negate();
    resize();
  };
  const setView = (vh, mw = O.minWidth, ppu = O.pixelsPerUnit) => {
    Object.assign(O, { viewHeight: vh, minWidth: mw, pixelsPerUnit: ppu });
    U.uTexel.value = ppu;
    resize();
  };
  /* Smooth follow with optional limits along each axis. */
  const follow = (p, dt, k = 4, limits = {}) => {
    focus.lerp(p, 1 - Math.exp(-k * dt));
    for (const a of ['x', 'y', 'z'])
      focus[a] = clamp(focus[a], limits[a + '0'] ?? -1e9, limits[a + '1'] ?? 1e9);
  };
  /* Dither a hole through foreground occluders. Radius zero disables it. */
  const seeThrough = (p, radius = 2) => U.uHero.value.set(p.x, p.y, p.z, radius);
  const remove = (o) => {
    o.parent?.remove(o);
    o.traverse?.((q) => {
      q.geometry?.dispose();
      if (q.material && q.material !== base) q.material.dispose();
    });
  };

  let paused = false,
    last = 0,
    slow = 0,
    fast = 0,
    nf = 0,
    elapsed = 0,
    gap = 0,
    raf = 0,
    alive = true,
    waitTime = 3;
  const tick = (dt, update, draw = true) => {
    step(dt);
    update?.(dt, time);
    if (draw) render();
    else {
      spots.length = now.length = 0;
    }
  };
  /* Adaptive quality uses increasing delays to prevent oscillation. */
  function adapt(ms) {
    if (ms > (gap ? gap * 1.6 : 27)) slow++;
    else if (!gap && ms < 18.5) fast++;
    elapsed += ms;
    /* Computers without a GPU may draw a few frames per second, so review by time as well as by count. */
    if (++nf < 4 || (nf < 120 && elapsed < 3000)) return;
    if (!document.hidden && O.quality === 'auto') {
      if (slow > nf * 0.58) {
        waitTime = Math.min(40, waitTime * 2);
        if (X.uSteps.value > 10) X.uSteps.value = 10;
        else if (cost < 2) {
          cost++;
          resize();
        }
      } else if (fast > nf * 0.93 && (cost > 0 || X.uSteps.value < 18) && --waitTime <= 0) {
        waitTime = 6;
        if (cost > 0) {
          cost--;
          resize();
        } else X.uSteps.value = 18;
      }
    }
    slow = fast = nf = elapsed = 0;
  }
  function run(update) {
    /* Advance manually with tick(dt, n, draw). */
    E.tick = (dt, n = 1, draw = true) => {
      for (let i = 0; i < n; i++) tick(dt, update, draw && i === n - 1);
    };
    if (window.__manual) {
      E.tick(0.016);
      return;
    }
    cancelAnimationFrame(raf);
    last = performance.now();
    raf = requestAnimationFrame(function f(n) {
      if (!alive) return;
      const ms = n - last;
      if (ms < gap - 4) {
        raf = requestAnimationFrame(f);
        return;
      }
      last = n;
      if (!paused) {
        adapt(ms);
        tick(clamp(ms / 1000, 0.001, 0.05), update);
      }
      raf = requestAnimationFrame(f);
    });
  }
  const stop = () => cancelAnimationFrame(raf);
  const dispose = () => {
    alive = false;
    stop();
    removeEventListener('resize', resize);
    scene.traverse((q) => {
      q.geometry?.dispose();
      q.material?.dispose();
    });
    fxS.traverse((q) => {
      q.geometry?.dispose();
      q.material?.dispose();
    });
    for (const k in RT) RT[k].dispose();
    sunRT.dispose();
    beamRT?.dispose();
    slot.forEach((q) => q?.rt.dispose());
    [mComp, mBlur, mFin].forEach((m) => m.dispose());
    tri.dispose();
    dum.dispose();
    ren.dispose();
  };
  addEventListener('resize', resize);
  resize();
  Object.assign(E, {
    scene,
    group,
    mesh,
    remove,
    instanced,
    scatter,
    material,
    uniform: u,
    lamp,
    lamps,
    light,
    spotlight,
    spotlights,
    beam,
    focus,
    mark,
    spot,
    bit,
    burst,
    ambient,
    applyMood,
    setView,
    setCamera,
    follow,
    seeThrough,
    wave,
    isles,
    swell: X.uSwell,
    viewH: () => VH,
    render,
    step,
    run,
    stop,
    dispose,
    resize,
    toGround,
    toPlane,
    toScreen,
    moveDir,
    right: Rv,
    up: Gv,
    view: F,
    calm,
    renderer: ren,
    clearFx: () => {
      bits.length = marks.length = 0;
    },
    look: {
      edge: X.uEdge.value,
      glow: X.uGlow.value,
      grain: U.uGrain,
      vignette: mFin.uniforms.uVig,
      levels: mFin.uniforms.uLevels,
      fade: mFin.uniforms.uFade,
      volume: X.uVol,
      foam: X.uFoam,
      haze: X.uHaze.value,
      occlusion: X.uAO,
      reflections: X.uRefl,
      shaftTop: (v) => {
        X.uShaft.value.y = v;
      },
    },
    shake: (v) => {
      quake = Math.max(quake, v);
    },
    pause: (v) => {
      paused = v;
    },
    /* Draw at about 30 fps when nobody is playing. */
    idle: (v) => {
      gap = v ? 1000 / 30 : 0;
    },
    stats: () => ({
      lights: U.uNL.value,
      particles: bits.length,
      decals: marks.length,
      triangles: ren.info.render.triangles,
      geometries: ren.info.memory.geometries,
      textures: ren.info.memory.textures,
      resolution: W + 'x' + H,
      qualityLevel: cost,
    }),
  });
  return Object.defineProperties(E, { time: { get: () => time }, paused: { get: () => paused } }); // Preserve live getters when exposing state.
}

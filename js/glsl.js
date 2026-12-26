// Shader pieces shared by every surface, so sky, fog and tone always agree.
export const COMMON = /* glsl */`
precision highp float; precision highp int; precision highp sampler2D; precision highp samplerCube; precision highp sampler2DShadow; precision mediump sampler2DArray;
uniform vec3 uSunDir, uSunCol, uCam, uWB; uniform float uEve, uExpo, uTime, uHdr, uCut, uVeil; uniform vec2 uCutC;
const vec3 CREAM=vec3(.9529,.9333,.8902), BRASS=vec3(.72,.55,.29);
float cutH(vec3 p){ return uCut-.08*length(p.xz-uCutC); }
float sat(float x){ return clamp(x,0.,1.); }
float sst(float a,float b,float x){ float t=sat((x-a)/(b-a)); return t*t*(3.-2.*t); }
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
vec3 skyAt(float z,float s){
  vec3 a=mix(vec3(1.,.82,.66),vec3(.52,.66,.84),sst(0.,.2,z)); a=mix(a,vec3(.17,.31,.62),sst(.1,.95,z)); a+=pow(s,7.)*vec3(.55,.36,.18)+pow(s,70.)*vec3(1.4,1.,.6);
  vec3 b=mix(vec3(.42,.22,.16)*.55,vec3(.10,.12,.24),sst(0.,.22,z)); b=mix(b,vec3(.018,.034,.10),sst(.1,.9,z)); b+=pow(s,5.)*vec3(.30,.12,.05);
  return mix(a,b,uEve);
}
vec3 skyBase(vec3 d){ return skyAt(max(d.y,0.),sat(dot(d,uSunDir))); }
vec3 sky(vec3 d){
  vec3 c=skyBase(d); float z=d.y;
  if(z>.01){ vec2 q=d.xz/(z+.16); float n=vn(q*1.6+vec2(uTime*.004,3.))*.6+vn(q*vec2(3.1,5.3)+7.)*.3+vn(q*vec2(9.,13.))*.12; float k=sst(.52,.86,n)*sst(.02,.25,z)*.34; c=mix(c,c*.7+mix(vec3(1.,.86,.74)*.5,vec3(.12,.09,.12),uEve),k); }
  float s=dot(d,uSunDir); c+=(1.-uEve)*sst(.99965,.99985,s)*vec3(14.,11.,7.);
  return c;
}
vec3 fogged(vec3 c,vec3 p){ vec3 v=p-uCam; float l=length(v); vec3 d=v/max(l,1e-3); return mix(c,skyAt(max(d.y,.015),sat(dot(d,uSunDir))),1.-exp(-max(l-22.,0.)*.0020*mix(1.,.45,sst(.25,.8,-d.y)))); }
vec3 tone(vec3 c){ if(uHdr>.5) return c; c*=uExpo*uWB; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); c=clamp(c,0.,1.); return mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); }
`;
export const DECODE = /* glsl */`
in vec4 aPos; in vec4 aNrm; in vec4 aDay; in vec4 aEve;
uniform mat4 modelMatrix, viewMatrix, projectionMatrix; uniform vec3 uMin, uSize; uniform vec2 uLight;
vec3 octN(vec2 e){ vec3 v=vec3(e,1.-abs(e.x)-abs(e.y)); if(v.z<0.) v.xy=(1.-abs(v.yx))*vec2(v.x>=0.?1.:-1.,v.y>=0.?1.:-1.); return normalize(v); }
`;
export const SWAY = /* glsl */`
uniform vec4 uBrush[4];
vec3 sway(vec3 p,float flex){ if(flex<.01) return p; float a=flex*flex; float t=uTime; vec3 q=p;
  q.x+=a*(sin(t*1.3+p.x*.7+p.z*.4)*.05+sin(t*2.9+p.x*2.1)*.018); q.z+=a*(cos(t*1.1+p.z*.8+p.x*.3)*.045+sin(t*3.3+p.z*2.3)*.015);
  for(int i=0;i<4;i++){ vec4 b=uBrush[i]; if(b.w>0.001){ vec2 d=p.xz-b.xy; float k=exp(-dot(d,d)*1.1)*b.w*a; q.x+=k*b.z*.9; q.z+=k*(d.y>0.?.25:-.25); q.y-=k*.22; } } return q; }
`;
export const solidVS = COMMON + DECODE + SWAY + /* glsl */`
out vec3 vP,vN,vO,vDay,vEve; out float vFn; out float vX; uniform int uGlowF;
#ifdef SLATS
uniform vec3 uSlat;
vec2 slat(vec2 q,float z,bool dir){ float i=floor((z-uSlat.x)/uSlat.y+.5), c=uSlat.x+i*uSlat.y, k=i/27.*.55, a=1.1*sst(k,k+.45,uSlat.z), s=sin(a), o=cos(a); if(!dir) q-=vec2(c,9.515); q=vec2(q.x*o+q.y*s,-q.x*s+q.y*o); return dir?q:q+vec2(c,9.515); }
#endif
void main(){ float w=floor(aPos.w*65535.+.5); float fx=floor(w/256.); int vF=int(w-fx*256.+.5); vFn=float(vF); vec3 p=aPos.xyz*uSize+uMin; vO=p; vec3 n=octN(aNrm.xy);
#ifdef SLATS
  float z0=p.z; p.zy=slat(p.zy,z0,false); n.zy=slat(n.zy,z0,true);
#endif
  vX=fx/255.; p=(modelMatrix*vec4(p,1.)).xyz; if(vF!=uGlowF) p=sway(p,vX);
  vP=p; vN=mat3(modelMatrix)*n; vDay=aDay.rgb*aDay.rgb*uLight.x; vEve=aEve.rgb*aEve.rgb*uLight.y; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }
`;
export const SHADE = /* glsl */`
uniform sampler2DShadow uShadow; uniform mat4 uShadowM; uniform float uShadowOn; uniform sampler2D uPal; uniform sampler2DArray uTex; uniform samplerCube uEnv; uniform vec3 uBoxMin,uBoxMax,uEnvPos; uniform float uEnvOn,uIn;
float shadow(vec3 p,vec3 n,float nl){ if(uShadowOn<.5) return 1.; vec3 q=(uShadowM*vec4(p+n*(.03+.05*(1.-nl)),1.)).xyz; if(any(lessThan(q,vec3(0.)))||any(greaterThan(q,vec3(1.)))) return 1.;
  float t=1./2048., s=0., a=h21(gl_FragCoord.xy)*6.283; mat2 r=mat2(cos(a),-sin(a),sin(a),cos(a));
  s+=texture(uShadow,vec3(q.xy+r*vec2(-.94,-.40)*t*1.5,q.z-.0004)); s+=texture(uShadow,vec3(q.xy+r*vec2(.95,-.77)*t*1.5,q.z-.0004)); s+=texture(uShadow,vec3(q.xy+r*vec2(-.09,.93)*t*1.5,q.z-.0004)); s+=texture(uShadow,vec3(q.xy+r*vec2(.34,.29)*t*1.5,q.z-.0004)); s+=texture(uShadow,vec3(q.xy,q.z-.0004));
  return s*.2; }
vec3 env(vec3 p,vec3 r,float lod){ vec3 s=skyBase(vec3(r.x,abs(r.y),r.z)); if(uEnvOn>.5 && uIn>.5 && (any(lessThan(p,uBoxMin-.3))||any(greaterThan(p,uBoxMax+.3)))) return textureLod(uEnv,r,max(lod,3.5)).rgb; if(uEnvOn>.5 && all(greaterThan(p,uBoxMin-.3)) && all(lessThan(p,uBoxMax+.3))){ vec3 a=(uBoxMax-p)/r,b=(uBoxMin-p)/r,m=max(a,b); float t=min(min(m.x,m.y),m.z); vec3 q=p+r*t-uEnvPos; return textureLod(uEnv,q,lod).rgb; } return s; }
`;
export const solidFS = COMMON + SHADE + /* glsl */`
in vec3 vP,vN,vO,vDay,vEve; in float vFn; out vec4 o;
#define vF int(vFn+.5)

uniform float uGlow,uStepH,uShK;
#ifdef GLOW
uniform vec4 uTouch;
#endif
#ifdef STEPS
uniform float uStep;
#endif
void main(){
#ifdef CUT
  float ce=cutH(vP)-vP.y, cw=fwidth(ce); if(ce<0.) discard;
#endif
  vec4 a=texelFetch(uPal,ivec2(vF,0),0), b=texelFetch(uPal,ivec2(vF,1),0); vec3 N=normalize(vN), V=normalize(uCam-vP); if(dot(N,V)<0.&&b.w>.5) N=-N;
  vec3 alb=a.rgb; float rough=a.a, metal=b.x; int layer=int(b.y*255.+.5)-1;
  vec3 an=abs(N); vec2 uv=an.y>.6?vO.xz:(an.x>an.z?vO.zy:vO.xy);
  if(layer>=0&&layer<20){ float sc=b.z*8.; vec3 tx=texture(uTex,vec3(uv*sc,float(layer))).rgb; float d=distance(uCam,vP); vec3 t2=texture(uTex,vec3(uv*sc*.23+.37,float(layer))).rgb; alb*=mix(tx,t2,.35)*2.; rough=clamp(rough+(tx.g-.5)*.35,.03,1.); }
  float nl=dot(N,uSunDir), sh=nl>0.?shadow(vP,N,nl):0.; if(b.w>.5) { nl=nl*.6+.4; sh=max(sh,shadow(vP,uSunDir,1.)); nl=max(nl,.25); }
#ifdef CUT
  sh=mix(1.,sh,uShK);
#endif
  vec3 base=mix(vDay,vEve,uEve); vec3 sun=uSunCol*(1.-uEve)*sh;
  vec3 dif=alb*(base+sun*max(nl,0.)); vec3 f0=mix(vec3(.04),alb,metal); float nv=max(dot(N,V),.001); vec3 F=f0+(max(vec3(1.-rough),f0)-f0)*pow(1.-nv,5.);
  vec3 R=reflect(-V,N); vec3 e=env(vP,R,rough*6.5); float occ=sat(dot(base,vec3(.6))*mix(3.,9.,uEve)+.12);
  vec3 H=normalize(V+uSunDir); float g=2./max(rough*rough*rough*rough,.0004)-2.; vec3 sp=sun*F*pow(max(dot(N,H),1e-3),g)*(g+2.)*.05*sat(nl*4.);
  vec3 c=dif*(1.-metal)*(1.-F)+e*F*occ*(1.-rough*.55)+min(sp,vec3(6.));
  if(b.y>.998){ float on=max(uEve,uGlow); c=alb*mix(1.1,5.5,on); }
  else if(b.y>.99){ float on=max(uEve,sst(-.1,.25,vP.y-uStepH)); c=alb*mix(.35,mix(5.5,3.4,uEve),on); }
#ifdef GLOW
  { float d=distance(vP,uTouch.xyz); c+=uTouch.w*vec3(1.,.70,.38)*(exp(-d*d*1.7)*1.5+exp(-d*.7)*.35)*(.22+alb*.9); }
#endif
#ifdef STEPS
  { float st=ceil(vP.y/.1765-.08), on=sst(st-1.,st-.2,uStep); float r=length(vP.xz-vec2(-22.15,-23.2)); c+=on*vec3(1.,.74,.46)*(an.y>.5?.40-.17*r:.07); }
#endif
  c=fogged(c,vP); o=vec4(tone(c),1.);
#ifdef CUT
  if(uHdr<.5) o.rgb=mix(mix(BRASS,o.rgb,smoothstep(cw*1.1,cw*2.1,ce)),CREAM,uVeil*sst(48.,150.,length(vP.xz-uCutC)));
#endif
}`;
export const depthVS = COMMON + DECODE + SWAY + /* glsl */`
#ifdef SLATS
uniform vec3 uSlat;
#endif
void main(){ float fx=floor(floor(aPos.w*65535.+.5)/256.); vec3 p=aPos.xyz*uSize+uMin;
#ifdef SLATS
  float i=floor((p.z-uSlat.x)/uSlat.y+.5), c=uSlat.x+i*uSlat.y, k=i/27.*.55, a=1.1*sst(k,k+.45,uSlat.z); vec2 q=p.zy-vec2(c,9.515); p.zy=vec2(q.x*cos(a)+q.y*sin(a),-q.x*sin(a)+q.y*cos(a))+vec2(c,9.515);
#endif
  p=(modelMatrix*vec4(p,1.)).xyz; p=sway(p,fx/255.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
export const depthFS = `precision mediump float; out vec4 o; void main(){ o=vec4(1.); }`;
export const glassFS = COMMON + SHADE + /* glsl */`
in vec3 vP,vN,vO,vDay,vEve; in float vFn; out vec4 o;
#define vF int(vFn+.5)
 uniform int uMeshF,uGlowF,uRailF,uRailC; uniform float uStepH;
#ifndef LEAF
in float vX;
#endif
void main(){
#ifdef CUT
  if(vP.y>cutH(vP)) discard;
#endif
#ifndef LEAF
  if(vF==uGlowF){ float on=max(uEve,sst(-.1,.3,vP.y+.17-uStepH)); float x=vX*.3; float g=(exp(-x*13.)*.85+exp(-x*4.)*.25)*on*mix(.55,.34,uEve)*sst(1.,.8,vX); vec3 c=vec3(1.,.70,.40)*g; o=vec4(tone(c),0.)*1.; o.a=0.; return; }
#endif
 vec3 N=normalize(vN),V=normalize(uCam-vP); if(dot(N,V)<0.) N=-N; float nv=dot(N,V);
  if(vF==uMeshF){ vec2 q=vO.xz*vec2(9.,20.), fw=fwidth(q); q.x+=mod(floor(q.y),2.)*.5; vec2 f=abs(fract(q)-.5); float d=abs(f.x+f.y-.5); float w=max(fw.x,fw.y)*.7+.02; float far=sst(.12,.42,w); float a=mix(1.-smoothstep(.11,.11+w,d),.42,far); vec3 c=vec3(.62)*(mix(vDay,vEve,uEve)*0.+mix(vec3(.24),vec3(.2,.17,.14),uEve)); o=vec4(tone(c)*a,a); return; }
  float F=.045+.62*pow(1.-nv,5.); vec3 r=env(vP,reflect(-V,N),0.); float nl=pow(max(dot(reflect(-V,N),uSunDir),1e-3),900.); vec3 c=r*F+(1.-uEve)*uSunCol*nl*3.*shadow(vP,N,1.); c=fogged(c,vP); float a=min(F+.045,1.); o=vec4(tone(c)*sat(F*1.6+.05)*1.,a*.96);
  if(vF==uRailF||vF==uRailC){ vec3 g=tone(mix(vec3(.60,.80,.80),vec3(.13,.17,.21),uEve)/max(uExpo,.8)); vec2 h=abs(N.xz); float s=h.x>h.y?vO.z:vO.x, w=fwidth(s), j=abs(fract(s/1.5)-.5)*1.5; float e=vF==uRailF&&max(h.x,h.y)>.985?(1.-smoothstep(.007+w*.5,.009+w*1.5,j))*min(1.,.016/max(w,.004)):0.; float k=max(.17+.22*pow(1.-nv,2.),e*.75); o.rgb=o.rgb*(1.-k)+g*k; o.a=o.a*(1.-k)+k; }   // guard rails keep a trace of blue-green, so the edge is seen
}`;
export const waterVS = COMMON + /* glsl */`in vec3 position; uniform mat4 viewMatrix,projectionMatrix; out vec3 vP; out vec4 vR; uniform mat4 uReflM; void main(){ vP=position; vR=uReflM*vec4(position,1.); gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`;
export const waterFS = COMMON + /* glsl */`
in vec3 vP; in vec4 vR; out vec4 o; uniform sampler2D uRefl; uniform float uReflOn; uniform vec4 uRip[8];
vec2 wave(vec2 p){ float t=uTime; vec2 g=vec2(0.); g+=vec2(cos(p.x*.9+p.y*.35+t*.9),.4*cos(p.x*.9+p.y*.35+t*.9))*.018; g+=vec2(.3*cos(p.y*1.7-p.x*.5+t*1.25),cos(p.y*1.7-p.x*.5+t*1.25))*.016;
  vec2 q=p*2.3+vec2(t*.32,-t*.21); float e=.12; g+=vec2(vn(q+vec2(e,0.))-vn(q-vec2(e,0.)),vn(q+vec2(0.,e))-vn(q-vec2(0.,e)))*.17; q=p*6.1-vec2(t*.5,t*.37); g+=vec2(vn(q+vec2(e,0.))-vn(q-vec2(e,0.)),vn(q+vec2(0.,e))-vn(q-vec2(0.,e)))*.09; return g; }
void main(){ vec3 V=uCam-vP; float l=length(V); V/=l; vec2 g=wave(vP.xz)*mix(1.,.35,sst(20.,160.,l));
  for(int i=0;i<8;i++){ vec4 r=uRip[i]; if(r.w>0.){ vec2 d=vP.xz-r.xy; float m=length(d)+1e-3, a=r.z; float k=(m-a*1.5); g+=d/m*sin(k*9.)*exp(-k*k*1.6)*exp(-a*.6)*r.w*.62; } }
  vec3 N=normalize(vec3(-g.x,1.,-g.y)); float nv=max(dot(N,V),.02), F=.03+.97*pow(1.-nv,5.); vec3 R=reflect(-V,N); R.y=abs(R.y); vec3 c=sky(R);
  if(uReflOn>.5){ vec2 q=vR.xy/vR.w*.5+.5+g*vec2(1.6,.9)*min(1.,14./l+.12); vec4 t=texture(uRefl,q); c=mix(c,t.rgb,t.a); }
  vec3 deep=mix(vec3(.075,.150,.145),vec3(.004,.010,.018),uEve); c=mix(deep,c,F); c+=(1.-uEve)*uSunCol*pow(sat(dot(R,uSunDir)),420.)*2.2; c=fogged(c,vP); o=vec4(tone(c),1.);
#ifdef CUT
 if(uHdr<.5) o.rgb=mix(CREAM,o.rgb,sst(0.,2.,cutH(vP)+1.)*(1.-uVeil*sst(48.,150.,length(vP.xz-uCutC))));
#endif
}`;
export const skyVS = COMMON + /* glsl */`in vec3 position; uniform mat4 uInv; out vec3 vD; void main(){ vec4 p=uInv*vec4(position.xy,1.,1.); vD=p.xyz/p.w-uCam; gl_Position=vec4(position.xy,1.,1.); }`;
export const skyFS = COMMON + /* glsl */`in vec3 vD; out vec4 o; void main(){ vec3 d=normalize(vD); vec3 c=sky(d); if(d.y<0.) c=mix(c,skyBase(vec3(d.x,.0,d.z)),1.); o=vec4(tone(c),1.);
#ifdef CUT
 if(uHdr<.5) o.rgb=mix(o.rgb,CREAM,uVeil);
#endif
}`;
export const farVS = COMMON + /* glsl */`in vec3 position; in vec3 color; uniform mat4 viewMatrix,projectionMatrix; out vec3 vP,vC; void main(){ vP=position; vC=color; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`;
export const farFS = COMMON + /* glsl */`in vec3 vP,vC; out vec4 o; void main(){ vec3 n=normalize(cross(dFdx(vP),dFdy(vP))); float l=.45+.55*max(dot(n,uSunDir),0.); vec3 c=vC*mix(l*1.4,.05,uEve); if(vC.b>.9){ c=mix(vec3(.45,.5,.55),vec3(1.6,1.05,.5),uEve);} o=vec4(tone(fogged(c,vP)),1.);
#ifdef CUT
 if(uHdr<.5) o.rgb=mix(CREAM,o.rgb,(1.-uVeil)*sst(0.,3.,cutH(vP)));
#endif
}`;

// shadow of the hanging pieces: the same geometry, projected on the floor from a lamp in the roof
export const castVS = COMMON + DECODE + /* glsl */`uniform vec3 uLamp; out float vK; void main(){ vec3 p=(modelMatrix*vec4(aPos.xyz*uSize+uMin,1.)).xyz; float h=.016, t=(uLamp.y-h)/(uLamp.y-p.y); vec3 q=uLamp+(p-uLamp)*t; vK=sst(6.5,1.5,length(q.xz-vec2(-13.8,-12.4)))*sst(6.2,.5,p.y); gl_Position=projectionMatrix*viewMatrix*vec4(q.x,h,q.z,1.); }`;
export const castFS = /* glsl */`precision highp float; in float vK; out vec4 o; uniform float uCast; void main(){ o=vec4(.02,.03,.08,vK*uCast); }`;
// the sheet on the drawing table
export const paperVS = COMMON + /* glsl */`in vec3 position; in vec2 uv; uniform mat4 viewMatrix,projectionMatrix; out vec2 vU; out vec3 vP; void main(){ vU=uv; vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`;
export const paperFS = COMMON + /* glsl */`in vec2 vU; in vec3 vP; out vec4 o; uniform sampler2D uMap; uniform vec3 uLitD,uLitE; void main(){ vec3 a=pow(texture(uMap,vU).rgb,vec3(2.2)); o=vec4(tone(fogged(a*mix(uLitD,uLitE,uEve),vP)),1.); }`;
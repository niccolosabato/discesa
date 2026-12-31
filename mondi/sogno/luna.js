/* La luna che dorme: un volto scolpito, cotto una volta sola in una texture
   (luce, tinta, ombra ambiente, rilievo) e poi letto a costo quasi nullo. */
import { VERT, BASE } from './comune.js';

const SCULTURA = `
float crateri(vec2 p,float s,float soglia){
  vec2 q=p*s,i=floor(q); float h=0.;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 c=i+vec2(x,y); vec2 o=h22(c+s*3.1); float a=h2(c+s*7.7);
    if(a<soglia) continue; float rr=.12+.34*fract(a*13.7); float d=length(q-c-.2-.6*o)/rr;
    h+=rr*((d<1.?(d*d-1.)*.42:0.)+.24*exp(-sq((d-1.)/.17))+.05*exp(-max(d-1.,0.)*2.5)); }
  return h/s; }
/* rumore a tratti lisci: quello in volume, a otto bit, lascerebbe una trama a griglia nel rilievo */
float vn(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float ottave(vec2 p){ float s=0.,a=.5; p*=5.; for(int i=0;i<8;i++){ s+=a*vn(p+17.); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; a*=.5; } return s; }
float faccia(vec2 p){
  float x=abs(p.x),y=p.y,f=0.;
  f+=.06*exp(-sq((y-.56)/.22)-sq(p.x/.5));
  f-=.15*exp(-sq((x-.32)/.2)-sq((y-.15)/.12));
  f-=.07*exp(-sq((x-.125)/.055)-sq((y-.18)/.09));
  float yb=.345-.85*sq(x-.31); f+=.07*exp(-sq((y-yb)/.05))*smoothstep(.07,.17,x)*smoothstep(.64,.44,x);
  float ex=x-.335, d2=sq(ex/.185)+sq((y-.125)/.125); f+=.125*sq(max(0.,1.-d2*.72))*1.05;
  float yl=.085+.55*ex*ex, dy=y-yl, dentro=smoothstep(.19,.15,abs(ex));
  f+=dentro*(.02*smoothstep(-.003,.004,dy)*exp(-max(dy,0.)/.05)-.03*exp(-sq((dy+.004)/.006)));
  f-=.020*smoothstep(.2,.1,abs(ex))*exp(-sq((y-(.235-1.5*ex*ex))/.013));
  f-=.014*exp(-sq((y-(-.005+.8*ex*ex))/.02))*smoothstep(.17,.05,abs(ex));
  float t=clamp((.28-y)/.44,0.,1.), w=mix(.05,.082,t*t);
  f+=mix(.06,.25,t)*exp(-pow(x/w,2.4))*smoothstep(-.225,-.165,y)*smoothstep(.46,.2,y);
  f+=.05*exp(-dot(vec2(x,y+.155),vec2(x,y+.155))/.0042);
  f+=.085*exp(-sq((x-.088)/.036)-sq((y+.168)/.04));
  f-=.09*exp(-sq((x-.045)/.024)-sq((y+.213)/.014));
  f+=.10*exp(-sq((x-.47)/.2)-sq((y+.13)/.19));
  f+=.07*exp(-sq(x/.27)-sq((y+.40)/.16));
  f-=.03*exp(-sq(x/.022)-sq((y+.285)/.045));
  float ym=-.41+.9*x*x, m=y-ym, ta=max(0.,1.-sq(x/.225));
  f+=.062*sqrt(ta)*exp(-sq((m-.036+.012*exp(-sq(x/.03)))/.027));
  f+=.082*sqrt(ta)*exp(-sq((m+.045)/.036));
  f-=.055*exp(-sq(m/.009))*smoothstep(.25,.2,x);
  f-=.045*exp(-sq((x-.252)/.03)-sq((m)/.035));
  f-=.05*exp(-sq(x/.13)-sq((y+.545)/.035));
  f+=.10*exp(-sq(x/.15)-sq((y+.69)/.10));
  vec2 a=vec2(x,y)-vec2(.115,-.17),b=vec2(.18,-.24); float g=length(a-b*clamp(dot(a,b)/dot(b,b),0.,1.)); f-=.028*exp(-sq(g/.026));
  return f; }
float liscio(vec2 p){ float x=abs(p.x);
  float a=exp(-sq((x-.335)/.17)-sq((p.y-.12)/.10)), b=exp(-sq(x/.22)-sq((p.y+.41)/.09)), c=exp(-sq(x/.1)-sq((p.y+.03)/.2));
  return 1.-.92*clamp(a+b+c*.8,0.,1.); }
float alt(vec2 p){ float r2=dot(p,p); float h=.72*sqrt(max(0.,1.-r2));
  h+=faccia(p)*smoothstep(1.02,.8,r2);
  float l=liscio(p);
  h+=l*(crateri(p+9.4,2.9,.80)*.22+crateri(p+3.,6.,.74)*.42+crateri(p+7.,14.,.66)*.55+crateri(p+1.,34.,.60)*.6+crateri(p+5.,75.,.5)*.5);
  h+=(.25+.75*l)*(.018*ottave(p*1.1)+.0012*vn(p*190.)); return h; }
`;

export async function cuoci({ THREE, renderer, tR, telefono }) {
  const N = telefono ? 1024 : 1792;
  const bers = (o) => { const b = new THREE.WebGLRenderTarget(N, N, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o }); b.scissorTest = true; return b; };
  const fine = renderer.extensions.has('EXT_color_buffer_float') && renderer.extensions.has('OES_texture_float_linear');
  const A = bers(fine ? { type: THREE.FloatType } : {}), B = bers({ generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 });
  const u = { tR: { value: tR }, tA: { value: A.texture }, uT: { value: 0 }, uAsp: { value: 1 }, uKi: { value: 0 }, uKo: { value: 0 } };
  const mat = (f) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: BASE + SCULTURA + f, uniforms: u, depthTest: false, depthWrite: false });
  const mA = mat('void main(){ gl_FragColor=vec4(alt((vUv*2.-1.)*1.02)); }');
  const mB = mat(`uniform sampler2D tA;
    float leggi(vec2 p){ return texture2D(tA,p/2.04+.5).r; }
    void main(){ vec2 p=(vUv*2.-1.)*1.02; float e=${(2.04 / N).toFixed(6)}*.9;
      float h=alt(p); vec3 n=normalize(vec3(h-alt(p+vec2(e,0.)),h-alt(p+vec2(0.,e)),e));
      vec3 L=normalize(vec3(-.62,.5,.50)); float dif=max(0.,dot(n,L));
      float om=1.; float hh=leggi(p)+.004; for(int i=1;i<34;i++){ float t=.0045*float(i)*(1.+float(i)*.055); om=min(om,.5+22.*(hh+L.z*t-leggi(p+L.xy*t))/(1.+t*30.)); }
      float ao=0.; for(int i=0;i<24;i++){ float a=float(i)*2.4,r=.007*pow(1.17,float(i)); ao+=clamp((leggi(p+r*vec2(cos(a),sin(a)))-h)/r-.1,0.,1.); }
      ao=exp(-ao/24.*2.6);
      float mari=smoothstep(.42,.62,rum(vec3(p*.33+.2,.7))*.7+ottave(p*.8+2.)*.35);
      float tin=mix(1.,.56,mari*(.35+.65*liscio(p)))*(.80+.4*ottave(p*2.+1.));
      float cr=0.; vec2 q=p-vec2(.52,.55); cr+=exp(-length(q)*3.5)*smoothstep(.45,.75,rum(vec3(cos(atan(q.y,q.x))*.7,sin(atan(q.y,q.x))*.7,.2)));
      q=p-vec2(-.5,-.55); cr+=exp(-length(q)*5.)*smoothstep(.45,.75,rum(vec3(cos(atan(q.y,q.x))*.8,sin(atan(q.y,q.x))*.8,.6)));
      gl_FragColor=vec4(dif*clamp(om,0.,1.),tin+cr*.5,ao,h); }`);
  const scena = new THREE.Scene(), cam = new THREE.Camera(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scena.add(quad);
  /* a piastrelle, per non far inciampare il mondo che si sta ancora attraversando */
  const P = 4, l = N / P;
  for (const [m, b] of [[mA, A], [mB, B]]) for (let i = 0; i < P * P; i++) {
    quad.material = m; b.scissor.set((i % P) * l, Math.floor(i / P) * l, l, l);
    b.texture.generateMipmaps = b === B && i === P * P - 1;
    const prima = renderer.getRenderTarget(); renderer.setRenderTarget(b); renderer.render(scena, cam); renderer.setRenderTarget(prima);
    await new Promise((r) => setTimeout(r, 12));
  }
  A.dispose(); mA.dispose(); mB.dispose(); quad.geometry.dispose();
  return B;
}

/* lettura della luna: m in raggi lunari. Bocca e palpebre si aprono spostando la pelle attorno. */
export const LUNA = `
uniform sampler2D tL; uniform float uApri,uBocca,uFiato,uPup,uLod; uniform vec3 uLuna; uniform vec2 uOcchio;
float boccaD(vec2 m,float o){ float yl=-.41+.9*m.x*m.x, env=max(0.,1.-sq(m.x/.21)), d=m.y-yl;
  float bu=o*.085*env*env, bl=o*.24*env; return max(d-bu,-d-bl)+max(abs(m.x)-.209,0.)*2.; }
vec3 pozzo(vec2 e,float R){ /* dentro la pupilla: un altro cielo che precipita */
  vec3 c=vec3(0.); float r=length(e)/R, a=atan(e.y,e.x);
  for(int i=0;i<4;i++){ float z=fract(float(i)*.25+uT*.09), s=mix(9.,.6,z); vec2 q=e/R*s+float(i)*5.3; vec2 id=floor(q*2.),f=fract(q*2.)-.5; vec2 o=h22(id+float(i)*17.)-.5;
    float st=h2(id+3.+float(i)*9.); c+=step(.55,st)*exp(-length(f-o*.6)*mix(26.,13.,z))*z*(1.-z)*4.*mix(vec3(.6,.7,1.5),vec3(1.6,.9,.6),fract(st*7.)); }
  float br=rum(vec3(vec2(cos(a+log(r+.02)*1.4),sin(a+log(r+.02)*1.4))*.35,log(r+.02)*.35+uT*.05));
  c+=vec3(.16,.05,.42)*smoothstep(.45,.85,br)*smoothstep(0.,.5,r)*1.3;
  return c*smoothstep(1.,.8,r)*1.2; }
vec3 occhio(vec2 e,float su){ /* e: dal centro dell'iride */
  float r=length(e),a=atan(e.y,e.x),RI=.072,rp=uPup;
  vec3 c=vec3(.62,.58,.80)*(.35+.65*smoothstep(.16,.04,r));
  float vene=smoothstep(.60,.72,rum(vec3(e*7.,.3))); c*=1.-vec3(.05,.3,.25)*vene*smoothstep(.075,.13,r);
  float k=clamp((r-rp)/(RI-rp),0.,1.);
  float f1=rum(vec3(cos(a)*1.7,sin(a)*1.7,r*2.2)),f2=rum(vec3(cos(a)*5.,sin(a)*5.,r*5.+.3)),f3=rum(vec3(e*42.,.6));
  float fib=pow(f1*.55+f2*.6,2.4)*2.1;
  vec3 ir=mix(vec3(2.1,.95,.25),vec3(.10,.75,.95),smoothstep(.12,.5,k+f1*.3-.15)); ir=mix(ir,vec3(.35,.12,1.1),smoothstep(.62,1.,k));
  ir*=(fib*(.7+.6*f3)+.10)*.62; ir+=vec3(2.6,1.3,.4)*exp(-k*9.)*(.25+f2); ir*=1.-.85*smoothstep(.86,1.,k);
  c=mix(c,ir,smoothstep(RI,RI-.004,r));
  vec3 pz=r<rp?pozzo(e,rp):vec3(0.); c=mix(c,pz,smoothstep(rp,rp*.955,r));
  c*=.25+.75*smoothstep(0.,.045,su);
  c+=smoothstep(9.,3.,uLuna.z)*vec3(1.6,1.5,1.9)*(smoothstep(.014,.009,length((e-vec2(-.027,.030))*vec2(1.,1.15)))+.5*smoothstep(.006,.003,length(e-vec2(.026,-.030))));
  return c; }
/* a = copertura del disco */
vec3 luna(vec2 m,out float a){
  float r=length(m); a=smoothstep(1.,1.-max(.0025,.004/uLuna.z),r); if(a<=0.) return vec3(0.);
  vec2 q=m;
  q-=uFiato*.016*vec2(m.x*exp(-sq((abs(m.x)-.45)/.3)-sq((m.y+.15)/.3)), .7*exp(-sq(m.x/.25)-sq((m.y+.42)/.2)));
  float ciglia=0.,ombraB=0.;
  if(uBocca>0.){ float yl=-.41+.9*q.x*q.x,env=max(0.,1.-sq(q.x/.21)),d=q.y-yl,bu=uBocca*.085*env*env,bl=uBocca*.24*env;
    if(d>0.){ d-=bu*exp(-max(d-bu,0.)/.09); } else { d+=bl*exp(-max(-d-bl,0.)/.12); } q.y=yl+d; }
  if(uApri>0.){ vec2 e=vec2(abs(q.x)-.335,q.y-.135); float yl=-.05+.55*e.x*e.x,env=max(0.,1.-sq(e.x/.168)),d=e.y-yl,bu=uApri*.098*env,bl=uApri*.034*env;
    if(d<bu&&d>-bl&&env>0.) return occhio(vec2(m.x-sign(m.x)*.335,m.y-.125)-uOcchio,min(bu-d,(d+bl)*2.5+.01));
    float fr=rum(vec3(e.x*9.,.2,e.y*.6)); ciglia=smoothstep(.006+.024*fr*fr,.0,d-bu)*step(bu,d)*smoothstep(0.,.25,env)*uApri;
    if(d>0.) d-=bu*exp(-(d-bu)/.05); else d+=bl*exp(-(-d-bl)/.05); q.y=.135+yl+d; }
  vec4 s=textureLod(tL,q/2.04+.5,uLod);
  float grn=rum(vec3(mat2(.8,.6,-.6,.8)*m*2.7,.5))*.5+rum(vec3(mat2(.39,.92,-.92,.39)*m*6.1+.3,.2+m.x*.7))*.5;
  float tin=s.g*(.82+.36*grn);
  vec3 lu=mix(vec3(1.35,.70,.80),vec3(1.75,1.36,.92),smoothstep(.1,.8,s.r));
  vec3 c=tin*tin*(pow(s.r,1.25)*lu*.86+s.b*mix(vec3(.07,.022,.19),vec3(.035,.06,.20),.5+.5*m.y));
  /* luce di rimbalzo dalle nuvole, da sotto a destra */
  c+=tin*s.b*vec3(.26,.04,.26)*smoothstep(.2,1.,dot(m,normalize(vec2(.8,-.6))))*1.2;
  c+=vec3(.55,.45,1.1)*pow(r,9.)*.35;
  c=mix(c,vec3(.012,.006,.03),clamp(ciglia,0.,1.)*.95);
  return c; }
vec3 stelle(vec2 q,float s,float v){ vec3 c=vec3(0.); for(int i=0;i<3;i++){ vec2 u=q*s*(1.+float(i)*.9)+float(i)*11.3,id=floor(u),f=fract(u)-.5; float a=h2(id+float(i)*31.); vec2 o=(h22(id+5.)-.5)*.7;
  float d=length(f-o),l=smoothstep(.55,1.,a); c+=l*l*(exp(-d*d*900.)*3.+exp(-d*16.)*.12)*mix(vec3(.7,.8,1.6),vec3(1.6,1.,.9),fract(a*17.))*(1.-v+v*(.6+.4*sin(uT*1.3+a*60.))); } return c; }
`;

/* La luna sola: ferma dopo l'illusione, poi si sveglia e ci si cade nella pupilla. */
export const VEGLIA = BASE + LUNA + `
uniform float uSciogli,uPunto;
void main(){ vec2 q=(vUv-.5)*vec2(uAsp,1.);
  if(uKi<1.&&mSpira(q,uKi)>0.) discard;
  if(uSciogli<1.){ float n=rum(vec3(q*1.3,.3))*.75+.25*rum(vec3(q*6.,.8)); if(n>uSciogli*1.12-.06) discard; }
  vec2 m=(q-uLuna.xy)/uLuna.z; float a; vec3 L=luna(m,a);
  float r=length(m); vec3 c=vec3(0.);
  if(a<1.){ vec2 w=m*.42; float n=rum(vec3(w,.2)),n2=rum(vec3(w*2.3+n*.4,.6)),n3=rum(vec3(w*7.+n2*.3,.4));
    float nub=smoothstep(.35,.85,n*.6+n2*.4+n3*.16-.08);
    c=mix(vec3(.004,.003,.022),vec3(.035,.008,.08),n)+stelle(m,7.,0.)*(1.-nub);
    c+=nub*mix(vec3(.05,.012,.13),vec3(.62,.24,.38),n2*n3*1.5)*(.35+.9*exp(-(r-1.)*2.));
    c+=vec3(.9,.55,.75)*exp(-max(r-1.,0.)*7.)*.35; }
  c=mix(c,L,a);
  /* lo stesso punto della spirale, perché lo sguardo non si sposti */
  c=mix(c,vec3(.05,.03,.07),uPunto*smoothstep(.024,.013,length(q)));
  c=mix(c,vec3(1.5,.75,.25),uPunto*smoothstep(.0095,.0075,length(q))); gl_FragColor=vec4(c,1.); }`;

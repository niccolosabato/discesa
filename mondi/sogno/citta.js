/* Seconda visione: una città che si arrotola su se stessa, scale capovolte, porte dopo porte. */
import { BASE } from './comune.js';
import { LUNA } from './luna.js';
import { SGROSSATO } from '../../sgrossa.js';
export const CITTA = BASE + LUNA + SGROSSATO + `
uniform float uFov,uDist,uCurl,uTorci,uPorte,uSim,uPorta,uNotte; uniform mat3 uCam;
const float RT=6.,CE=2.35619; /* sedici isolati chiudono il cerchio */
float gM; vec3 gL; vec3 gI;
float box(vec3 p,vec3 b){ vec3 d=abs(p)-b; return min(max(d.x,max(d.y,d.z)),0.)+length(max(d,0.)); }
float arco(vec2 p){ return p.y>.6?length(p-vec2(0.,.6))-.9:max(abs(p.x)-.9,-1.45-p.y); }
float porta(vec3 p,float id,float sc){ if(sc<.03) return 9.; float az=abs(p.z)-1.05*sc; if(az>.5) return az; float app=smoothstep(11.,3.2,-(id-(-uDist))); /* si apre quando si arriva */
  p.xy=gira(floor(h1(id*.37+4.)*8.)*PI/4.)*p.xy; p/=sc; 
  float a=arco(p.xy); float d=max(abs(a-.13)-.13,abs(p.z)-.2); d=min(d,max(abs(a-.30)-.07,abs(p.z)-.30));
  d=min(d,box(p-vec3(0.,-1.72,0.),vec3(1.5,.16,.5))); gM=2.;
  float th=app*1.9; vec2 w=vec2(.9-abs(p.x),-p.z); w=gira(-th)*w; float f=max(max(abs(w.y)-.045,max(-w.x,w.x-.885)),arco(vec2(.9-w.x,p.y)));
  if(f<d){ d=f; gM=3.; gL=vec3(w.x,p.y,w.y); } else gL=p; return d*sc*.85; }
float map(vec3 p){
  /* nel pozzo centrale città e scale sono lontane di sicuro: bastano due sottrazioni */
  float rr=length(p.xy),d=9.,M=0.; vec3 Lo=p,I=vec3(0.); float S=CE*4.; float iz=floor(p.z/S);
  if(rr<1.15) d=1.40-rr; else {
  float dz=p.z+uDist; vec3 g=p; g.xy=gira(uTorci*dz)*g.xy;
  float Rb=RT/uCurl; vec2 v=vec2(g.x,g.y+RT-Rb); float an=atan(v.x,-v.y),h=Rb-length(v); float x=an*Rb;
  d=max(h,0.); Lo=vec3(x,h,g.z);
  if(h<4.){ vec2 c=vec2(x,g.z)/CE,id=floor(c); float nx=floor(16./1.+.5); vec2 f=(c-id-.5)*CE; float idx=mod(id.x,nx); float H=h2(vec2(idx,mod(id.y,512.))+.5),H2=h1(H*91.7);
    float al=.55+3.0*H*H, w=.80+.16*H2; float b=box(vec3(f.x,h-al*.5,f.y),vec3(w,al*.5,w)); float al2=al+.35+.5*H2; float b2=box(vec3(f.x,h-al2*.5,f.y),vec3(w*.62,al2*.5,w*.62));
    float bb=min(b,b2); float e=CE*.5-max(abs(f.x),abs(f.y)); if(bb<d){ M=1.; Lo=vec3(f.x,h,f.y); I=vec3(H,b<b2?al:al2,b<b2?w:w*.62); } d=min(d,min(bb,e+.20)); }
  else d=min(d,h-3.75);
  /* ponti di scale: gradini sopra e gradini sotto */
  vec3 b=p; b.z-=(iz+.5)*S; float hb=h1(iz*.71+9.); b.xy=gira(floor(hb*8.)*PI/8.+.2)*b.xy; float lato=sign(b.x); b.x=abs(b.x)-1.95; float pas=.24; float ve=b.y*lato;
  float gr=(floor(ve/pas)+.5)*pas*.62; float s=max(abs(b.z-gr)-.2,abs(b.x)-.42)*.62; s=min(s,max(abs(abs(b.x)-.44)-.045,abs(b.z-ve*.62)-.42)*.7); if(s<d){ d=s; M=4.; Lo=vec3(b.x,ve,b.z-gr); I=vec3(hb); } }
  float zg=iz*S; if(p.z-zg>S*.5) zg+=S; if(rr>2.9) d=min(d,rr-2.35); else { float pd=porta(vec3(p.xy,p.z-zg),zg,uPorta); if(pd<d){ d=pd; M=gM; Lo=gL; I=vec3(h1(zg*.13)); }
  pd=porta(vec3(p.xy,p.z-(iz+.5)*S),(iz+.5)*S,uPorte*.9); if(pd<d){ d=pd; M=gM; Lo=gL; I=vec3(h1(iz*.77)); } }
  gM=M; gL=Lo; gI=I; return d; }
void main(){ vec2 q=(vUv-.5)*vec2(uAsp,1.); float bd=1.;
#ifndef SGROSSA
  if(uKo>0.&&mFiore(q,uKo)<0.) discard; if(uKi<1.&&mSpira(q,uKi)>0.) discard;
  if(uBocca>.01){ bd=boccaD((q-uLuna.xy)/uLuna.z,uBocca); if(bd>=0.) discard; }
#endif
  /* specchi che entrano dai bordi: la città si piega come carta */
  float pg=0.; if(uSim<1.){ for(int i=0;i<6;i++){ float a=float(i)*2.0944+.52+uT*.03; vec2 n=vec2(cos(a),sin(a)); float o=uSim*1.05+.045; float d=dot(q,n)-o; if(d>0.){ q-=2.*d*n; pg+=1.; } } }
  vec3 rd=normalize(uCam*vec3(q*2.*uFov,-1.)); vec3 ro=vec3(0.,0.,-uDist);
  float t=.05,d=0.; float n=0.;
#ifdef SGROSSA
  for(int i=0;i<48;i++){ float l=uRag*t; d=map(ro+rd*t)-l; if(d<l||t>34.) break; t+=d*.97; n+=1.; }
  gl_FragColor=vec4(t,n,0.,1.); return;
#else
  vec4 gia=sgrossato(vUv); if(gia.x>t){ t=gia.x; n=gia.y; }
  if(t<=34.) for(int i=0;i<48;i++){ d=map(ro+rd*t); if(d<.0032*t+.0008||t>34.) break; t+=d*.97; n+=1.; }
  float asse=max(0.,-rd.z); vec3 fuoco=vec3(1.7,.50,.50)*pow(asse,60.)+vec3(.62,.10,.22)*pow(asse,9.)*.6+vec3(.006,.045,.07);
  vec3 c=fuoco;
  if(t<34.){ vec3 p=ro+rd*t; float e=.003+.0012*t; float d0=map(p); float M=gM; vec3 L=gL,I=gI; vec3 N=normalize(vec3(map(p+vec3(e,0,0))-d0,map(p+vec3(0,e,0))-d0,map(p+vec3(0,0,e))-d0)+1e-6);
    vec3 dir=normalize(vec3(-p.xy*.5,-3.)); float dif=max(0.,dot(N,dir)),su=.5+.5*dot(N,normalize(vec3(-p.xy,.4)));
    vec3 al=vec3(.10,.30,.36); vec3 em=vec3(0.);
    if(M<.5){ al=vec3(.05,.15,.20); vec2 s=abs(fract(vec2(L.x,L.z)/CE)-.5); em+=vec3(2.2,.9,.45)*smoothstep(.06,.0,min(abs(s.x-.485),abs(s.y-.485)))*.25; }
    else if(M<1.5){ bool tetto=L.y>I.y-.03; al=mix(vec3(.09,.30,.36),vec3(.50,.17,.27),step(.55,h1(I.x*37.))); al=mix(al,vec3(.42,.36,.40),step(.86,h1(I.x*53.)));
      if(!tetto){ float u=abs(L.x)>abs(L.z)?L.z+7.:L.x; vec2 g=vec2(u/.27,L.y/.40),id=floor(g),f=fract(g)-.5; f.x*=.27/.40; float fin=f.y>.08?length(f-vec2(0.,.08))-.19:max(abs(f.x)-.19,-.34-f.y);
        float px=.004*t/.4; float dw=smoothstep(px,-px,fin); float ac=h2(id+I.x*191.); float fr=smoothstep(.07+px,.05,abs(fin-.05));
        vec3 lu=mix(vec3(2.6,1.15,.40),vec3(2.3,.42,.75),step(.55,fract(ac*9.)));lu=mix(lu,vec3(.25,1.7,1.7),step(.88,fract(ac*23.)));
        float vivo=.75+.25*sin(uT*.6+ac*50.); float dentro=.45+.75*smoothstep(.2,-.35,f.y); float croce=smoothstep(.0,.03+px,min(abs(f.x),abs(f.y+.02)));
        al*=mix(1.,1.5,fr*(1.-dw)); al*=1.-.75*dw; em+=lu*dw*step(.50+.40*uNotte,ac)*dentro*(.35+.65*croce)*vivo;
        al*=.85+.3*smoothstep(.46,.5,abs(fract(L.y/.40)-.5)); }
      else { vec2 g=abs(fract(L.xz*2.6)-.5); al*=.45+.7*rum(vec3(L.xz*.5,I.x))+.25*smoothstep(.46,.49,max(g.x,g.y)); float lu=length(fract(L.xz*1.3+I.x)-.5); em+=vec3(2.,.8,.3)*smoothstep(.10,.07,lu)*step(.5,fract(I.x*71.))*.8; } }
    else if(M<2.5){ al=vec3(.85,.62,.56)*(.7+.5*rum(L*.6)); em+=vec3(1.7,.62,.25)*.55*smoothstep(.05,.0,abs(arco(L.xy)-.27)-.012); }
    else if(M<3.5){ vec2 k=vec2(L.x-.44,mod(L.y+1.45,.68)-.34); float pan=max(abs(k.x)-.30,abs(k.y)-.24); al=mix(vec3(.62,.06,.13),vec3(.05,.42,.45),step(.5,I.x)); al*=1.-.55*smoothstep(.035,.0,abs(pan)); em+=vec3(2.6,1.6,.5)*smoothstep(.05,.03,length(vec2(L.x-.80,L.y+.35))); }
    else { al=vec3(.72,.50,.52)*(.75+.4*rum(L*.5)); al*=.55+.45*smoothstep(.0,.05,abs(fract(L.y/.24)-.5)); }
    float ao=clamp(1.15-n/56.,.25,1.); float cav=.5+.5*smoothstep(0.,1.2,L.y+(M>1.5?2.:0.));
    vec3 lu=vec3(1.75,.55,.52)*dif*.75+vec3(.03,.20,.27)*su*su*.75+vec3(1.2,.5,.3)*exp(-t*.55)*.35;
    c=al*lu*ao*cav+em; c+=vec3(1.5,.45,.5)*pow(1.-max(0.,dot(N,-rd)),4.)*.18;
    float neb=1.-exp(-t*t*.0028); c=mix(c,fuoco,neb); }
  c*=pow(.93,pg); c*=mix(vec3(1.),vec3(.26,.34,.80),uNotte);
  if(bd<1.) c*=smoothstep(0.,.05,-bd);
  if(uKo>0.) c+=vec3(1.8,.8,1.6)*exp(-abs(mFiore((vUv-.5)*vec2(uAsp,1.),uKo))*26.)*smoothstep(0.,.1,uKo);
  gl_FragColor=vec4(c,1.);
#endif
}`;

/* Terza visione: si cade dentro un fiore infinito. Petali d'ala, vetrate frattali, occhi che sbocciano. */
import { BASE } from './comune.js';
import { SGROSSATO } from '../../sgrossa.js';
export const FIORE = BASE + SGROSSATO + `
uniform float uFov,uDist,uRot,uFebbre; uniform mat3 uCam; uniform vec2 uSguardo;
const float P=1.7,NP=8.; vec4 gP; float gW;
float map(vec3 p){ float r=length(p.xy),a=atan(p.y,p.x)+uRot; float i0=floor(p.z/P); float d=9.; gW=0.; float s=2.*PI/NP;
  for(int j=0;j<2;j++){ float id=i0-float(j); float z=p.z-id*P; float an=mod(a+mod(id,2.)*s*.5+uT*.05*(mod(id,2.)*2.-1.)+s*.5,s)-s*.5; float x=sin(an)*r,y=cos(an)*r; float t=(y-.30)/1.75; float tc=clamp(t,0.,1.);
    float lon=-(id*P+uDist); float ap=mix(.28,1.25,smoothstep(1.,11.,lon))+.10*sin(uT*.8+id*1.7);
    float zc=ap*tc*tc*1.30+.13*cos(x*5.)*tc-.05*abs(x), sl=ap*tc*1.48; float w=.50*pow(max(sin(PI*pow(tc,.78)),0.),.75)+.012;
    w*=1.+.05*sin(t*34.+id); float e=max(abs(z-zc)/sqrt(1.+sl*sl)-.018,(abs(x)-w)*.72); e=max(e,max(-t,t-1.)*1.8); if(e<d){ d=e; gP=vec4(x,t,id,w); } }
  float k=cos(mod(a+s*.25,s*.5)-s*.25)*r; float m=3.35-k; m-=.10*smoothstep(.18,.0,abs(mod(p.z,P*.5)-P*.25)-.05); if(m<d){ d=m; gW=1.; gP=vec4(a,p.z,0.,0.); }
  return d*.80; }
vec3 occhioF(vec2 e,float R,float id,out float cop){ /* occhio con palpebre */
  float bl=smoothstep(-.99,-.90,sin(uT*.55+id*2.4)); float ap=bl; e/=R; float env=1.-sq(e.x/1.45); float bordo=.90*pow(max(env,0.),.62)*ap; float dv=bordo-abs(e.y); cop=smoothstep(-.02,.05,dv)*step(0.,env);
  vec2 g=e-uSguardo*.28; float r=length(g),a=atan(g.y,g.x); vec3 c=vec3(1.05,.95,1.0)*(.55+.45*smoothstep(0.,.5,dv));
  float f=rum(vec3(cos(a)*1.6,sin(a)*1.6,r*.5+id*.3)); vec3 ir=pal(id*.21+r*.6+.15)*(.35+1.9*f*f)*1.9; ir*=1.-.8*smoothstep(.52,.64,r); c=mix(c,ir,smoothstep(.65,.61,r)); c=mix(c,vec3(.005),smoothstep(.27+.03*sin(uT*1.1+id),.24,r));
  c*=smoothstep(.0,.10,dv); c+=vec3(2.)*smoothstep(.12,.08,length(g-vec2(-.18,.22)))*smoothstep(0.,.1,dv); return c; }
vec3 vetrata(float a,float z){ vec2 u=vec2(abs(fract(a*NP/PI)-.5)*1.4,(fract(z/P*2.)-.5)*1.1); float o=1.; vec3 c=vec3(0.);
  for(int i=0;i<4;i++){ u=abs(u)/clamp(dot(u,u),.14,1.)-vec2(.72+.07*sin(uT*.23),.55+.06*cos(uT*.31)); float l=length(u); c+=pal(l*.42+float(i)*.17+z*.05+uT*.03)*exp(-abs(u.x*u.y)*7.)*o; o*=.72; } return c*c*.75; }
vec3 frat(vec2 u,float k){ float o=1.; vec3 c=vec3(0.); for(int i=0;i<4;i++){ u=abs(u)/clamp(dot(u,u),.12,1.)-vec2(.74+.05*sin(uT*.21),.60); c+=pal(length(u)*.4+float(i)*.15+k)*exp(-abs(u.x*u.y)*6.)*o; o*=.75; } return c*c; }
void main(){ vec2 q=(vUv-.5)*vec2(uAsp,1.);
#ifndef SGROSSA
  if(uKi<1.&&mFiore(q,uKi)>=0.) discard; if(uKo>0.&&mSpira(q,uKo)<=0.) discard;
#endif
  vec3 rd=normalize(uCam*vec3(q*2.*uFov,-1.)),ro=vec3(0.,0.,-uDist); float t=.12,d,n=0.,al=0.;
#ifdef SGROSSA
  for(int i=0;i<54;i++){ float l=uRag*t; d=map(ro+rd*t)-l; if(d<l||t>26.) break; t+=d; n+=1.; al+=exp(-(d+l)*16.)*.012; }
  gl_FragColor=vec4(t,n,al,1.); return;
#else
  vec4 gia=sgrossato(vUv); if(gia.x>t){ t=gia.x; n=gia.y; al=gia.z; }
  if(t<=26.) for(int i=0;i<54;i++){ d=map(ro+rd*t); if(t>26.) break; if(d<.0035*t+.001){ t+=d; break; } t+=d; n+=1.; al+=exp(-d*16.)*.012; }
  float asse=max(0.,-rd.z); vec3 fondo=mix(pal(uT*.03+.92),vec3(1.,.8,.6),.35)*(pow(asse,220.)*2.2+pow(asse,20.)*.10)+vec3(.02,.004,.05); vec3 c=fondo;
  if(t<26.){ vec3 p=ro+rd*t; float e=.003+.001*t,d0=map(p); vec4 g=gP; float W=gW; vec3 N=normalize(vec3(map(p+vec3(e,0,0))-d0,map(p+vec3(0,e,0))-d0,map(p+vec3(0,0,e))-d0)+1e-6);
    float fre=pow(1.-abs(dot(N,rd)),3.),dif=.30+.70*max(0.,dot(N,normalize(vec3(-p.xy*.35,-1.)))),spe=pow(max(0.,dot(reflect(rd,N),normalize(vec3(.3,.6,.7)))),18.);
    if(W>.5){ c=vetrata(g.x,g.y)*1.5*(.35+.65*dif); }
    else { float x=g.x,y=g.y,id=g.z,u=x/g.w; float tono=id*.137+uT*.025;
      vec3 A=pal(tono+y*.38),B=pal(tono+.38+y*.2); float cel=rum(vec3(x*1.2,y*2.4,id*.31)); vec3 b=mix(A*A*A*1.25,B*B*B*1.2,smoothstep(.3,.7,cel+.35*sin(y*9.-uT*.5)*.6));
      b=mix(b,b*.5+frat(vec2(x*1.5,y*1.8),tono+.3)*.55,.6*smoothstep(4.,1.5,t)); b=mix(b,vec3(1.5,.7,.15),.35*smoothstep(.5,0.,y));
      float ve=abs(fract(x/(y+.10)*3.4+.5+.10*sin(y*9.+id))-.5)*(y+.10)/3.4; float vene=smoothstep(.008+.002*t,.002,ve); float gir=abs(fract(y*7.+u*u*1.2)-.5)/7.; vene=max(vene,smoothstep(.009+.001*t,.002,gir)*.8*step(.2,y));
      float bor=smoothstep(.70,.80,abs(u)+.05*sin(y*40.))+smoothstep(.86,.90,y); bor=clamp(bor,0.,1.);
      vec2 sq2=vec2(x*26.,y*30.); sq2.x+=.5*mod(floor(sq2.y),2.); float sc=length(fract(sq2)-vec2(.5,.15)); b*=mix(.62+.75*smoothstep(.75,.2,sc),1.,smoothstep(2.,5.,t)); b*=.55+.9*cel; b*=1.-.88*vene; b=mix(b,vec3(.012,.006,.03),bor); vec2 pu=vec2((abs(u)-.90)*g.w,(fract(y*12.)-.5)*.146); b+=vec3(1.7,1.4,1.1)*smoothstep(.028,.016,length(pu))*step(.12,y);
      vec2 eo=vec2(x,(y-.55)*1.75); float ro2=length(eo); float mac=ro2/.33; if(mac<1.25){ vec3 an=pal(tono+.5+floor(mac*5.)*.23)*1.5; an*=.35+.65*smoothstep(0.,.18,abs(fract(mac*5.)-.5)); an=mix(an*an,frat(eo*3.4,tono)*1.1,.55*smoothstep(.45,.75,mac)); b=mix(b,an,smoothstep(1.05,1.0,mac)); float co; vec3 oc=occhioF(eo,.185,id,co); b=mix(b,oc,co); }
      c=b*(dif*.95+.08)+A*A*fre*.22+spe*vec3(1.2,1.,1.3)*.25; c+=b*uFebbre*.25; c*=.55+.45*smoothstep(0.,.5,y); }
    c*=clamp(1.2-n/70.,.35,1.); c=mix(c,fondo,1.-exp(-t*t*.0055)); }
  c+=al*pal(uT*.04+t*.03)*(.22+uFebbre*.25);
  float b1=uKi<1.?abs(mFiore(q,uKi)):9.,b2=uKo>0.?abs(mSpira(q,uKo)):9.; c+=vec3(1.8,.8,1.6)*exp(-b1*26.)*smoothstep(1.,.8,uKi); c*=smoothstep(0.,.02,b2);
  gl_FragColor=vec4(c,1.);
#endif
}`;

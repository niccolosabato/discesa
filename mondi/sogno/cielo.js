/* Prima visione: cielo viola, mare di nuvole, la luna che respira. */
import { BASE } from './comune.js';
import { LUNA } from './luna.js';
export const CIELO = BASE + LUNA + `
uniform float uFov,uDist,uAlt,uNuv; uniform mat3 uCam;
float dens(vec3 p,float largo){ vec2 g=p.xz; float x=p.x*.16;
  float t=rum(vec3(g*.021,.1+uT*.002))*2.1-1.05; float torri=smoothstep(1.2,5.5,abs(p.x))*1.25;
  float top=t*(1.1+torri*.6)+torri-.55; float d=top-p.y; if(d<-1.) return d;
  d+=(rum(vec3(p.x*.085,p.y*.11-uT*.006,p.z*.085))-.5)*2.1; if(largo>.5) d+=(rum(p*.33+vec3(0.,uT*.012,0.))-.5)*.75; return d; }
void main(){ vec2 q=(vUv-.5)*vec2(uAsp,1.); vec2 m=(q-uLuna.xy)/uLuna.z;
  float bd=uBocca>.01?boccaD(m,uBocca):1.; if(bd<0.) discard;
  vec3 rd=normalize(uCam*vec3(q*2.*uFov,-1.)); float a; vec3 L=luna(m,a); float rm=length(m);
  float al=rd.y; vec3 sky=mix(vec3(.075,.012,.13),vec3(.006,.004,.035),smoothstep(-.05,.75,al));
  float n=rum(vec3(rd.xy*.55,.3+rd.z*.2)),n2=rum(vec3(rd.xy*1.7+n*.5,.7));
  sky+=vec3(.30,.04,.30)*pow(n*n2*1.9,2.6)*.6+vec3(.01,.08,.18)*smoothstep(.5,.9,n2)*.35;
  sky+=stelle(rd.xy,9.,.6)*(1.-smoothstep(.45,.8,n)*.7);
  float al2=max(rm-1.,0.)*uLuna.z; sky+=vec3(1.0,.55,.80)*(exp(-al2*11.)*.32+exp(-al2*3.2)*.07)*(1.+.25*uFiato);
  vec3 col=mix(sky,L,a);
  if(uNuv>.01&&rd.y<.32){ /* unico raymarch: le nuvole */
    vec3 ro=vec3(0.,uAlt,-uDist); float T=1.; vec3 acc=vec3(0.); float t=.25+.5*h2(gl_FragCoord.xy);
    vec3 ld=normalize(vec3(uLuna.x*.5,.42,-1.)); float vic=exp(-dot(q-uLuna.xy,q-uLuna.xy)*3.5);
    for(int i=0;i<44;i++){ vec3 p=ro+rd*t; if(T<.03||t>46.||(p.y>3.&&rd.y>0.)) break;
      float d=dens(p,step(t,16.)); if(d>0.){ float o=1.-exp(-d*(.35+.09*t)*1.9);
        float s=clamp((d-dens(p+ld*.75,0.))*.75+.12,0.,1.);
        vec3 c=mix(vec3(.006,.003,.034),vec3(.050,.014,.115),clamp(p.y*.35+.45,0.,1.)); c+=vec3(1.25,.62,.78)*s*s*(.16+1.15*vic)*exp(-d*.6);
        c=mix(c,vec3(.085,.018,.14)+vec3(.42,.17,.26)*vic,1.-exp(-t*.034)); acc+=T*o*c; T*=1.-o; }
      t+=max(.13+.03*t,-d*.55); }
    float lontano=smoothstep(46.,20.,t); T=mix(1.,T,uNuv); col=col*T+acc*uNuv; }
  if(uBocca>.01) col*=mix(.25,1.,smoothstep(0.,.05,bd)); 
  gl_FragColor=vec4(col,1.); }`;

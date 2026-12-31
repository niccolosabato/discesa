/* Quarta visione: la spirale che si contrae. Il movimento è costante, tutto il resto non cambia mai:
   è ciò che serve perché dopo, sull'immagine ferma, si veda muovere quello che non si muove. */
import { BASE } from './comune.js';
/* K * VEL / 2π = strisce al secondo in ogni punto: circa 3. Sotto 2 l'effetto postumo quasi non si vede;
   più su, con strisce così, diventa fastidioso per chi è fotosensibile. */
export const VEL = 1.6;             // velocità di contrazione, in log del raggio al secondo
export const SPIRALE = BASE + `
uniform float uV;
const float N=5.,K=12.;
float prof(float f){ return smoothstep(-.42,.42,sin(f)); }
void main(){ vec2 q=(vUv-.5)*vec2(uAsp,1.); if(uKi<1.&&mSpira(q,uKi)>0.) discard;
  float r=length(q)+1e-5,l=log(r),a=atan(q.y,q.x); float lv=l+uV;
  float f=N*a+K*lv; float h=prof(f);
  /* rilievo: la pendenza lungo l'arco, illuminata da un punto fermo */
  float dh=cos(f)*(1.-smoothstep(.30,1.,abs(sin(f)))); vec2 er=q/r,et=vec2(-er.y,er.x); vec2 gr=(er*K+et*N)/length(vec2(K,N))*dh;
  vec3 tc=vec3(cos(a)*.55,sin(a)*.55,lv*.42); float g1=rum(tc),g2=rum(tc*3.+.3),g3=rum(tc*7.+.6);
  float ven=smoothstep(.09,.0,abs(g1+.35*g2-.70))*.6+smoothstep(.05,.0,abs(g2-.5))*.18;
  vec3 no=normalize(vec3(-gr*.95+(vec2(g2,g3)-.5)*.35,.8)); float lu=.42+.70*max(0.,dot(no,normalize(vec3(-.5,.65,.6))));
  float sp=pow(max(0.,dot(no,normalize(vec3(-.32,.42,.85)))),34.);
  vec3 avorio=vec3(1.05,.90,.74)*(.72+.42*g2)*(1.-.45*ven)*lu*1.25;
  vec3 notte=vec3(.007,.003,.022)*(1.+g2)+vec3(.075,.018,.13)*g1*g3*1.2+vec3(.45,.35,.7)*sp*.35;
  vec3 c=mix(notte,avorio+sp*.10,h); float filo=exp(-sq((h-.32)/.16)); c+=vec3(.75,.36,.10)*filo*(.4+.8*g3)*lu*.7;
  /* contrasto moderato: per adattare l'occhio basta, e a questa velocità non sfarfalla */
  c=mix(vec3(.13,.075,.17),c,.62);
  float cen=smoothstep(.018,.060,r); c=mix(vec3(.05,.03,.07),c,cen);
  c+=vec3(1.5,.75,.25)*smoothstep(.0095,.0075,r);
  gl_FragColor=vec4(c,1.); }`;

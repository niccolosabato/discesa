/* Quarta visione: qualcuno, laggiù nella città. Una figura alta, tutta coperta da un telo, come le presenze della paralisi del sonno.
   La testa sta in uLuna (posto e raggio): quando arriva il telo si dissolve e sotto c'è la luna che poi si sveglia.
   Qui stanno anche le palpebre di chi guarda. */
import { BASE } from './comune.js';
import { LUNA } from './luna.js';
import { PIANTA } from './velata.js';
export const FIGURA = BASE + LUNA + PIANTA + `
uniform float uVede,uVeste,uPalp,uPende,uUrla;
uniform sampler2D tV;
void main(){ vec2 q=(vUv-.5)*vec2(uAsp,1.); vec3 c=vec3(0.); float al=0.;
  vec2 m=(q-uLuna.xy)/uLuna.z; float t=-m.y;
  if(uVede>0.&&abs(m.x)<5.&&t<14.5&&t>-2.4){
    /* l'orlo ondeggia piano e si perde nel buio */
    float giu=smoothstep(1.5,12.,t), n1=rum(vec3(m.x*.06,t*.05-uT*.020,.2))-.5, n2=rum(vec3(m.x*.22,t*.10+uT*.035,.6))-.5;
    /* la testa pende da un lato, un poco troppo */
    float verso=uLuna.x<0.?-1.:1., storta=uPende*uVeste*verso, pende=storta*smoothstep(-2.7,-.9,m.y);
    vec2 k=mat2(cos(pende),sin(pende),-sin(pende),cos(pende))*(m+1.9*vec2(sin(storta),cos(storta)))-vec2(0.,1.9);
    vec2 p=k+vec2((n1*1.5+n2*.35)*giu,0.); float dentro=step(abs(p.x),largo(p.y)*.995)*step(p.y,CIMA);
    if(uUrla>0.&&p.y<-.25) p.y=-.25+(p.y+.25)*mix(1.,.62,smoothstep(-.25,-1.6,p.y));   // il volto si allunga
    vec4 v=texture2D(tV,aTrama(p))*dentro; float veste=v.a*smoothstep(13.5,6.5,t+n2*7.)*smoothstep(0.,.35,uVeste);
    /* luce radente dal fondo della città, quasi niente dall'altra parte */
    float lato=smoothstep(-.12,.12,uLuna.x); float forte=mix(v.r,v.g,lato), fioca=mix(v.g,v.r,lato); float calo=mix(1.,.30,smoothstep(.5,9.,t));
    c=(pow(forte,1.5)*vec3(.27,.125,.27)+fioca*vec3(.010,.016,.040)+v.b*vec3(.007,.007,.016))*calo;
    /* addosso: il telo si apre su un volto livido, tirato in lungo, a occhi sbarrati */
    if(uUrla>0.){ float tira=rum(vec3(k.x*1.1,k.y*.10,.45))-.5; c=vec3(.42,.44,.54)*(pow(v.r,1.6)*.55+v.g*.02)*(1.+tira);
      vec2 f=k*vec2(1.42,1.); f.y=f.y<-.1?-.1+(f.y+.1)*.60:f.y*.92; float a; vec3 V=luna(f,a); float g=dot(V,vec3(.45,.45,.10));
      float r=length(k*vec2(1.42,k.y<0.?.68:.98))+tira*.35; vec3 livido=mix(vec3(g),V,.06)*vec3(.88,.96,1.08); vec2 gola=(f-vec2(0.,-.40-.10*uBocca))/vec2(.085+.05*uBocca,.03+.15*uBocca); livido*=1.-.98*smoothstep(1.25,.55,length(gola)); livido=livido*livido*2.1*(.35+.65*smoothstep(-.75,.45,k.x));
      float m1=a*smoothstep(1.02,.74,r); c=mix(c*smoothstep(.80,1.25,r),livido*smoothstep(1.,.55,r),m1); }
    /* sotto il telo, alla fine, la luna */
    float a=0.; vec3 L=vec3(0.); if(uVeste<1.) L=luna(m,a); float sv=a*smoothstep(.70,.08,uVeste); c=c*smoothstep(.30,1.,uVeste)*veste*(1.-sv)+L*sv; al=veste+(1.-veste)*sv;
    /* un buio che le sta attorno: segue il corpo e arriva a zero prima dei limiti del calcolo, altrimenti si vede un riquadro */
    float corpo=length(vec2(m.x/mix(2.3,4.4,smoothstep(-1.,5.,t)),(t-5.2)/(t<5.2?7.2:8.6))); al+=(1.-al)*.50*sq(1.-smoothstep(.15,1.,corpo))*uVeste;
    c*=uVede; al*=uVede; }
  /* palpebre pesanti di chi sogna */
  if(uPalp>0.){ float x=q.x/max(uAsp,.6); float su=mix(.80,-.14,uPalp)-1.1*x*x*(1.-uPalp*.8), bas=-mix(.74,-.02,uPalp)+.8*x*x*(1.-uPalp*.8); float sf=mix(.16,.05,uPalp);
    float lid=max(smoothstep(su-sf,su+sf,q.y),smoothstep(bas+sf,bas-sf,q.y)); c=c*(1.-lid)+vec3(.010,.002,.005)*lid; al=max(al,lid); }
  if(al<=0.) discard; gl_FragColor=vec4(c,al); }`;

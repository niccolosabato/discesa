/* La figura velata. La stoffa è stata simulata una volta per tutte (strumenti/velo.c) e sta in velo.png come rilievo:
   rosso e verde la profondità, blu dove c'è telo. Qui si aggiunge il volto che preme da sotto
   e si cuoce la luce: r da destra, g da sinistra, b diffusa e ombra ambiente, a copertura.
   Misure in raggi di testa, il centro del volto è l'origine. */
import { VERT, BASE } from './comune.js';

/* dalla texture al corpo e ritorno: più punti sulla testa che sull'orlo */
export const PIANTA = `
const float CIMA=2.1,LUNGA=17.;
float largo(float y){ return mix(1.75,4.3,1.-smoothstep(-7.,.2,y)); }
vec2 daTrama(vec2 u){ float v=1.-u.y; float y=CIMA-LUNGA*(.42*v+.58*v*v); return vec2((u.x*2.-1.)*largo(y),y); }
vec2 aTrama(vec2 p){ float k=clamp((CIMA-p.y)/LUNGA,0.,1.); float v=(-.42+sqrt(.1764+2.32*k))/1.16; return vec2(p.x/largo(p.y)*.5+.5,1.-v); }
`;

const LUCE = PIANTA + `
uniform sampler2D tM;
float gM;
float go(vec2 p,vec2 c,vec2 r){ p=(p-c)/r; return exp(-dot(p,p)); }
/* il volto visto attraverso la stoffa: orbite e naso appena intuiti, la bocca non c'è */
float viso(vec2 p){ if(abs(p.x)>1.||abs(p.y)>1.5) return 0.; vec2 a=vec2(abs(p.x),p.y);
  float h=.075*go(a,vec2(.23,.36),vec2(.27,.13))-.125*go(a,vec2(.28,.10),vec2(.19,.15))+.12*go(p,vec2(0.,-.10),vec2(.11,.23))+.06*go(p,vec2(0.,.16),vec2(.09,.24))+.07*go(a,vec2(.40,-.14),vec2(.20,.16))-.05*go(a,vec2(.42,-.52),vec2(.17,.26));
  h+=.035*go(p,vec2(0.,-.47),vec2(.24,.16))+.06*go(p,vec2(0.,-.86),vec2(.28,.18));
  float g=rum(vec3(p.x*.55+p.y*.12,p.y*.07,.31))-.5; h+=.10*g*smoothstep(1.1,-.3,p.y)*smoothstep(1.,.5,length(p*vec2(1.2,.75)));
  return h; }
float alt(vec2 p){ vec2 d=vec2(textureSize(tM,0)),t=aTrama(p)*d-.5,i=floor(t),f=t-i; float s=0.,w=0.,m=0.;
  for(int k=0;k<4;k++){ vec2 o=vec2(k&1,k>>1); vec3 c=texelFetch(tM,ivec2(clamp(i+o,vec2(0.),d-1.)),0).rgb; float a=(o.x>.5?f.x:1.-f.x)*(o.y>.5?f.y:1.-f.y); m+=a*c.b; a*=step(.1,c.b)+1e-6; s+=a*((c.r*65280.+c.g*255.)/65535.*10.-5.); w+=a; }
  gM=m; if(m<.02) return -5.; float z=s/w;
  /* sul volto il telo aderisce: le pieghe cominciano dal mento */
  float r=length(vec2(p.x/.80,(p.y+.08)/1.16)); if(r<1.){ float t=-.52+.98*sqrt(max(0.,1.-sq(p.x/.78)-sq((p.y+.02)/1.30))); z=mix(z,t,.95*smoothstep(1.,.46,r)); }
  return z+viso(p); }
float ombra(vec2 p,float h,vec3 l){ float s=1.; for(int i=1;i<30;i++){ float t=.022*float(i)*(1.+float(i)*.10); s=min(s,.5+1.7*(h+.03+l.z*t-alt(p+l.xy*t))/(t+.05)); } s=clamp(s,0.,1.); return s*s*(3.-2.*s); }
void main(){ vec2 p=daTrama(vUv); float h=alt(p),m=gM; if(m<.02){ gl_FragColor=vec4(0.); return; }
  float e=mix(.009,.020,smoothstep(0.,-9.,p.y)); vec2 g; g.x=clamp(alt(p+vec2(e,0.))-h,-3.*e,3.*e)-clamp(alt(p-vec2(e,0.))-h,-3.*e,3.*e); g.y=clamp(alt(p+vec2(0.,e))-h,-3.*e,3.*e)-clamp(alt(p-vec2(0.,e))-h,-3.*e,3.*e);
  vec3 n=normalize(vec3(-g,2.*e));
  float ao=0.; for(int i=0;i<28;i++){ float a=float(i)*2.4,r=.03*pow(1.145,float(i)); ao+=clamp((alt(p+r*vec2(cos(a),sin(a)))-h)/r-.05,0.,1.6); } ao=exp(-ao/28.*2.4);
  vec2 lu; for(int i=0;i<2;i++){ vec3 l=normalize(vec3(i==0?.92:-.92,.30,.20)); float dn=max(0.,dot(n,l)); lu[i]=dn<=0.?0.:dn*ombra(p,h,l); }
  float trama=.93+.14*rum(vec3(p*vec2(1.9,.5),.4));
  gl_FragColor=vec4(lu*(.4+.6*ao)*trama,ao*(.6+.4*n.y)*trama,smoothstep(.2,.8,m)); }`;

export async function scolpisci({ THREE, renderer, tR }) {
  const img = new Image(); img.src = new URL('./velo.png', import.meta.url).href; await img.decode();
  const tM = new THREE.Texture(img); Object.assign(tM, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, colorSpace: THREE.NoColorSpace, needsUpdate: true });
  const W = 640, H = 1280, b = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 4 }); b.scissorTest = true;
  const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: BASE + LUCE, depthTest: false, depthWrite: false, uniforms: { tM: { value: tM }, tR: { value: tR }, uT: { value: 0 }, uAsp: { value: 1 }, uKi: { value: 0 }, uKo: { value: 0 } } });
  const scena = new THREE.Scene(), cam = new THREE.Camera(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); quad.frustumCulled = false; scena.add(quad);
  { const prima = renderer.getRenderTarget(); renderer.setRenderTarget(b); const pronta = renderer.compileAsync(scena, cam); renderer.setRenderTarget(prima); await pronta.catch(() => {}); }
  /* a strisce, per non far inciampare il mondo che si sta ancora attraversando */
  const N = 20, h = H / N;
  for (let i = 0; i < N; i++) {
    b.scissor.set(0, i * h, W, h); b.texture.generateMipmaps = i === N - 1;
    const prima = renderer.getRenderTarget(); renderer.setRenderTarget(b); renderer.render(scena, cam); renderer.setRenderTarget(prima);
    await new Promise((r) => setTimeout(r, 8));
  }
  m.dispose(); tM.dispose(); quad.geometry.dispose(); return b;
}

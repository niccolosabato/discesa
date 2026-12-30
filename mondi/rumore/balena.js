/* La balena: megattera procedurale, lunga 1, muso verso +x, dorso verso +y.
   Una pelle opaca scritta di pensieri e sopra decine di migliaia di puntini. */
import { CIELO } from './cielo.js';
const S = [0, 0.012, 0.04, 0.09, 0.16, 0.26, 0.36, 0.48, 0.6, 0.72, 0.84, 0.93, 1.0];
const SU = [-0.016, -0.002, 0.012, 0.024, 0.040, 0.056, 0.066, 0.069, 0.062, 0.047, 0.030, 0.019, 0.012];
const GIU = [-0.022, -0.040, -0.062, -0.088, -0.112, -0.126, -0.122, -0.102, -0.074, -0.045, -0.024, -0.014, -0.009];
const LARGO = [0.004, 0.024, 0.044, 0.062, 0.079, 0.092, 0.095, 0.085, 0.066, 0.043, 0.023, 0.012, 0.007];
function curva(V, s) {
  let i = 0; while (i < S.length - 2 && s > S[i + 1]) i++;
  const t = (s - S[i]) / (S[i + 1] - S[i]), m = (j) => (j <= 0 ? (V[1] - V[0]) / (S[1] - S[0]) : j >= S.length - 1 ? (V[j] - V[j - 1]) / (S[j] - S[j - 1]) : (V[j + 1] - V[j - 1]) / (S[j + 1] - S[j - 1]));
  const h = S[i + 1] - S[i], t2 = t * t, t3 = t2 * t;
  return V[i] * (2 * t3 - 3 * t2 + 1) + m(i) * h * (t3 - 2 * t2 + t) + V[i + 1] * (3 * t2 - 2 * t3) + m(i + 1) * h * (t3 - t2);
}
const mezzo = (s) => -0.018 - 0.028 * Math.sin(Math.min(1, s / 0.34) * Math.PI * 0.5) + 0.038 * Math.min(1, Math.max(0, (s - 0.34) / 0.5));
/* ogni parte: (a,b) in [0,1]² -> punto */
const corpo = (a, b) => { const s = a, f = b * Math.PI * 2, c = Math.cos(f), n = Math.sin(f), y0 = Math.min(curva(SU, s) - 0.001, Math.max(curva(GIU, s) + 0.001, mezzo(s)));
  return [0.5 - s, y0 + (n > 0 ? (curva(SU, s) - y0) * Math.pow(n, 0.9) : (curva(GIU, s) - y0) * Math.pow(-n, 0.85)), curva(LARGO, s) * Math.sign(c) * Math.pow(Math.abs(c), 0.85)]; };
const pinna = (v) => (a, b) => { const f = b * Math.PI * 2, corda = 0.043 * Math.pow(Math.max(0, 1 - Math.pow(a, 2.6)), 0.6) * (0.82 + 0.35 * Math.sin(Math.min(1, a * 1.6) * Math.PI)) + 0.0005;
  const nodi = Math.cos(f) > 0 ? 0.0035 * Math.abs(Math.sin(a * 24)) * (1 - a) : 0;
  return [0.215 - a * 0.13 - a * a * 0.06 + Math.cos(f) * corda + nodi, -0.07 - a * 0.05 + Math.sin(f) * 0.009 * (1 - a * 0.8), v * (0.07 + a * 0.29)]; };
const coda = (a, b) => { const x = a * 2 - 1, m = Math.abs(x), f = b * Math.PI * 2, da = -0.445 - 0.115 * Math.pow(m, 1.35), fin = Math.min(da - 0.0003, -0.535 - 0.062 * Math.pow(m, 0.62) + 0.037 * m * m * m);
  const k = Math.cos(f) * 0.5 + 0.5; return [fin + (da - fin) * k, 0.001 + Math.sin(f) * 0.008 * (1 - m * 0.85), x * 0.185]; };
const dorsale = (a, b) => { const f = b * Math.PI * 2, c = 0.034 * (1 - a) + 0.001; return [-0.125 - a * 0.03 + Math.cos(f) * c, 0.05 + a * 0.036, Math.sin(f) * 0.008 * (1 - a)]; };
const PARTI = [[corpo, 110, 72, 0], [pinna(1), 26, 14, 1], [pinna(-1), 26, 14, 1], [coda, 48, 12, 2], [dorsale, 8, 10, 3]];

const NUOTO = `uniform float uFase, uPosa; attribute vec4 aX;   /* a, b, parte, lato */
vec3 nuota(vec3 p){ float s=.5-p.x; float am=s*s*(.03+.075*s); p.y+=am*sin(uFase-3.*s)-.006*sin(uFase+.6);
  if(aX.z>.5&&aX.z<1.5){ float k=aX.x*aX.x; p.y+=k*(.085*sin(uFase*.5-aX.x*1.1)+uPosa); p.x-=k*.03*cos(uFase*.5); } return p; }`;

export function creaBalena(THREE, U, pelle, telefono) {
  const pos = [], nor = [], ax = [], idx = [], pp = [], pn = [], px = [], pd = [];
  const punto = (F, a, b) => {
    const e = 0.004, p = F(a, b), a1 = Math.min(1, a + e), a0 = Math.max(0, a - e), u1 = F(a1, b), u0 = F(a0, b), v1 = F(a, b + e), v0 = F(a, b - e);
    const u = u1.map((x, i) => x - u0[i]), v = v1.map((x, i) => x - v0[i]); let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1;
    return [p, n.map((x) => x / l)];
  };
  for (const [F, na, nb, parte] of PARTI) {
    const o = pos.length / 3, lato = parte === 1 ? Math.sign(F(1, 0)[2]) : 1;
    /* verso delle normali: si controlla sul centro della sezione */
    const centro = (a) => { const p = F(a, 0), q = F(a, 0.5); return p.map((x, i) => (x + q[i]) / 2); };
    const [tp, tn] = punto(F, 0.5, 0.25), tc = centro(0.5), verso = Math.sign(tp.reduce((s, x, i) => s + (x - tc[i]) * tn[i], 0)) || 1;
    for (let i = 0; i <= na; i++) for (let j = 0; j <= nb; j++) { const a = parte === 0 ? Math.pow(i / na, 1.25) : i / na, [p, n] = punto(F, a, j / nb); pos.push(...p); nor.push(...n.map((x) => x * verso)); ax.push(a, j / nb, parte, lato); }
    for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) { const q = o + i * (nb + 1) + j; idx.push(q, q + 1, q + nb + 1, q + 1, q + nb + 2, q + nb + 1); }
    const n = ([telefono ? 13000 : 26000, 2600, 2600, 4200, 260][PARTI.findIndex((x) => x[0] === F)]);
    for (let i = 0; i < n; i++) {
      const a = parte === 0 ? Math.pow(Math.random(), 1.15) : Math.random(); let b = Math.random();
      /* sul ventre i puntini si dispongono in righe */
      if (parte === 0 && b > 0.52 && b < 0.98 && a < 0.56 && Math.random() < 0.8) b = (Math.round(b * 56) + (Math.random() - 0.5) * 0.22) / 56;
      const [p, m] = punto(F, a, b); pp.push(...p); pn.push(...m.map((x) => x * verso)); px.push(a, b, parte, lato); pd.push(Math.random(), Math.random());
    }
  }
  const B = { uFase: { value: 0 }, uPosa: { value: 0 }, uPiena: { value: 0 }, uTono: { value: 1 }, uPx: { value: 500 }, uPelle: { value: pelle } };
  U = { ...U, ...B };
  const gm = new THREE.BufferGeometry(); gm.setIndex(idx); gm.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gm.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); gm.setAttribute('aX', new THREE.Float32BufferAttribute(ax, 4));
  const mesh = new THREE.Mesh(gm, new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide,
    vertexShader: `${NUOTO} varying vec3 vW,vN,vL; varying vec4 vX; void main(){ vec4 w=modelMatrix*vec4(nuota(position),1.); vW=w.xyz; vL=normal; vN=mat3(modelMatrix)*normal; vX=aX; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${CIELO} uniform float uPiena,uTono,uFase; uniform sampler2D uPelle; varying vec3 vW,vN,vL; varying vec4 vX;
    void main(){
      vec3 d=normalize(vW), n=normalize(vN); float ndv=abs(dot(n,d)), orlo=pow(1.-ndv,2.6);
      float corpo=step(vX.z,.5), giu=smoothstep(.15,-.55,vL.y);
      float gola=corpo*smoothstep(.50,.55,vX.y)*smoothstep(1.,.95,vX.y)*smoothstep(.6,.5,vX.x)*smoothstep(.015,.05,vX.x);
      float riga=vX.y*56., solco=pow(abs(cos(riga*3.14159)),.6);           /* pieghe della gola */
      float ro=length((vec2(vX.x,vX.y>.75?1.5-vX.y:vX.y)-vec2(.2,.515))*vec2(1.,.6));
      float bocca=corpo*exp(-pow((((vX.y>.75?1.5-vX.y:vX.y)-.497-.10*vX.x*vX.x*8.*vX.x)*90.),2.))*smoothstep(.19,.15,vX.x);
      /* lontana: quasi il colore del cielo */
      vec3 cl=cielo(d); vec3 lon=cl*mix(.50,.76,giu*.9)*(1.-.2*gola*(1.-solco)); lon=mix(lon,cl*.35,bocca*.5); lon+=cl*orlo*.12;
      /* vicina: accesa */
      vec3 vic=vec3(0.);
      if(uPiena>.001){
        float r=corpo>.5?riga+.5:(vX.y*(vX.z<1.5?14.:20.)); float col=corpo>.5?vX.x*7.:vX.x*(vX.z<1.5?2.:3.);
        vec2 cg=vec2(col*.55,r*1.1/8.); float ra=floor(r); float te=textureGrad(uPelle,vec2(col*.55+ra*.37+uT*.012*(mod(ra,2.)*2.-1.),(mod(ra,8.)+clamp(fract(r)*1.1-.05,.03,.97))/8.),dFdx(cg),dFdy(cg)).r;
        float onda=pow(.5+.5*sin(vX.x*9.-uFase*1.2),4.);
        vec3 base=mix(vec3(.004,.022,.055),vec3(.020,.030,.060),giu*.8);
        base*=mix(1.,.25+.95*solco,gola);
        vec3 lume=mix(vec3(.05,.5,.72),vec3(1.7,.62,.13),max(gola,giu*.7))*te*(.16+.42*gola+.22*giu)*(.35+2.4*onda);
        float luce=.5+.5*dot(n,normalize(vec3(-.2,-.35,-.6))); 
        vic=base*(.5+1.5*luce)+lume+orlo*mix(vec3(.12,.75,1.1),vec3(1.4,.36,.14),luce)*.55;
        vic*=1.-.85*bocca;
        if(corpo>.5){ vic=mix(vic,vec3(.10,.05,.05),smoothstep(.0145,.012,ro)); vic=mix(vic,vec3(.004),smoothstep(.0098,.0085,ro)); vic+=vec3(3.2,2.4,1.5)*smoothstep(.0025,.0012,length((vec2(vX.x,vX.y>.75?1.5-vX.y:vX.y)-vec2(.1965,.51))*vec2(1.,.6))); }
        float f=clamp(exp((vW.z+70.)*.012),0.,1.); vic=mix(cl*.6,vic,f);
      }
      gl_FragColor=vec4(mix(mix(cl,lon,uTono),vic,uPiena),1.);
    }` }));
  const gp = new THREE.BufferGeometry(); gp.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); gp.setAttribute('normal', new THREE.Float32BufferAttribute(pn, 3)); gp.setAttribute('aX', new THREE.Float32BufferAttribute(px, 4)); gp.setAttribute('aD', new THREE.Float32BufferAttribute(pd, 2));
  const punti = new THREE.Points(gp, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `${NUOTO} attribute vec2 aD; uniform float uPiena,uTono,uPx,uT; uniform vec3 uC1; varying vec3 vC;
    void main(){ vec4 w=modelMatrix*vec4(nuota(position)+normal*.0012,1.); vec4 mv=viewMatrix*w; vec3 n=normalize(mat3(modelMatrix)*normal), d=normalize(w.xyz);
      float orlo=pow(1.-abs(dot(n,d)),2.), giu=smoothstep(.1,-.5,normal.y), sc=length(modelMatrix[0].xyz);
      float onda=pow(.5+.5*sin(aX.x*9.-uFase*1.2),3.), luc=.5+.5*sin(uT*(.6+aD.y*1.6)+aD.x*50.);
      vec3 lon=uC1*(.05+.10*giu)*uTono;
      vec3 vic=mix(vec3(.10,.62,1.),vec3(1.6,.95,.5),clamp(giu+aD.x*.35-.1,0.,1.))*(.16+1.3*pow(aD.x,5.)+orlo*.18+onda*.4)*(.4+.6*luc);
      float f=clamp(exp((w.z+70.)*.012),0.,1.);
      float gr=(.0009+.0022*pow(aD.x,7.))*sc*uPx/max(-mv.z,.5), gc=clamp(gr,1.3,8.);
      vC=mix(lon,vic*f*.8*min(1.,pow(gr/gc,1.5)),uPiena); gl_PointSize=gc;
      gl_Position=projectionMatrix*mv; if(mv.z>-1.) gl_Position=vec4(2.,2.,2.,1.); }`,
    fragmentShader: 'varying vec3 vC; void main(){ vec2 q=gl_PointCoord-.5; float r=dot(q,q)*4.; if(r>1.) discard; gl_FragColor=vec4(vC*(1.-r*r),1.); }' }));
  const g = new THREE.Group(); g.add(mesh, punti); mesh.renderOrder = 1; punti.renderOrder = 1.5; mesh.frustumCulled = punti.frustumCulled = false;
  return { gruppo: g, B };
}

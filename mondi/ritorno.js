/* Il fondo e la risalita: un punto di luce, l'esplosione, tutti i mondi
   riattraversati all'indietro, l'occhio, il volto, la galassia delle menti. */
import { volto, balena, sedia, letto, finestra, OCCHI, rilievo } from './ritorno/forme.js';
import { RUM, SCHERMO, FONDO, TUNNEL, OGGETTI_V, PUNTO_F, OCCHIO_F } from './ritorno/shader.js';

const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lis = (a, b, x) => { const t = lim((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const R = Math.random;
const PAROLE = ['adesso', 'guarda', 'dopo', 'rispondi', 'ancora', 'subito', 'forse', 'ricordati', 'perché', 'sbrigati', 'ascolta', 'domani', 'non ora', 'e poi', 'ehi', 'aspetta'];
/* distanza dell'occhio che si allontana: [p, log10 della distanza] */
const VIA = [[0.6, -2.35], [0.625, -1.75], [0.655, -0.62], [0.678, -0.2], [0.705, 0.56], [0.735, 0.76], [0.765, 1.35], [0.8, 2.05], [0.86, 2.72], [0.92, 3.13], [0.97, 3.3], [1, 3.34]];
const PENDENZE = VIA.map((v, i) => {
  if (!i || i === VIA.length - 1) return 0;
  const a = (v[1] - VIA[i - 1][1]) / (v[0] - VIA[i - 1][0]), b = (VIA[i + 1][1] - v[1]) / (VIA[i + 1][0] - v[0]); return (2 * a * b) / (a + b);
}); PENDENZE[0] = 24;
function distanza(p) {
  let i = 0; while (i < VIA.length - 2 && p > VIA[i + 1][0]) i++;
  const [x0, y0] = VIA[i], [x1, y1] = VIA[i + 1], h = x1 - x0, t = lim((p - x0) / h), t2 = t * t, t3 = t2 * t;
  return 10 ** ((2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * PENDENZE[i] + (3 * t2 - 2 * t3) * y1 + (t3 - t2) * h * PENDENZE[i + 1]);
}

export default {
  durata: 58,
  async crea({ THREE, motore, stato }) {
    const tel = stato.telefono, scena = new THREE.Scene(), camera = new THREE.PerspectiveCamera(70, 1, 0.05, 900);
    scena.background = new THREE.Color(0);
    const U = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { value: v }]));
    const C = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.LinearSRGBColorSpace);
    const px = { value: 540 };       // altezza vera del quadro, in punti
    const misuraPx = (r) => { px.value = r.getRenderTarget()?.viewport.w ?? 540; };
    const sommato = { transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor };
    const metti = (o, ordine, padre = scena) => { o.frustumCulled = false; o.renderOrder = ordine; o.onBeforeRender = misuraPx; padre.add(o); return o; };

    /* ---- piani a tutto schermo ---- */
    const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    const mFondo = new THREE.ShaderMaterial({ vertexShader: SCHERMO, fragmentShader: FONDO, depthTest: false, depthWrite: false, uniforms: U({ uAsp: 1, uT: 0, uPunto: 1, uResp: 0, uBoom: 0, uFuori: 1, uOff: new THREE.Vector2() }) });
    const fondo = metti(new THREE.Mesh(tri, mFondo), -20);
    const mTunnel = new THREE.ShaderMaterial({ vertexShader: SCHERMO, fragmentShader: TUNNEL, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: U({ uAsp: 1, uTan: 1, uT: 0, uS: 0, uL: 150, uAlfa: 1, uPup: 99, uCalma: 0, uVel: 0, uR: new THREE.Matrix3() }) });
    const tunnel = metti(new THREE.Mesh(tri, mTunnel), -19);

    /* ---- polvere del fondo ---- */
    const nPol = tel ? 2500 : 4500, gPol = new THREE.BufferGeometry();
    { const a = new Float32Array(nPol * 3), b = new Float32Array(nPol); for (let i = 0; i < nPol; i++) { const r = 0.4 + 9 * Math.pow(R(), 0.7), u = R() * 2 - 1, f = R() * 6.2832, q = Math.sqrt(1 - u * u); a.set([r * q * Math.cos(f), r * q * Math.sin(f), r * u], i * 3); b[i] = R(); }
      gPol.setAttribute('position', new THREE.BufferAttribute(a, 3)); gPol.setAttribute('aS', new THREE.BufferAttribute(b, 1)); }
    const mPol = new THREE.ShaderMaterial({ ...sommato, uniforms: { ...U({ uT: 0, uCorsa: 0, uRis: 0, uLuce: 1, uM: new THREE.Vector2(), uMossa: 0, uAsp: 1 }), uPx: px }, vertexShader: `
      attribute float aS; uniform float uT,uCorsa,uRis,uLuce,uPx,uMossa,uAsp; uniform vec2 uM; varying vec3 vC; varying float vA;
      void main(){ vec3 p=position; p+=.22*vec3(sin(uT*.11+aS*40.),cos(uT*.09+aS*71.),sin(uT*.07+aS*23.)); p.z=mod(p.z+uCorsa*(1.+aS)+9.,18.)-9.; p*=1.-uRis;
        float dl=length(p); vec4 q=viewMatrix*vec4(p,1.); vec4 g=projectionMatrix*q; vec2 n=g.xy/max(.1,g.w)-uM; n.x*=uAsp; float k=exp(-dot(n,n)*9.); g.xy+=normalize(n+1e-4)*k*(.05+.10*uMossa)*g.w; n.x/=uAsp;
        gl_Position=g; float d=max(.1,-q.z); gl_PointSize=clamp(uPx*.0085*(.4+aS)/d,1.,3.6);
        vA=smoothstep(.2,1.5,d); vC=(mix(vec3(1.,.66,.4),vec3(.4,.45,1.),smoothstep(1.,6.,dl))*(.95/(.6+dl*dl*.42))+vec3(.5,.55,.9)*k*.16*(.3+uMossa))*uLuce*(.35+.65*aS)*(.7+.3*sin(uT*.7+aS*90.)); }`, fragmentShader: PUNTO_F });
    const polvere = metti(new THREE.Points(gPol, mPol), 1);

    /* ---- materia dell'esplosione ---- */
    const nEsp = tel ? 24000 : 46000, gEsp = new THREE.BufferGeometry();
    { const a = new Float32Array(nEsp * 3), b = new Float32Array(nEsp * 2); for (let i = 0; i < nEsp; i++) { const u = R() * 2 - 1, f = R() * 6.2832, q = Math.sqrt(1 - u * u); a.set([q * Math.cos(f), q * Math.sin(f), u], i * 3); b[i * 2] = Math.pow(R(), 0.45); b[i * 2 + 1] = R(); }
      gEsp.setAttribute('position', new THREE.BufferAttribute(a, 3)); gEsp.setAttribute('aS', new THREE.BufferAttribute(b, 2)); }
    const mEsp = new THREE.ShaderMaterial({ ...sommato, uniforms: { ...U({ uB: 0, uLuce: 1 }), uPx: px }, vertexShader: `
      attribute vec2 aS; uniform float uB,uPx,uLuce; varying vec3 vC; varying float vA;
      vec3 on(vec3 p){ return vec3(sin(p.y*3.1+p.z*2.)+.5*sin(p.z*7.+1.),sin(p.z*2.7+p.x*2.3)+.5*sin(p.x*6.4+2.),sin(p.x*3.3+p.y*1.7)+.5*sin(p.y*7.3)); }
      void main(){ vec3 n=position; n+=on(n*1.6)*.16; n+=on(n*3.4+4.)*.09; n+=on(n*7.)*.045; vec3 p=n*aS.x*(uB*uB*15.+.02); vec4 q=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; float d=max(.05,-q.z);
        gl_PointSize=clamp(uPx*.016*(.4+aS.y)/d,1.,6.); vA=smoothstep(.15,1.,d)*uLuce; vC=mix(vec3(1.5,.8,.35),mix(vec3(1.2,.25,.6),vec3(.3,.45,1.5),aS.y),smoothstep(.35,1.,aS.x))*(.25+.7*aS.y); }`, fragmentShader: PUNTO_F });
    const materia = metti(new THREE.Points(gEsp, mEsp), 2);

    /* ---- strisce di velocità ---- */
    const quad = (n) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, -0.5, 0.5, 0, 0.5, 0.5, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3]); g.instanceCount = n; return g; };
    const ist = (g, nome, n, passo, f) => { const a = new Float32Array(n * passo); for (let i = 0; i < n; i++) a.set(f(i), i * passo); g.setAttribute(nome, new THREE.InstancedBufferAttribute(a, passo)); };
    const nStr = tel ? 500 : 1000, gStr = quad(nStr); ist(gStr, 'aP', nStr, 4, () => [R() * 6.2832, 1.1 + 2.7 * Math.sqrt(R()), R(), R()]);
    const mStr = new THREE.ShaderMaterial({ ...sommato, side: THREE.DoubleSide, uniforms: U({ uD: 0, uLung: 8, uLuce: 1, uA: C(1, 1, 1), uB: C(1, 1, 1) }), vertexShader: `
      attribute vec4 aP; uniform float uD,uLung,uLuce; uniform vec3 uA,uB; varying vec3 vC; varying vec2 vQ;
      void main(){ float z=mod(aP.z*110.+uD*(.8+.5*aP.w),110.); z+=position.y*uLung*(.4+aP.w); vec2 c=vec2(cos(aP.x),sin(aP.x)); vec2 t=vec2(-c.y,c.x); z=max(z,.25);
        vec3 p=vec3(c*aP.y+t*position.x*(.012+.03*aP.w)*(1.+z*.035),-z); gl_Position=projectionMatrix*viewMatrix*vec4(p+cameraPosition,1.); vQ=position.xy*2.; vC=mix(uA,uB,aP.w)*uLuce*(.3+aP.z)*smoothstep(1.,7.,z)*smoothstep(110.,45.,z); }`,
      fragmentShader: 'varying vec3 vC; varying vec2 vQ; void main(){ float a=(1.-abs(vQ.x))*(1.-vQ.y*vQ.y); gl_FragColor=vec4(vC*a,1.); }' });
    const strisce = metti(new THREE.Mesh(gStr, mStr), 3);

    /* ---- oggetti di punti, per mondo ---- */
    function oggetti(elenco, c1, c2, { bal = 0, z = 0.55 } = {}) {
      const tot = elenco.reduce((n, o) => n + o.f.length, 0), P = new Float32Array(tot * 3), O = new Float32Array(tot * 4), Q = new Float32Array(tot * 4), L = new Float32Array(tot * 2); let i = 0;
      for (const o of elenco) for (const f of o.f) { P.set([f[0], f[1], f[2]], i * 3); L.set([f[3], f[4]], i * 2); O.set(o.o, i * 4); Q.set(o.r ?? [0, 0, 0, 0], i * 4); i++; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aO', new THREE.BufferAttribute(O, 4)); g.setAttribute('aR', new THREE.BufferAttribute(Q, 4)); g.setAttribute('aL', new THREE.BufferAttribute(L, 2));
      const m = new THREE.ShaderMaterial({ ...sommato, depthTest: true, uniforms: { ...U({ uH: 0, uT: 0, uBal: bal, uZ: z, uC1: c1, uC2: c2 }), uPx: px }, vertexShader: OGGETTI_V, fragmentShader: PUNTO_F });
      return metti(new THREE.Points(g, m), 6);
    }
    const k = tel ? 0.55 : 1, N = (n) => Math.round(n * k);
    const vA = volto(N(15000)), vB = vA.filter((_, i) => i % 5 === 0);
    const corona = Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * 6.2832 + 0.5; return { f: vB, o: [Math.cos(a) * 3.4, Math.sin(a) * 2.7, 0.24 + (i % 3) * 0.1, 1.05], r: [Math.sin(a) * 0.3, -Math.cos(a) * 0.6, 0, 0] }; });
    const oIo = oggetti([{ f: vA, o: [0, 0, 0.02, 1.9] }, ...corona], C(0.34, 0.2, 0.34), C(0.07, 0.1, 0.62));
    const mob = [sedia(N(3000)), letto(N(5000)), finestra(N(4200))];
    const oMem = oggetti([[1, -2.3, -0.8, 0, 1.5], [0, 2.4, 0.5, 0.08, 1.35], [2, -1.9, 1.7, 0.2, 1.5], [0, 1.2, -2.2, 0.3, 1.2], [2, 3, 1.5, 0.36, 1.5], [1, -2.6, -1.4, 0.46, 1.3], [0, -1.3, 2.1, 0.55, 1.2], [2, 2.2, -1.5, 0.62, 1.5]].map(([q, x, y, h, s], i) => ({ f: mob[q], o: [x, y, h, s], r: q === 2 ? [0, -x * 0.14, 0.12, 0.1] : [0.35, i * 1.3, 0.8 * (i % 2 ? 1 : -1), 1.1] })), C(0.75, 0.4, 0.13), C(0.4, 0.13, 0.03));
    const bal = balena(N(13000)), bal2 = bal.filter((_, i) => i % 5 === 0);
    const oRum = oggetti([{ f: bal, o: [0.2, 0.1, 0.02, 1.7], r: [0.35, 0.35, 0.1, -0.45] }, { f: bal2, o: [-3, 2, 0.4, 1.3], r: [0.1, 0.4, 0, -0.5] }, { f: bal2, o: [3, -1.6, 0.55, 1.1], r: [0.1, 0.9, 0, -0.3] }], C(0.11, 0.34, 0.45), C(0.015, 0.08, 0.45), { bal: 1, z: 1.1 });

    /* ---- sogno: luna, petali, città piegata ---- */
    const sogno = new THREE.Group(); scena.add(sogno);
    const mLuna = new THREE.ShaderMaterial({ transparent: true, uniforms: U({ uC: new THREE.Vector3(), uT: 0, uLuce: 1 }), vertexShader: 'varying vec3 vN; uniform vec3 uC; void main(){ vN=position; gl_Position=projectionMatrix*viewMatrix*vec4(position*1.75+uC+cameraPosition,1.); }',
      fragmentShader: `${RUM} varying vec3 vN; uniform float uT,uLuce; void main(){ vec3 n=normalize(vN); float a=uT*.12; n.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*n.xz; float m=fb(n*2.2+3.), c=0.; for(int i=0;i<2;i++){ float s=3.5+float(i)*5.; vec3 q=n*s, id=floor(q); vec3 o=vec3(h31(id),h31(id+7.),h31(id+13.))*.5+.25; float d=length(fract(q)-o); c+=smoothstep(.34,.27,d)*-.18+exp(-pow((d-.31)*18.,2.))*.25; }
        vec3 N=normalize(vN); float l=max(0.,dot(N,normalize(vec3(-.45,.4,.8)))); vec3 col=mix(vec3(.42,.42,.6),vec3(1.05,.98,.9),smoothstep(.38,.62,m)+c); gl_FragColor=vec4(col*(l*1.15+.03)*uLuce+vec3(.35,.3,.9)*pow(1.-max(0.,N.z),3.)*.5,1.); }` });
    const luna = metti(new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), mLuna), 4, sogno);
    const nCit = tel ? 420 : 800, gCit = new THREE.InstancedBufferGeometry(); { const b = new THREE.BoxGeometry(1, 1, 1); gCit.setIndex(b.index); for (const n of ['position', 'normal', 'uv']) gCit.setAttribute(n, b.getAttribute(n)); gCit.instanceCount = nCit; }
    ist(gCit, 'aP', nCit, 4, (i) => [(Math.floor(R() * 22) / 22) * 6.2832, (i + R()) / nCit, 1.5 + 6.5 * R() ** 2.2, R()]);
    const mCit = new THREE.ShaderMaterial({ transparent: true, uniforms: U({ uS: 0, uL: 150, uLuce: 1 }), vertexShader: `
      attribute vec4 aP; uniform float uS,uL; varying vec2 vU; varying float vZ,vH,vY; varying vec3 vNo;
      void main(){ float z=(uS-1.-aP.y)*uL; vec3 b=position; float al=aP.z; vec2 di=vec2(1.7,1.7+aP.w*2.); vec2 c=vec2(cos(aP.x),sin(aP.x)), t=vec2(-c.y,c.x);
        float zz=z+b.z*di.y; vec2 p=c*(12.-(b.y+.5)*al)+t*b.x*di.x; p+=vec2(.0035,.0060)*zz*zz*.55; vec3 P=vec3(p,-zz);
        vU=abs(normal.y)>.5?vec2(b.x*di.x,b.z*di.y):abs(normal.x)>.5?vec2(b.z*di.y,(b.y+.5)*al):vec2(b.x*di.x,(b.y+.5)*al); vNo=normal; vZ=zz; vH=aP.w; vY=b.y+.5; gl_Position=projectionMatrix*viewMatrix*vec4(P+cameraPosition,1.); if(aP.y>uS-1.+.02) gl_Position=vec4(2.,2.,2.,1.); }`,
      fragmentShader: `${RUM} varying vec2 vU; varying float vZ,vH,vY; varying vec3 vNo; uniform float uLuce; void main(){ vec2 q=vU*vec2(3.2,3.6); vec2 i=floor(q), f=fract(q); float h=h21(i+vH*91.); float w=step(.18,f.x)*step(f.x,.82)*step(.2,f.y)*step(f.y,.75)*step(.52,h)*(1.-step(.5,abs(vNo.y)));
        vec3 base=mix(vec3(.02,.02,.09),vec3(.2,.09,.34),vY)*(.5+.6*abs(vNo.x)); base+=vec3(.9,.3,.6)*smoothstep(.93,1.,vY)*.7; vec3 l=mix(vec3(1.7,.95,.35),vec3(.4,.9,1.6),step(.86,h)); base+=l*w*(.5+.8*h); float n=1.-exp(-vZ*.013); gl_FragColor=vec4(mix(base,vec3(.10,.055,.22),n)*uLuce,smoothstep(165.,95.,vZ)); }` });
    const citta = metti(new THREE.Mesh(gCit, mCit), 3, sogno);
    const nPet = tel ? 160 : 320, gPet = quad(nPet); ist(gPet, 'aP', nPet, 4, () => { const a = R() * 6.2832, r = 0.7 + 3.2 * Math.sqrt(R()); return [Math.cos(a) * r, Math.sin(a) * r, R() * 0.95, R()]; });
    const mPet = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: U({ uH: 0, uT: 0 }), vertexShader: `
      attribute vec4 aP; uniform float uH,uT; varying vec2 vQ; varying float vL,vA; void main(){ float h=uH-aP.z; float z=.5*exp(4.6*max(h,0.)); vec3 b=position*vec3(.3,.42,1.)*(.6+.8*aP.w); b.z+=.35*(position.x*position.x+position.y*position.y)*.7;
        float a=aP.w*40.+uT*(1.+aP.w*1.6), c=cos(a), s=sin(a); vec3 n=vec3(0.,0.,1.); b.yz=mat2(c,s,-s,c)*b.yz; n.yz=mat2(c,s,-s,c)*n.yz; a=a*.7+aP.w*9.; c=cos(a); s=sin(a); b.xy=mat2(c,s,-s,c)*b.xy; vQ=position.xy*2.; vL=abs(n.z); vA=step(0.,h)*smoothstep(.5,1.4,z)*smoothstep(60.,25.,z);
        gl_Position=vA<=0.?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(b+vec3(aP.xy,-z)+cameraPosition,1.); }`,
      fragmentShader: 'varying vec2 vQ; varying float vL,vA; void main(){ vec2 q=vQ; float w=.78*sqrt(max(0.,1.-q.y*q.y))*(.62+.38*q.y); float a=smoothstep(w,w-.09,abs(q.x))*step(abs(q.y),.99); if(a*vA<.02) discard; vec3 c=mix(vec3(.75,.07,.28),vec3(1.25,.62,.78),q.y*.5+.5); c*=.35+.85*vL; c+=vec3(.6,.1,.2)*exp(-abs(q.x)*16.)*.3; gl_FragColor=vec4(c,a*vA); }' });
    const petali = metti(new THREE.Mesh(gPet, mPet), 5, sogno);

    /* ---- parole ---- */
    const tela = document.createElement('canvas'); tela.width = 1024; tela.height = 1024;
    try { await document.fonts.load('800 80px Anybody'); } catch { /* resta il carattere di sistema */ }
    { const x = tela.getContext('2d'); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; PAROLE.forEach((w, i) => { let c = 100; do { x.font = `800 ${c}px Anybody, sans-serif`; c -= 4; } while (x.measureText(w).width > 480); x.fillText(w, (i % 2) * 512 + 256, Math.floor(i / 2) * 128 + 64); }); }
    const tParole = new THREE.CanvasTexture(tela); tParole.generateMipmaps = true; tParole.minFilter = THREE.LinearMipmapLinearFilter; tParole.anisotropy = 4;
    const nPar = tel ? 60 : 100, gPar = quad(nPar); ist(gPar, 'aP', nPar, 4, (i) => { const a = R() * 6.2832, r = 1.5 + 2.6 * Math.sqrt(R()); return [Math.cos(a) * r, Math.sin(a) * r * 0.85, (i / nPar) * 0.98, i % PAROLE.length + R() * 0.99]; });
    const mPar = new THREE.ShaderMaterial({ ...sommato, uniforms: U({ uH: 0, uTx: tParole }), vertexShader: `
      attribute vec4 aP; uniform float uH; varying vec2 vU; varying vec3 vC; void main(){ float h=uH-aP.z, z=.6*exp(4.6*max(h,0.)); float i=floor(aP.w), r=fract(aP.w); float s=.6+1.1*r; vec3 p=vec3(aP.xy+position.xy*vec2(4.,1.)*.5*s,-z);
        vec2 c=vec2(mod(i,2.),floor(i*.5)); vU=vec2((c.x+position.x+.5)*.5,1.-(c.y+.5-position.y)/8.); float a=step(0.,h)*smoothstep(.6,2.,z)*smoothstep(70.,30.,z); vC=(r<.3?vec3(1.6,1.7,1.8):r<.55?vec3(.1,1.3,1.7):r<.8?vec3(1.7,.12,.8):vec3(1.7,1.3,.1))*a*.6; gl_Position=a<=0.?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p+cameraPosition,1.); }`,
      fragmentShader: 'uniform sampler2D uTx; varying vec2 vU; varying vec3 vC; void main(){ gl_FragColor=vec4(vC*texture2D(uTx,vU).a,1.); }' });
    const parole = metti(new THREE.Mesh(gPar, mPar), 5);

    /* ---- l'occhio e il volto (l'occhio destro di chi guarda è nell'origine) ---- */
    const zO = rilievo(OCCHI.x, OCCHI.y), persona = new THREE.Group(); scena.add(persona);
    const mOcc = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: 'varying vec2 vE; void main(){ vE=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: OCCHIO_F, uniforms: U({ uBuco: 1, uT: 0, uApri: 1, uLuce: 1, uPupilla: 0.16 }) });
    const gOcc = new THREE.PlaneGeometry(4, 4);
    const occhi = [0, -2 * OCCHI.x].map((x) => { const m = metti(new THREE.Mesh(gOcc, mOcc), -5, persona); m.scale.setScalar(OCCHI.mezzo); m.position.x = x; return m; });
    const nV = tel ? 26000 : 52000, fV = volto(nV, { occhi: false, polvere: 0.6 }), gV = new THREE.BufferGeometry();
    { const n = fV.length, P = new Float32Array(n * 3), L = new Float32Array(n * 3); fV.forEach((f, i) => { P.set([f[0] - OCCHI.x, f[1] - OCCHI.y, f[2] - zO], i * 3); L.set([f[3], f[4], R()], i * 3); }); gV.setAttribute('position', new THREE.BufferAttribute(P, 3)); gV.setAttribute('aL', new THREE.BufferAttribute(L, 3)); }
    const mV = new THREE.ShaderMaterial({ ...sommato, uniforms: { ...U({ uT: 0, uLuce: 1 }), uPx: px }, vertexShader: `
      attribute vec3 aL; uniform float uT,uPx,uLuce; varying vec3 vC; varying float vA; void main(){ vec3 p=position; float w=aL.z*6.28; p+=.0045*vec3(sin(uT*.9+w*3.),cos(uT*.8+w*5.),sin(uT*.7+w*7.)); vec4 q=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; float d=max(.01,-q.z), g=uPx*.0125*(.5+aL.z*.8)/d; gl_PointSize=clamp(g,1.,5.);
        vA=min(1.,g*g+.05)*uLuce*smoothstep(.02,.3,d); vC=mix(vec3(1.45,.8,.42),vec3(.35,.5,1.6),aL.y)*aL.x*(.75+.35*sin(uT*1.1+w*9.)); }`, fragmentShader: PUNTO_F });
    const visoP = metti(new THREE.Points(gV, mV), 6, persona);

    /* ---- la galassia delle menti ---- */
    const RG = 1650, NOI = new THREE.Vector3(-RG * 0.4, -RG * 0.33, 0);   // dove siamo, nel piano della galassia
    const nG = tel ? 58000 : 100000, P = new Float32Array(nG * 3), A = new Float32Array(nG * 4), g = () => (R() + R() + R() + R() - 2) * 0.87;
    const giraX = (v, a) => { const c = Math.cos(a), s = Math.sin(a), y = v[1] * c - v[2] * s; v[2] = v[1] * s + v[2] * c; v[1] = y; return v; };
    const INCL = -1.02, noi = giraX([NOI.x, NOI.y, 0], INCL), centro = new THREE.Vector3(-noi[0], -noi[1], -noi[2]);
    const nVic = Math.round(nG * 0.035), nAlo = Math.round(nG * 0.06), nLon = Math.round(nG * 0.06), lon = [];
    for (let i = 0; i < nG; i++) {
      let v, tono = R();
      if (i < nVic) { const r = 10 * Math.pow(70, Math.pow(R(), 0.5)), u = R() * 2 - 1, f = R() * 6.2832, q = Math.sqrt(1 - u * u); v = [r * q * Math.cos(f), r * q * Math.sin(f), r * u * 0.8]; tono = 0.15 + 0.7 * R(); }
      else if (i >= nG - nLon) {   // altre galassie, lontanissime
        const j = i % 26, a = j * 2.39996, q = Math.sqrt((j + 0.5) / 26), rr = (0.12 + 0.2 * ((j * 7) % 5) / 5) * RG * R(), f = Math.log(rr / RG + 0.02) * 2.4 + (R() < 0.5 ? 0 : 3.1416) + g() * 0.5;
        v = giraX([rr * Math.cos(f), rr * Math.sin(f), g() * 25], j * 1.7); v[0] += Math.cos(a) * q * 11000 + centro.x; v[1] += Math.sin(a) * q * 7000 + centro.y; v[2] += -4500 - ((j * 13) % 7) * 800; tono = lim(((j * 5) % 11) / 11 + g() * 0.1);
      } else if (i >= nG - nLon - nAlo) { const r = RG * (1.1 + 3.4 * R()), u = R() * 2 - 1, f = R() * 6.2832, q = Math.sqrt(1 - u * u); v = [r * q * Math.cos(f) * 1.6 + centro.x, r * q * Math.sin(f) + centro.y, -Math.abs(r * u) + centro.z]; }
      else {
        const c = R(); let x, y, z, r;
        if (c < 0.1) { r = RG * 0.26 * Math.pow(R(), 0.8); const u = R() * 2 - 1, f = R() * 6.2832, q = Math.sqrt(1 - u * u); x = r * q * Math.cos(f); y = r * q * Math.sin(f); z = r * u * 0.62; tono = 0.02 + R() * 0.2; }
        else { r = RG * (0.1 + 1.12 * Math.pow(R(), 0.72)); const br = Math.floor(R() * 4), disp = c < 0.8 ? g() * (0.16 + 0.2 * R()) : R() * 6.2832; const f = br * 1.5708 * 1 + (br % 2) * 0.12 + Math.log(r / RG + 0.03) * 2.35 + disp; x = r * Math.cos(f); y = r * Math.sin(f); z = g() * RG * 0.035 * (1.25 - 0.6 * r / RG); tono = lim(0.18 + 0.55 * (r / RG) + g() * 0.5); }
        v = giraX([x, y, z], INCL); v[0] -= noi[0]; v[1] -= noi[1]; v[2] -= noi[2];
      }
      P.set(v, i * 3); const gr = R(); A.set([tono, 0.9 + 1.7 * gr * gr + (gr > 0.985 ? 5 * R() + 2 : 0), R() * 6.2832, 0.35 + 1.5 * R()], i * 4); lon.push(i);
    }
    const gG = new THREE.BufferGeometry(); gG.setAttribute('position', new THREE.BufferAttribute(P, 3)); gG.setAttribute('aA', new THREE.BufferAttribute(A, 4));
    const comune = U({ uT: 0, uLuce: 1, uM: new THREE.Vector2(), uAsp: 1, uOnda: 99, uOM: new THREE.Vector2(), uAcc: 1 });
    const TAV = `vec3 tav(float t){ vec3 a=vec3(1.5,.82,.38),b=vec3(1.4,.3,.42),c=vec3(.62,.36,1.5),d=vec3(.16,.72,1.4); return t<.33?mix(a,b,t*3.):t<.66?mix(b,c,t*3.-1.):mix(c,d,min(1.,t*3.-2.)); }
      uniform vec2 uM,uOM; uniform float uAsp,uOnda,uAcc; float vicino(vec4 g){ vec2 n=g.xy/max(.001,g.w); vec2 a=(n-uM)*vec2(uAsp,1.), b=(n-uOM)*vec2(uAsp,1.); float o=length(b)-uOnda*1.1; return exp(-dot(a,a)*22.)*uAcc+exp(-o*o*90.)*exp(-uOnda*1.3)*1.1; }`;
    const mG = new THREE.ShaderMaterial({ ...sommato, uniforms: { ...comune, uLont: { value: 0 }, uPx: px }, vertexShader: `
      attribute vec4 aA; uniform float uT,uPx,uLuce,uLont; varying vec3 vC; varying float vA,vS; ${TAV}
      void main(){ vec4 q=viewMatrix*vec4(position,1.); vec4 g=projectionMatrix*q; gl_Position=g; float d=max(1.,-q.z); float v=vicino(g); float b=pow(.5+.5*sin(uT*aA.w+aA.z),3.);
        float s=uPx/720.*(aA.y*(.85+.3*b)+min(16.,60./d*(1.+aA.y)))*(1.+v*.8); gl_PointSize=clamp(s,1.,26.); vS=s; vA=uLuce*(position.z<-3000.?uLont:1.)*smoothstep(2.,14.,d)*min(1.,s*s*.6+.12);
        vC=tav(aA.x)*(.24+.85*b)*(1.+v*1.5)+vec3(1.,.8,.6)*v*.22; }`,
      fragmentShader: `varying vec3 vC; varying float vA,vS; void main(){ float r=length(gl_PointCoord-.5)*2.; float lume=smoothstep(1.,0.,r); lume*=lume; float pup=smoothstep(.2,.3,r)*smoothstep(.62,.42,r)*1.5+exp(-r*4.)*.0+smoothstep(1.,.4,r)*.22; float k=smoothstep(5.,8.,vS); pup*=mix(1.,.8+.2*sin(atan(gl_PointCoord.y-.5,gl_PointCoord.x-.5)*17.),smoothstep(10.,16.,vS)); gl_FragColor=vec4(vC*vA*mix(lume*1.3,pup,k),1.); }` });
    const menti = metti(new THREE.Points(gG, mG), 4);

    /* gas della galassia */
    const mGas = new THREE.ShaderMaterial({ ...sommato, side: THREE.DoubleSide, uniforms: U({ uLuce: 1, uT: 0 }), vertexShader: 'varying vec2 vQ; void main(){ vQ=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `${RUM} varying vec2 vQ; uniform float uLuce,uT; void main(){ vec2 q=vQ; float r=length(q); if(r>1.35) discard; float a=atan(q.y,q.x); float n=fb(vec3(q*3.2,uT*.012)), m=fb(vec3(q*8.+n*2.,3.)); float br=.5+.5*cos(4.*(a-log(r+.03)*2.35)+(n-.5)*3.2); br*=br;
        float e=exp(-r*2.5)*smoothstep(1.3,.7,r); float pol=smoothstep(.62,.4,abs(m-.5)*2.+.2*br); vec3 c=mix(vec3(1.1,.5,.2),vec3(.55,.12,.5),smoothstep(.08,.5,r)); c=mix(c,vec3(.07,.16,.6),smoothstep(.4,1.,r));
        c=c*e*(.1+br*.95)*(.35+1.3*n)*mix(.4,1.15,m)+vec3(1.3,.72,.34)*exp(-r*r*70.)*.55+vec3(.9,.36,.2)*exp(-r*8.)*.3; gl_FragColor=vec4(c*uLuce*.62,1.); }` });
    const gas = metti(new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.8), mGas), 3); gas.scale.setScalar(RG); gas.position.copy(centro); gas.rotation.x = INCL;

    /* altri volti, vicini a questo */
    const nAlt = tel ? 26 : 44, base = fV.filter((_, i) => i % Math.ceil(fV.length / (tel ? 520 : 1300)) === 0), PA = new Float32Array(nAlt * base.length * 3), LA = new Float32Array(nAlt * base.length * 3);
    for (let j = 0, i = 0; j < nAlt; j++) {
      const a = j * 2.39996 + 0.6, r = 3.1 * Math.pow(15, (j + 1) / nAlt), cx = Math.cos(a) * r, cy = Math.sin(a) * r * 0.85 - 0.2, cz = -R() * r * 0.7, gy = (R() - 0.5) * 1.1, c = Math.cos(gy), s = Math.sin(gy), sc = 0.85 + 0.3 * R(), t = R();
      for (const f of base) { const x = f[0] * sc, y = f[1] * sc * 1.02, z = f[2] * sc; PA.set([cx + x * c + z * s, cy + y, cz - x * s + z * c], i * 3); LA.set([f[3], t, j + f[4] * 0.5], i * 3); i++; }
    }
    const gA = new THREE.BufferGeometry(); gA.setAttribute('position', new THREE.BufferAttribute(PA, 3)); gA.setAttribute('aL', new THREE.BufferAttribute(LA, 3));
    const mA = new THREE.ShaderMaterial({ ...sommato, uniforms: { ...comune, uLuce: { value: 1 }, uPx: px }, vertexShader: `
      attribute vec3 aL; uniform float uT,uPx,uLuce; varying vec3 vC; varying float vA; ${TAV} void main(){ vec4 q=viewMatrix*vec4(position,1.); vec4 g=projectionMatrix*q; gl_Position=g; float d=max(.1,-q.z), s=uPx*.03/d; gl_PointSize=clamp(s,1.,5.); vA=uLuce*min(1.,s*s*.8+.03)*smoothstep(.6,2.5,d); vC=tav(aL.y)*aL.x*(.6+.45*sin(uT*(.6+fract(aL.y*7.))+floor(aL.z)*2.))*(1.+vicino(g)*2.); }`, fragmentShader: PUNTO_F });
    const altri = metti(new THREE.Points(gA, mA), 5);

    /* fili: si tendono da una mente all'altra e quasi mai arrivano */
    const nF = tel ? 230 : 400, SEG = 26, gF = new THREE.BufferGeometry();
    { const n = nF * (SEG + 1) * 2, a = new Float32Array(n * 3), b = new Float32Array(n * 3), c = new Float32Array(n * 3), d = new Float32Array(n * 4), idx = []; let i = 0;
      const pt = (j) => [P[j * 3], P[j * 3 + 1], P[j * 3 + 2]];
      for (let f = 0; f < nF; f++) {
        const loc = f < nF * 0.16, da = loc ? Math.floor(R() * nVic) : nVic + Math.floor(R() * (nG - nVic - nAlo - nLon)), pa = f % 40 === 3 ? [0, 0, 0] : pt(da); let pb, d0, prove = 0; const min = loc ? 0.3 * Math.hypot(...pa) : 90, max = loc ? 1.3 * Math.hypot(...pa) + 15 : 520;
        do { pb = pt(loc ? Math.floor(R() * nVic) : nVic + Math.floor(R() * (nG - nVic - nAlo - nLon))); d0 = Math.hypot(pa[0] - pb[0], pa[1] - pb[1], pa[2] - pb[2]); } while ((d0 < min || d0 > max) && prove++ < 300);
        const arriva = R() < 0.05 ? 1 : 0.45 + 0.47 * R(), fase = R(), per = 9 + 12 * R(), to = A[da * 4], alt = R();
        for (let s = 0; s <= SEG; s++) for (const l of [-1, 1]) { a.set(pa, i * 3); b.set(pb, i * 3); c.set([s / SEG, l, to], i * 3); d.set([arriva, fase, per, alt], i * 4); if (s < SEG && l < 0) idx.push(i, i + 1, i + 2, i + 2, i + 1, i + 3); i++; }
      }
      gF.setAttribute('position', new THREE.BufferAttribute(a, 3)); gF.setAttribute('aB', new THREE.BufferAttribute(b, 3)); gF.setAttribute('aU', new THREE.BufferAttribute(c, 3)); gF.setAttribute('aT', new THREE.BufferAttribute(d, 4)); gF.setIndex(idx); }
    const mF = new THREE.ShaderMaterial({ ...sommato, side: THREE.DoubleSide, uniforms: { ...comune, uLuce: { value: 1 }, uPx: px }, vertexShader: `
      attribute vec3 aB,aU; attribute vec4 aT; uniform float uT,uPx,uLuce; varying vec3 vC; varying float vU,vT,vL,vK,vR; ${TAV}
      vec3 arco(float u){ vec3 m=(position+aB)*.5; float l=length(aB-position); m+=vec3(.15*(aT.w-.5),.55,.6)*l*(.25+.45*aT.w); return mix(mix(position,m,u),mix(m,aB,u),u); }
      void main(){ vec3 p=arco(aU.x), p2=arco(aU.x+.02); vec4 g=projectionMatrix*viewMatrix*vec4(p,1.), g2=projectionMatrix*viewMatrix*vec4(p2,1.); vec2 d=(g2.xy/g2.w-g.xy/g.w)*vec2(uAsp,1.); d/=length(d)+1e-6;
        float v=vicino(g); g.xy+=vec2(-d.y/uAsp,d.x)*aU.y*(1.7/uPx+.0011*(1.+v))*g.w; gl_Position=g; vU=aU.x; vL=aU.y;
        float c=fract(uT/aT.z+aT.y); vT=aT.x*(1.-pow(1.-min(1.,c/.32),2.4)); vK=smoothstep(0.,.04,c)*smoothstep(.52,.34,c); vR=step(.99,aT.x)*smoothstep(.28,.32,c)*smoothstep(.52,.36,c); vC=tav(aU.z)*(1.+v*2.)*uLuce; if(g.w<1.) gl_Position=vec4(2.,2.,2.,1.); }`,
      fragmentShader: 'varying vec3 vC; varying float vU,vT,vL,vK,vR; void main(){ float d=vT-vU; if(d<0.) discard; float a=(1.-abs(vL)); a*=.10+.8*exp(-d*16.)+vR*1.3; a*=smoothstep(0.,.05,vU); gl_FragColor=vec4((vC+vR*vec3(.8,.6,.4))*a*vK,1.); }' });
    const fili = metti(new THREE.Mesh(gF, mF), 5);

    /* questa mente: resta riconoscibile fra le altre */
    const gN = new THREE.BufferGeometry(); gN.setAttribute('position', new THREE.Float32BufferAttribute([-OCCHI.x, 0, 0], 3));
    const mN = new THREE.ShaderMaterial({ ...sommato, uniforms: { ...U({ uL: 0, uR: 0 }), uPx: px }, vertexShader: 'uniform float uPx,uR; void main(){ gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); gl_PointSize=uPx*.075*(1.+.25*uR); }', fragmentShader: 'uniform float uL,uR; void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4((vec3(1.8,1.4,1.)*smoothstep(.12,.03,r)*2.+vec3(1.3,.65,.3)*.028/(r*r+.03)*smoothstep(1.,.3,r))*uL*(.65+.45*uR),1.); }' });
    const lume = metti(new THREE.Points(gN, mN), 7);

    /* ---- stato proprio ---- */
    let vivo = false, chiesto = false, deriva = 0, pressione = 0, tuono = 0, velTun = 0, ultimaS = 0;
    const COL = [[C(1, 0.5, 0.25), C(0.5, 0.4, 1.4)], [C(0.9, 0.9, 1.5), C(1, 0.4, 0.9)], [C(0.3, 0.5, 1.4), C(1, 0.4, 0.7)], [C(1.5, 0.5, 0.2), C(1.4, 0.15, 0.2)], [C(1.6, 0.9, 0.3), C(1.2, 0.55, 0.15)], [C(0.1, 1.2, 1.5), C(1.5, 0.15, 0.7)], [C(1.4, 0.7, 0.2), C(0.15, 0.8, 0.9)]];
    const dom = document.getElementById('domanda'), mira = new THREE.Vector3(), nord = new THREE.Vector3(0, 1, 0), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion();
    /* l'ultima domanda sta in basso e non copre la galassia */
    const vesti = (si) => { dom.style.background = si ? 'none' : ''; dom.style.justifyContent = si ? 'flex-end' : ''; dom.style.pointerEvents = si ? 'none' : ''; for (const b of dom.querySelectorAll('button')) b.style.pointerEvents = si ? 'auto' : ''; };
    async function chiedi() {
      chiesto = true; motore.effetto('apparizione', 0.6);
      const r = motore.chiedi('', ['Cadi di nuovo']); vesti(true); const v = await r; vesti(false);
      if (v === 0 && vivo) motore.ricomincia();
    }
    const scritta = (t) => { motore.scrivi(t, { dove: 'centro', dura: 3.1 }); motore.effetto('apparizione', 0.8); };

    return {
      scena, camera,
      eventi: [
        { p: 0.02, fa() { motore.effetto('respiro', 0.7); } }, { p: 0.12, fa() { motore.effetto('respiro', 0.5); } },
        { p: 0.232, fa() { motore.effetto('sub', 1); motore.effetto('colpo', 0.8); } },
        ...[0, 1, 2, 3, 4, 5].map((i) => ({ p: 0.3 + i * 0.32 / 6, fa() { motore.effetto('passaggio', 0.6); } })),
        { p: 0.625, fa() { motore.effetto('respiro', 1); } }, { p: 0.7, fa() { motore.effetto('battito', 0.8); } },
        { p: 0.8, fa() { scritta('Una mente'); } }, { p: 0.87, fa() { scritta('Ce ne sono altre otto miliardi'); } },
      ],
      entra() { vivo = true; chiesto = false; deriva = 0; tuono = 99; },
      esci() { vivo = false; vesti(false); },
      distruggi() { vivo = false; vesti(false); tParole.dispose(); },
      aggiorna(s) {
        const { p, t, dt, calma } = s, o = s.post, asp = s.rapporto, vert = asp < 0.8, ve = lim((s.vel - 0.22) / 0.78);
        if (p < 0.97) { chiesto = false; deriva = 0; } else { deriva += dt; if (!chiesto && vivo && !s.premuto) chiedi(); }
        pressione += ((s.premuto ? 1 : 0) - pressione) * (1 - Math.exp(-dt * 1.6));
        tuono += dt; if (s.colpo) { tuono = 0; comune.uOM.value.set(s.mouseVero.x, s.mouseVero.y); }
        const resp = Math.sin(t * 1.15) * 0.5 + 0.5;

        /* fasi */
        const eB = (p - 0.222) / 0.078, boom = lim((eB - 0.13) / 0.87), giu = p < 0.31;
        const S = ((p - 0.3) / 0.32) * 6, iT = lim(Math.floor(S), -1, 5), inT = p > 0.272 && p < 0.7;
        const fT = lis(0.274, 0.302, p), D = distanza(p) * (1 + 0.1 * (1 - Math.exp(-deriva * 0.03))) * (vert ? 1 + 0.45 * lis(0.67, 0.72, p) : 1);
        const fuori = p > 0.602, oltre = lis(0.725, 0.8, p);
        fondo.visible = giu; polvere.visible = p < 0.235; materia.visible = boom > 0 && p < 0.33; tunnel.visible = inT;
        strisce.visible = p > 0.285 && p < 0.615; persona.visible = fuori && p < 0.86; visoP.visible = p > 0.652;
        menti.visible = p > 0.715; gas.visible = p > 0.775; altri.visible = p > 0.705 && p < 0.88; fili.visible = p > 0.765; lume.visible = p > 0.735;
        const h = (i) => S - i, sez = (i, extra = 0.62) => p < 0.612 && h(i) > -0.02 && h(i) < 1 + extra;
        oIo.visible = sez(0); sogno.visible = sez(1, 0.5); oMem.visible = sez(3); oRum.visible = parole.visible = sez(4);

        /* camera */
        let fov = 62;
        if (p < 0.31) {
          const arr = 1 - lis(0, 0.09, p); fov = 60 + 25 * lis(0.24, 0.3, p) + arr * 25;
          camera.near = 0.05; camera.far = 200; const m = calma ? 0.4 : 1;
          camera.position.set(s.mouse.x * 0.5 * m, s.mouse.y * 0.35 * m, 7.5 + arr * arr * 9); camera.up.copy(nord); camera.lookAt(0, 0, 0);
        } else if (!fuori) {
          const via = 1 - lis(0.555, 0.6, p); fov = 85 + 16 * ve; camera.near = 0.05; camera.far = 700; camera.position.set(0, 0, 0);
          const ond = calma ? 0 : 1; camera.rotation.set((s.mouse.y * 0.2 + Math.sin(t * 0.7) * 0.07 * ond) * via, (-s.mouse.x * 0.28 + Math.cos(t * 0.53) * 0.09 * ond) * via, Math.sin(S * 0.9) * 0.5 * via * ond, 'YXZ');
        } else {
          fov = 85 - 31 * lis(0.61, 0.7, p) + 6 * lis(0.8, 1, p) + 9 * ve; camera.near = Math.max(0.0005, D * 0.03); camera.far = D + 16000;
          const lato = lis(0.655, 0.71, p), al = lis(0.8, 0.95, p), gi = (calma ? 0.3 : 1);
          mira.set(-OCCHI.x * lato, (-OCCHI.y - (vert ? 0 : 0.02)) * lato, 0); if (al > 0) mira.lerp(centro, al * (vert ? 0.8 : 0.86));
          const ax = (s.mouse.x * 0.16 * lis(0.63, 0.7, p) + (calma ? 0 : Math.sin(t * 0.05) * 0.12 * al)) * gi, ay = (s.mouse.y * 0.1 * lis(0.63, 0.7, p)) * gi;
          camera.position.set(mira.x + Math.sin(ax) * D, mira.y + Math.sin(ay) * D, mira.z * al + Math.cos(ax) * Math.cos(ay) * D); camera.up.copy(nord); camera.lookAt(mira);
          if (!calma) camera.rotateZ(-0.28 * al + deriva * 0.004);
        }
        if (Math.abs(camera.fov - fov) > 0.01) camera.fov = fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
        const tan = Math.tan(fov * Math.PI / 360);

        /* fondo ed esplosione */
        if (giu) {
          const u = mFondo.uniforms, strizza = lis(-0.12, 0.12, eB); u.uAsp.value = asp; u.uT.value = t; u.uResp.value = resp;
          u.uPunto.value = (1 + pressione * 1.7 + 0.9 * (1 - lis(0, 0.05, p))) * (1 - 0.9 * strizza) * (1 + 0.25 * lis(0.1, 0.2, p)); u.uBoom.value = boom; u.uFuori.value = 1 - 0.75 * fT;
          const v = mPol.uniforms; v.uT.value = t; v.uAsp.value = asp; v.uCorsa.value = 24 * Math.pow(1 - lim(p / 0.11), 3) - p * 6; v.uRis.value = 0.93 * lis(0.196, 0.234, p) ** 2; v.uLuce.value = (0.8 + 0.5 * resp + pressione) * (1 - lis(0.225, 0.235, p)); v.uM.value.set(s.mouse.x, s.mouse.y); v.uMossa.value = s.mossa;
          if (boom > 0) { mEsp.uniforms.uB.value = boom; mEsp.uniforms.uLuce.value = lis(0, 0.08, boom) * (1 - 0.7 * fT); }
        }
        if (materia.visible && p > 0.31) mEsp.uniforms.uLuce.value = 0.3 * (1 - lis(0.31, 0.33, p));

        /* tunnel */
        if (inT) {
          const L = calma ? 60 : 150, u = mTunnel.uniforms; u.uAsp.value = asp; u.uTan.value = tan; u.uT.value = t; u.uS.value = S; u.uL.value = L; u.uAlfa.value = fT * (1 - lis(0.632, 0.668, p));
          u.uPup.value = fuori ? (0.16 * OCCHI.mezzo) / D : 99; u.uR.value.setFromMatrix4(camera.matrixWorld);
          velTun += ((dt > 0 ? lim((S - ultimaS) / dt / 0.32, 0, 3.4) : 1) - velTun) * 0.1; ultimaS = S;
          const c = COL[iT + 1], x = mStr.uniforms; x.uD.value = S * L; x.uLung.value = (calma ? 3 : 7) + 9 * velTun * (calma ? 0.2 : 1); x.uA.value.lerp(c[0], 0.08); x.uB.value.lerp(c[1], 0.08); x.uLuce.value = 0.75 * fT * (1 - lis(0.59, 0.615, p)) * (calma ? 0.4 : 1);
          const gir = calma ? 0.3 : 1;
          for (const [q, i] of [[oIo, 0], [oMem, 3], [oRum, 4]]) if (q.visible) { q.material.uniforms.uH.value = h(i); q.material.uniforms.uT.value = t; }
          if (parole.visible) mPar.uniforms.uH.value = h(4);
          if (sogno.visible) { const e = h(1), z = 1.7 * Math.exp(3.4 * Math.max(0, e - 0.04)); luna.visible = e > 0.02; mLuna.uniforms.uC.value.set(-0.5, 0.45, -z - 1.2); mLuna.uniforms.uT.value = t * gir; mLuna.uniforms.uLuce.value = lis(0.02, 0.16, e); mCit.uniforms.uS.value = S; mCit.uniforms.uL.value = L; mPet.uniforms.uH.value = e; mPet.uniforms.uT.value = t * gir; }
        }

        /* occhio, volto */
        if (persona.visible) {
          const u = mOcc.uniforms, batte = 1 - 0.97 * Math.max(0, 1 - Math.abs((p - 0.722) / 0.0045)); u.uT.value = t; u.uBuco.value = 1 - lis(0.655, 0.67, p); u.uApri.value = p > 0.69 ? batte : 1; u.uLuce.value = 1.05 - 0.35 * lis(0.67, 0.72, p) - 0.7 * lis(0.74, 0.8, p);
          occhi[1].visible = p > 0.655; mV.uniforms.uT.value = t; mV.uniforms.uLuce.value = lis(0.652, 0.676, p) * (1 - 0.3 * lis(0.7, 0.72, p)) * (1 - lis(0.82, 0.86, p));
        }
        /* galassia */
        if (p > 0.7) {
          comune.uT.value = t; comune.uAsp.value = asp; comune.uM.value.set(s.mouse.x, s.mouse.y); comune.uOnda.value = calma ? 99 : tuono; comune.uLuce.value = lis(0.715, 0.775, p) * (vert ? 1 - 0.5 * lis(0.83, 0.95, p) : 1); comune.uAcc.value = lis(0.76, 0.82, p); mG.uniforms.uLont.value = lis(0.87, 0.95, p);
          mA.uniforms.uLuce.value = lis(0.705, 0.735, p) * (1 - lis(0.83, 0.88, p)); mF.uniforms.uLuce.value = lis(0.765, 0.82, p); mGas.uniforms.uLuce.value = lis(0.775, 0.93, p) * (vert ? 0.65 : 1); mGas.uniforms.uT.value = t;
          mN.uniforms.uL.value = lis(0.735, 0.79, p); mN.uniforms.uR.value = resp;
        }

        /* effetti */
        const tt = p > 0.29 && p < 0.61 ? lis(0.29, 0.32, p) * (1 - lis(0.585, 0.61, p)) : 0;
        o.grana = 0.025 + 0.02 * tt; o.vignetta = 0.3 - 0.15 * tt; o.soglia = p < 0.22 ? 0.5 : 0.75; o.bagliore = p < 0.22 ? 0.9 : 0.6 + 0.25 * oltre;
        o.scia = 0.5 * tt + 0.35 * lis(0.23, 0.26, p) * (1 - lis(0.29, 0.31, p)); o.sciaZoom = -0.022 * tt - 0.012 * ve * tt; o.sciaGiro = 0.004 * tt;
        o.aberrazione = 0.12 + (0.55 + 0.7 * ve) * tt; o.lente = -0.2 * tt * (0.4 + ve); o.saturazione = 1.05 + 0.1 * tt; o.contrasto = 1;
      },
    };
  },
};

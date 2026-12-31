/* La memoria: una casa d'infanzia di polvere e luce, e un piccolo esperimento sui falsi ricordi. */
import * as S from './memoria/stanze.js';
import { caso } from './memoria/cantiere.js';
import * as G from './memoria/shader.js';

const PAROLE = ['letto', 'notte', 'cuscino', 'stanchezza', 'coperta', 'sveglia', 'riposo', 'sogno', 'buio', 'sbadiglio'];
const RISPOSTE = ['coperta', 'sonno', 'bicicletta', 'sveglia'];
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sm = (a, b, v) => { const t = lim((v - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a + (b - a) * k;

/* dove si trova ogni stanza lungo la caduta */
const Z = { camera: 6, scale: 17, cucina: 63, cortile: 76, corridoio: 142, mare: 212 }, TRATTI = 6;
/* avanzamento -> strada percorsa */
const VIA = [[0, 0.6], [0.05, 5.2], [0.1, 9.6], [0.135, 14.2], [0.17, 20], [0.3, 53], [0.335, 61], [0.4, 67.6], [0.44, 73], [0.5, 96], [0.575, 124], [0.62, 137], [0.735, 208], [0.8, 213], [1, 216]];
const strada = (() => {   // cubica monotona
  const n = VIA.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((VIA[i + 1][1] - VIA[i][1]) / (VIA[i + 1][0] - VIA[i][0]));
  m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
  return (p) => { let i = 0; while (i < n - 2 && p > VIA[i + 1][0]) i++; const [a, y0] = VIA[i], [b, y1] = VIA[i + 1], h = b - a, t = lim((p - a) / h), t2 = t * t, t3 = t2 * t; return y0 * (2 * t3 - 3 * t2 + 1) + h * m[i] * (t3 - 2 * t2 + t) + y1 * (3 * t2 - 2 * t3) + h * m[i + 1] * (t3 - t2); };
})();
/* p, cielo alto, cielo basso, sole, y sole, alone, disco, nebbia, fuoco, forma */
const LUCI = [
  [0, [.010, .018, .07], [.02, .022, .075], [2.6, 1.6, .85], .06, .13, 0, .012, 6],
  [.05, [.012, .02, .075], [.018, .02, .07], [1.5, .9, .5], .05, .24, 0, .012, 5.5],
  [.1, [.012, .02, .075], [.018, .02, .07], [1.4, .85, .48], .05, .28, 0, .012, 5],
  [.14, [.010, .02, .08], [.02, .03, .11], [.6, .3, .13], 0, .13, 0, .03, 7],
  [.28, [.010, .02, .08], [.02, .03, .11], [.9, .48, .22], 0, .13, 0, .026, 7],
  [.36, [.012, .02, .075], [.018, .02, .07], [1.4, .82, .44], -.05, .24, 0, .012, 4.5],
  [.43, [.022, .05, .2], [.34, .14, .11], [1.15, .5, .22], .05, .3, .075, .008, 14],
  [.52, [.025, .05, .21], [.34, .13, .11], [1.25, .5, .2], .05, .32, .08, .008, 12],
  [.59, [.02, .035, .15], [.2, .09, .11], [1.4, .7, .34], .02, .3, 0, .014, 8],
  [.67, [.012, .022, .09], [.02, .025, .09], [1.7, 1.0, .62], -.01, .14, 0, .018, 7],
  [.74, [.025, .06, .23], [.42, .18, .15], [1.35, .6, .27], .075, .3, .095, .006, 13],
  [.85, [.015, .03, .14], [.24, .09, .1], [1.2, .42, .17], .04, .28, .09, .006, 16],
  [.91, [.005, .007, .035], [.01, .007, .03], [.4, .08, .025], 0, .25, 0, .0, 14],
  [1, [.005, .003, .016], [.01, .003, .016], [1.1, .07, .02], 0, .5, 0, .0, 8],
];

export default {
  durata: 72,
  async crea({ THREE, motore, stato }) {
    const tel = stato.telefono, quota = tel ? 0.42 : 1;
    const scena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1.6, 0.1, 400);
    cam.rotation.order = 'ZYX'; scena.add(cam);

    /* ---- geometrie ---- */
    const geo = {
      camera: await S.camera(THREE, 68000 * quota), scale: await S.scale(THREE, 70000 * quota), cucina: await S.cucina(THREE, 68000 * quota),
      cortile: await S.cortile(THREE, 76000 * quota), corridoio: await S.corridoio(THREE, 34000 * quota), mare: await S.mare(THREE, 64000 * quota),
    };

    /* ---- materiali: stesse uniformi comuni, poche proprie per ogni stanza ---- */
    const U = { uS: 0, uT: 0, uTor: 0, uPx: 400, uFuoco: 6, uSpinta: 0, uAltalena: 0, uFondo: 30, uRapporto: 1.6, uAccesa: 1, uCalma: 0, uNebbia: 0.01 };
    const comuni = Object.fromEntries(Object.entries(U).map(([k, v]) => [k, { value: v }]));
    Object.assign(comuni, { uCurva: { value: new THREE.Vector2() }, uMouse: { value: new THREE.Vector2(9, 9) }, uPerno: { value: new THREE.Vector3(...S.PERNO) }, uAlto: { value: new THREE.Vector3() }, uBasso: { value: new THREE.Vector3() }, uSole: { value: new THREE.Vector3() }, uLume: { value: new THREE.Vector4(0, 0.3, 0, 0) } });
    const misura = (r) => { const b = r.getRenderTarget(); comuni.uPx.value = (b ? b.viewport.w : stato.h) * 0.5 * cam.projectionMatrix.elements[5]; };
    const stanze = [];
    const appendi = (nome, o) => {
      const g = geo[nome], proprie = { uForma: { value: o.forma ?? 20 }, uDis: { value: 0 }, uSciolta: { value: o.sciolta ?? 1 }, uGrana: { value: 1 }, uScala: { value: 1 }, uCol: { value: 0 }, uOgg: { value: new Float32Array(24) } };
      const crea = (sfoca) => { const m = new THREE.ShaderMaterial({ vertexShader: G.CASA_VERT, fragmentShader: G.CASA_FRAG, uniforms: { ...comuni, ...proprie }, defines: sfoca ? { SFOCATI: 1 } : {}, transparent: sfoca, depthWrite: !sfoca, blending: sfoca ? THREE.CustomBlending : THREE.NoBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
        const n = new THREE.Points(g, m); n.frustumCulled = false; n.matrixAutoUpdate = false; n.renderOrder = sfoca ? 5 : 1; scena.add(n); return n; };
      const st = { nome, g, u: proprie, ...o, netti: crea(false), sfocati: o.copia ? null : crea(true), meta: new Float32Array(24), tocco: new Float32Array(24), quota: 1, M: new THREE.Matrix4() };
      const conta = (q) => Math.max(1, Math.floor(g.userData.n * q));
      st.netti.onBeforeRender = () => { g.setDrawRange(0, conta(st.quota)); };
      if (st.sfocati) st.sfocati.onBeforeRender = () => { g.setDrawRange(0, conta(st.quota * 0.24)); };
      stanze.push(st); return st;
    };
    const e = new THREE.Euler(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), sc = new THREE.Vector3(), m4 = new THREE.Matrix4(), m5 = new THREE.Matrix4();
    /* matrice con rotazione attorno al centro della stanza (cz verso l'interno) */
    const posa = (st, x, y, s, rx, ry, rz, k, cz = 0) => { st.M.compose(v3.set(x, y, -s - cz * k), q4.setFromEuler(e.set(rx, ry, rz, 'ZXY')), sc.set(k, k, k)); if (cz) st.M.multiply(m4.makeTranslation(0, 0, cz)); st.u.uScala.value = k; };

    /* stanze attraversate */
    appendi('camera', { da: -1, a: 16, forma: 11, fai(st, p, s) { posa(st, 0, 0, Z.camera, 0, 0, 0, 1); st.quota = 1; st.u.uDis.value = 0; } });
    appendi('scale', { da: 5, a: 58, forma: 32, fai(st, p, s, t) { posa(st, 0, 0, Z.scale, 0, 0, 0, 1); st.quota = s < 12 ? 0.35 : mix(1, 0.3, sm(44, 54, s)); } });
    appendi('cucina', { da: 36, a: 73, forma: 24, fai(st, p, s, t, calma) { const D = Z.cucina - s, k = calma ? 0 : 1; posa(st, 0, 0, Z.cucina, k * 0.55 * sm(5, 22, D), 0, k * Math.PI * sm(4, 24, D), 1, 4); st.quota = mix(1, 0.2, sm(9, 16, D)); } });
    appendi('cortile', { da: 60, a: 144, forma: 46, fai(st, p, s) { posa(st, 0, 0, Z.cortile, 0, 0, 0, 1); st.quota = s < 68 ? 0.3 : mix(1, 0.4, sm(124, 134, s)); } });
    for (let i = 0; i < TRATTI; i++) { const z = Z.corridoio + i * S.TRATTO, st = appendi('corridoio', { da: 118 + i * 3, a: z + S.TRATTO + 1, forma: 44, fai(st, p, s) { posa(st, 0, 0, z, 0, 0, 0, 1); const D = z - s; st.quota = D < 5 ? 1 : D < 17 ? 0.6 : D < 30 ? 0.3 : 0.16; } }); for (let j = 1; j < 14; j++) if (i && (i * 7 + j * 3) % 5 < 2) st.meta[j] = st.u.uOgg.value[j] = 1; }
    appendi('mare', { da: 182, a: 999, forma: 200, fai(st, p, s) { posa(st, 0, 0, Z.mare, 0, 0, 0, 1); st.quota = s < 196 ? 0.4 : mix(1, 0.42, sm(0.75, 0.82, p)); st.u.uCol.value = sm(0.85, 0.97, p); st.u.uForma.value = 220; } });
    /* copie appese nel vuoto: capovolte, di traverso, una dentro l'altra */
    const copia = (nome, da, a, q, x, y, z, rx, ry, rz, k, forma, gira = 0.03) => appendi(nome, { copia: true, sciolta: 0.4, da, a, forma, fai(st, p, s, t, calma) { posa(st, x, y, z, rx, ry + (calma ? 0 : Math.sin(t * 0.13 + x) * 0.12), rz + (calma ? 0 : t * gira), k, 3.5); st.quota = q; } });
    copia('camera', 14, 42, 0.14, 9, 5, 34, 0.3, -0.6, 2.7, 1, 30); copia('cucina', 14, 34, 0.14, -10, -4, 28, -0.2, 0.7, 1.9, 1, 30, -0.03);
    copia('cucina', 26, 56, 0.15, 10, -5, 47, 0.2, -0.5, 3.6, 1.1, 30); copia('camera', 28, 60, 0.14, -10, 5, 51, 0.2, 0.7, 4.2, 1.1, 30, -0.03);
    const enorme = appendi('camera', { copia: true, sciolta: 0, da: 66, a: 130, forma: 200, fai(st, p, s, t) { posa(st, 0, 30, 100, 0.0, 0, Math.PI, 7.5, 3.5); st.quota = 0.42; st.u.uDis.value = 1 - 0.88 * sm(70, 88, s) * (1 - sm(112, 130, s)) - 0.12; } });
    /* il gorgo: ogni stanza torna, orbita, si sfila */
    const orbita = (nome, x, y, rx, ry, rz, k, q, cz, giu = 0) => appendi(nome, { copia: true, sciolta: 0, gorgo: true, da: 211, a: 999, forma: 400, fai(st, p, s, t, calma) {
      const g = sm(0.78, 0.96, p) * 1.1, a = calma ? 0 : g, c = Math.cos(a), n = Math.sin(a), f = comuni.uFondo.value; posa(st, x * c - y * n, x * n + y * c, s + f - 4, rx, ry, rz + a * 1.4 + (calma ? 0 : 0.05 * Math.sin(t * 0.3 + x)), k, cz); st.quota = q * 0.62; st.u.uDis.value = 1 - sm(0.755 + giu, 0.85, p); st.u.uCol.value = sm(0.86, 1.03, p); } });
    orbita('camera', -12.5, 6.5, 0.15, 0.5, 0.5, 1.9, 0.36, 3.5); orbita('cucina', 13, 5.5, -0.2, -0.5, 2.6, 1.8, 0.36, 4, 0.02); orbita('scale', 0, 14, 0.55, 0.35, 0.2, 0.62, 0.3, 20, 0.01); orbita('corridoio', -13, -5.5, 0.3, 1.1, -0.4, 1.5, 0.42, 6, 0.03); orbita('cortile', 11, -9, 0.2, -0.3, 0.3, 0.42, 0.26, 45, 0.02);

    /* ---- fondo ---- */
    const piano = new THREE.BufferGeometry(); piano.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    const uInv = { value: new THREE.Matrix4() }, uGiro = { value: new THREE.Matrix3() };
    const fondo = new THREE.Mesh(piano, new THREE.ShaderMaterial({ vertexShader: G.FONDO_VERT, fragmentShader: G.FONDO_FRAG, uniforms: { ...comuni, uInv, uGiro }, depthTest: false, depthWrite: false }));
    fondo.frustumCulled = false; fondo.renderOrder = -10; fondo.onBeforeRender = (r) => { misura(r); }; scena.add(fondo);

    /* ---- polvere ---- */
    const NP = tel ? 5000 : 11000, rn = caso(5), cp = new Float32Array(NP * 4).map(() => rn()), gp = new THREE.BufferGeometry();
    gp.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NP * 3), 3)); gp.setAttribute('caso', new THREE.BufferAttribute(cp, 4));
    const uP = { uVort: { value: 0 }, uFlusso: { value: 0 }, uForza: { value: 0.5 }, uVelo: { value: 0 }, uTinta: { value: new THREE.Vector3(1.5, 0.85, 0.4) } };
    const somma = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
    const polvere = new THREE.Points(gp, new THREE.ShaderMaterial({ vertexShader: G.POLVERE_VERT, fragmentShader: G.POLVERE_FRAG, uniforms: { ...comuni, ...uP }, ...somma })); polvere.frustumCulled = false; polvere.renderOrder = 6; scena.add(polvere);

    /* ---- cuore rosso ---- */
    const uC = { uB: { value: 0 }, uForza: { value: 0 }, uT: comuni.uT }, cuore = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: G.CUORE_VERT, fragmentShader: G.CUORE_FRAG, uniforms: uC, ...somma, depthTest: false }));
    cuore.renderOrder = 7; cuore.frustumCulled = false; cuore.visible = false; scena.add(cuore);

    /* ---- parole ---- */
    try { await document.fonts.load('800 200px Anybody', 'abc'); } catch { /* resta il carattere di riserva */ }
    const tela = document.createElement('canvas'), ctx = tela.getContext('2d', { willReadFrequently: true }), CORPO = 180; tela.width = 1500; tela.height = 280;
    const parola = (testo, quanti) => {
      ctx.font = `800 ${CORPO}px Anybody, system-ui, sans-serif`; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 1500, 280); ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(testo, 20, 140);
      const w = Math.ceil(ctx.measureText(testo).width) + 40, d = ctx.getImageData(0, 0, Math.min(1500, w), 280).data, W = Math.min(1500, w), dentro = []; let su = 280, giu = 0;
      for (let y = 0; y < 280; y += 2) for (let x = 0; x < W; x += 2) if (d[(y * W + x) * 4] > 128) { dentro.push(x, y); su = Math.min(su, y); giu = Math.max(giu, y); }
      const n = quanti, P = new Float32Array(n * 3), M = new Float32Array(n * 3), tot = dentro.length / 2, L = W - 40, cy = (su + giu) / 2;
      for (let i = 0; i < n; i++) { const k = Math.floor((i + rn()) / n * tot) * 2; P[i * 3] = (dentro[k] + rn() * 2 - 20) / L - 0.5; P[i * 3 + 1] = (cy - dentro[k + 1] - rn() * 2) / L; P[i * 3 + 2] = rn() - 0.5; M[i * 3] = rn(); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('misc', new THREE.BufferAttribute(M, 3));
      const u = { uK: { value: 0 }, uVia: { value: 0 }, uLarg: { value: 1 }, uPasso: { value: Math.sqrt(tot * 4 / n) / L }, uGiroP: { value: 0 }, uLuce: { value: 1 }, uProf: { value: 5 }, uPosto: { value: new THREE.Vector3() }, uT: comuni.uT, uPx: comuni.uPx };
      const o = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: G.PAROLA_VERT, fragmentShader: G.PAROLA_FRAG, uniforms: u, ...somma, depthTest: false })); o.frustumCulled = false; o.renderOrder = 10; o.visible = false; cam.add(o);
      return { o, u, alta: (giu - su) / L, nata: -1, vita: 3, via: -1 };
    };
    const parole = []; for (const [i, w] of PAROLE.entries()) { parole.push(parola(w, (tel ? 380 : 620) * w.length + 900)); if (i % 2) await new Promise((r) => setTimeout(r, 0)); }
    const SONNO = parola('SONNO', tel ? 6000 : 13000);
    const SOGLIE = PAROLE.map((_, i) => 0.16 + i * 0.044);

    /* ---- stato proprio ---- */
    let vivo = false, giro = 0, tiene = false, prossima = 0, ultima = -9, ora = 0, pPrima = -1, velo = 0, flusso = 0, fov = 62, camp = 0, spinta = 0;
    const lascia = () => { if (tiene) { tiene = false; motore.riprendi(); } }, tieni = () => { if (!tiene) { tiene = true; motore.ferma(); } };
    const azzera = (p) => { giro++; tiene = false; ultima = -9; for (const w of [...parole, SONNO]) { w.nata = w.via = -1; w.o.visible = false; } prossima = 0; while (prossima < PAROLE.length && SOGLIE[prossima] < p - 0.03) prossima++; if (p > 0.64) prossima = PAROLE.length; };
    const nasce = (w, vita) => { w.nata = ora; w.vita = vita; w.via = -1; w.o.visible = true; };

    async function esperimento(s) {
      const mio = ++giro, qui = () => vivo && mio === giro;
      /* premendo a lungo le parole possono essere ancora in coda: si aspettano */
      if (prossima < PAROLE.length || ora - ultima < 2.6) { tieni(); while (qui() && (prossima < PAROLE.length || ora - ultima < 2.6)) await motore.attendi(0.1); if (!qui()) return; }
      const scelte = motore.chiedi('Quali hai visto?', RISPOSTE, { molte: true }); lascia();
      const v = await scelte; if (v === null || !qui()) return;
      const falso = v.includes(1); s.memoria.esiti.memoria = { scelte: v.map((i) => RISPOSTE[i]), falso };
      tieni();
      if (falso) {
        nasce(SONNO, 4.4); motore.effetto('apparizione', 1);
        await motore.scrivi("Sonno non c'era", { dove: 'basso', dura: 2.4 }); if (!qui()) return;
        motore.effetto('vetro', 0.7); lascia();
        motore.scrivi("L'hai ricordato lo stesso", { dove: 'basso', dura: 3.2 });
      } else {
        motore.effetto('apparizione', 0.6); motore.scrivi("Sonno non c'era. Molti giurano di averla letta", { dove: 'centro', dura: 4.6 });
        await motore.attendi(3); if (!qui()) return; lascia();
      }
    }

    /* disegna una parola: si forma, avanza piano, si sfa */
    const mostra = (w, i, s) => {
      if (w.nata < 0) { w.o.visible = false; return 0; }
      const eta = ora - w.nata, grande = w === SONNO; if (w.via < 0 && eta > w.vita) w.via = ora;
      const f = w.via < 0 ? 0 : (ora - w.via) / (grande ? 1.8 : 0.9); if (f >= 1) { w.nata = -1; w.o.visible = false; return 0; }
      const d = grande ? 9 : 8 - Math.min(eta, 6) * 0.5, alto = 2 * d * Math.tan(cam.fov * Math.PI / 360), largo = alto * s.rapporto, vert = s.rapporto < 1;
      let L = largo * (vert ? (grande ? 0.94 : 0.8) : grande ? 0.86 : 0.56); L = Math.min(L, alto * (grande ? 0.6 : 0.27) / w.alta); L *= grande ? 1 + eta * 0.012 : 1;
      const lib = Math.max(0, largo * 0.39 - L / 2);
      w.u.uLarg.value = L; w.u.uK.value = lim(eta / (grande ? 1.3 : 0.6)); w.u.uVia.value = lim(f); w.u.uLuce.value = grande ? 1.25 : 1; w.u.uProf.value = d;
      w.u.uPosto.value.set(grande ? 0 : lib * [-0.7, 0.6, 0, 0.7, -0.6][i % 5], alto * (grande ? 0.06 : [0.17, -0.15, 0.2, -0.17, 0.08][i % 5]), -d); w.u.uGiroP.value = (grande ? 0 : [0.22, -0.24, 0.1, -0.2, 0.2][i % 5]) * (vert ? 0.6 : 1);
      return Math.min(1, eta * 2.5) * (1 - f);
    };

    const L = { a: new Float32Array(15) };
    const luciA = (p) => { let i = 0; while (i < LUCI.length - 2 && p > LUCI[i + 1][0]) i++; const A = LUCI[i], B = LUCI[i + 1], k = sm(A[0], B[0], p), o = L.a; for (let j = 0; j < 3; j++) { o[j] = mix(A[1][j], B[1][j], k); o[3 + j] = mix(A[2][j], B[2][j], k); o[6 + j] = mix(A[3][j], B[3][j], k); } for (let j = 4; j < 9; j++) o[5 + j] = mix(A[j], B[j], k); return o; };
    const proietta = new THREE.Vector3();

    return {
      scena, camera: cam,
      eventi: [
        { p: 0.12, fa() { if (vivo) motore.scrivi('Ricorda le parole', { dove: 'basso', dura: 3.6, piccola: true }); } },
        { p: 0.74, fa(s) { if (vivo) esperimento(s); } },
        { p: 0.86, fa() { motore.effetto('sub', 1); } },
      ],
      entra(s) { vivo = true; azzera(s.p && this.p ? this.p : 0); pPrima = -1; },
      esci() { vivo = false; const t = tiene; giro++; tiene = false; if (t) motore.riprendi(); },
      aggiorna(s) {
        const { p, t, dt, vel, calma } = s; ora += dt;
        if (pPrima < 0 || Math.abs(p - pPrima) > 0.03) azzera(p); pPrima = p;
        const vol = strada(p), cad = sm(0.86, 1, p), c = comuni, post = s.post;
        /* cielo e luce */
        const l = luciA(p); c.uAlto.value.fromArray(l, 0); c.uBasso.value.fromArray(l, 3); c.uSole.value.fromArray(l, 6); c.uNebbia.value = l[12]; c.uFuoco.value = l[13];
        /* parole */
        if (prossima < PAROLE.length && p >= SOGLIE[prossima] && ora - ultima > 1.75 && vivo) { nasce(parole[prossima], 3.1); ultima = ora; motore.effetto('apparizione', 0.35); prossima++; for (let i = 0; i < prossima - 1; i++) if (parole[i].nata >= 0 && parole[i].via < 0) parole[i].via = Math.max(ora, parole[i].nata + 2.3 - 0.0); }
        let pv = 0; for (let i = 0; i < parole.length; i++) pv = Math.max(pv, mostra(parole[i], i, s)); pv = Math.max(pv, mostra(SONNO, 0, s) * 1.2);
        velo += (pv * 0.62 - velo) * (1 - Math.exp(-dt * 6)); c.uLume.value.set(l[9], l[10], l[11], velo); uP.uVelo.value = velo;
        /* camera */
        c.uS.value = vol; c.uT.value = t; c.uRapporto.value = s.rapporto; c.uCalma.value = calma ? 1 : 0;
        const dentro = 1 - sm(0.93, 1, p), vert = s.rapporto < 1;
        fov += ((vert ? 84 : 60) + (calma ? 5 : 20) * vel + cad * 12 - fov) * (1 - Math.exp(-dt * 4)); if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
        camp = calma ? 0 : 1;
        const rot = calma ? 0 : Math.PI * 2 * sm(15, 56, vol) + 0.03 * Math.sin(t * 0.31) * dentro + cad * 1.6;
        cam.position.set((s.mouse.x * 0.35 + camp * 0.08 * Math.sin(t * 0.4)) * dentro, (s.mouse.y * 0.22 + camp * 0.06 * Math.sin(t * 0.53)) * dentro, -vol);
        cam.rotation.set((s.mouse.y * 0.2 + camp * 0.02 * Math.sin(t * 0.37)) * dentro, (-s.mouse.x * 0.3 + camp * 0.025 * Math.sin(t * 0.29)) * dentro, rot);
        cam.updateMatrixWorld(); uInv.value.copy(cam.projectionMatrixInverse);
        /* il cielo resta dritto rispetto alla casa */
        uGiro.value.setFromMatrix4(cam.matrixWorld);
        c.uTor.value = calma ? 0 : 0.034 * sm(128, 150, vol) * (1 - sm(190, 207, vol)); c.uCurva.value.set(calma ? 0 : 0.0016 * Math.sin(vol * 0.05) * sm(134, 152, vol) * (1 - sm(180, 205, vol)), 0);
        c.uAltalena.value = 0.62 * Math.sin(t * 1.75); c.uFondo.value = mix(30, 5.5, cad ** 1.6);
        /* lo sguardo */
        spinta += ((0.02 + 0.3 * s.mossa) - spinta) * (1 - Math.exp(-dt * (s.mossa > 0.1 ? 8 : 1.6))); c.uSpinta.value = spinta; c.uMouse.value.set(s.mouse.x, s.mouse.y);
        const passoOgg = dt / 1.5;
        for (let i = 0; i < stanze.length; i++) {
          const st = stanze[i], vede = vol >= st.da && vol <= st.a && (!st.gorgo || p > 0.755); st.netti.visible = vede; if (st.sfocati) st.sfocati.visible = vede; if (!vede) continue;
          st.fai(st, p, vol, t, calma); if (tel) st.quota = Math.min(1, st.quota * 1.1); st.u.uGrana.value = Math.min(2.6, 1 / Math.sqrt(st.quota)); st.netti.matrix.copy(st.M); st.sfocati?.matrix.copy(st.M);
          const o = st.u.uOgg.value, og = st.g.userData.oggetti;
          if (!st.copia) for (let j = 1; j < og.length; j++) {
            if (s.mossa > 0.04 && ora - st.tocco[j] > 2.2) { proietta.set(og[j].x, og[j].y + 0.3, og[j].z).applyMatrix4(st.M); const D = -proietta.z - vol; if (D > 0.8 && D < 26) { proietta.project(cam); if (Math.hypot((proietta.x - s.mouse.x) * s.rapporto, proietta.y - s.mouse.y) < 0.24) { st.meta[j] = 1 - st.meta[j]; st.tocco[j] = ora; } } }
            if (o[j] !== st.meta[j]) o[j] = o[j] < st.meta[j] ? Math.min(st.meta[j], o[j] + passoOgg) : Math.max(st.meta[j], o[j] - passoOgg);
          }
        }
        /* polvere, gorgo, cuore */
        flusso += dt * (0.035 + 0.05 * vel + 0.1 * cad) * (calma ? 0.4 : 1); uP.uFlusso.value = flusso; uP.uVort.value = sm(0.84, 0.9, p); uP.uForza.value = 0.55;
        const bat = Math.max(0, Math.sin(t * 5.4)) ** 3; uC.uB.value = calma ? 0.3 : bat; uC.uForza.value = sm(0.87, 0.95, p); cuore.visible = p > 0.87; cuore.position.set(0, 0, -vol - c.uFondo.value); cuore.scale.setScalar(mix(1.5, 7.5, cad ** 2)); cuore.quaternion.copy(cam.quaternion);
        /* effetti */
        post.bagliore = 0.75 + 0.3 * cad; post.soglia = 0.95; post.grana = 0.055; post.vignetta = 0.5; post.saturazione = 1.06; post.contrasto = 1.06; post.esposizione = 1.1;
        post.aberrazione = 0.1 + 0.16 * lim((vel - 0.22) / 0.78) + cad * 0.1; post.scia = (0.22 + 0.36 * vel) * (1 - velo) + 0.2 * cad; post.sciaZoom = 0.002 + 0.024 * vel + 0.02 * cad; post.sciaGiro = 0.01 * cad; post.lente = -0.07 * vel - 0.22 * cad;
      },
      distruggi() { vivo = false; giro++; for (const k in geo) geo[k].dispose(); for (const st of stanze) { st.netti.material.dispose(); st.sfocati?.material.dispose(); } },
    };
  },
};

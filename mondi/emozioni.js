/* Le emozioni: una sola materia viva che passa per gioia, paura, rabbia, amore. */
import { VERT, FRAG, trama } from './emozioni/materia.js';
import { sgrossa, SGROSSATO } from '../sgrossa.js';

const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const sfuma = (a, b, x) => { x = lim((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const misto = (a, b, k) => a + (b - a) * k;
const viaX = (z) => Math.sin(z * 0.31) * 0.38, viaY = (z) => Math.cos(z * 0.23) * 0.30;

/* passaggi fra gli stati: inizio e fine */
const SOGLIE = [[0.215, 0.285], [0.462, 0.53], [0.685, 0.755]];

/* per stato: velocità di caduta, battiti al secondo, passo del raggio, effetti */
const STATI = [
  { va: 1.15, bat: 1.05, passo: 0.95, preme: 1, post: { bagliore: 0.45, soglia: 1.0, aberrazione: 0.35, saturazione: 1.12, contrasto: 1.04, vignetta: 0.22, scia: 0.10, grana: 0.03, esposizione: 0.92 } },
  { va: 0.62, bat: 1.55, passo: 0.92, preme: 1, post: { bagliore: 0.45, soglia: 0.9, aberrazione: 0.35, saturazione: 1.0, contrasto: 1.10, vignetta: 0.62, scia: 0.28, grana: 0.08, lente: -0.16, esposizione: 1.15 } },
  { va: 0.95, bat: 1.15, passo: 0.90, preme: 1, post: { bagliore: 0.75, soglia: 1.1, aberrazione: 0.7, saturazione: 1.08, contrasto: 1.08, vignetta: 0.45, scia: 0.15, grana: 0.05, esposizione: 0.95 } },
  { va: 0.55, bat: 0.86, passo: 0.92, preme: 1, post: { bagliore: 0.7, soglia: 0.9, aberrazione: 0.25, saturazione: 1.08, contrasto: 1.03, vignetta: 0.35, scia: 0.35, grana: 0.03, esposizione: 0.95 } },
];

const polso = (f) => { const a = f * 9, b = Math.max(f - 0.24, 0) * 10; return a * a * Math.exp(2 - 2 * a) + 0.55 * b * b * Math.exp(2 - 2 * b); };

export default {
  durata: 60,
  async crea({ THREE, motore, stato }) {
    const scena = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, 0.1, 10);
    const V = (n) => (n === 2 ? new THREE.Vector2() : n === 3 ? new THREE.Vector3() : new THREE.Vector4());
    const u = { uTex: { value: trama(THREE) }, uRo: { value: V(3) }, uDito: { value: V(3) }, uSu: { value: V(3) }, uDestra: { value: V(3) }, uAvanti: { value: V(3) }, uCampo: { value: V(2) }, uUrto0: { value: V(4) }, uUrto1: { value: V(4) }, uForza: { value: V(2) }, uA: { value: 0 }, uB: { value: 1 } };
    for (const n of ['uT', 'uK', 'uBat', 'uFase', 'uPreme', 'uPaura', 'uNucleo', 'uSep', 'uApri', 'uCadi', 'uAng', 'uPressione', 'uPasso', 'uFesta']) u[n] = { value: 0 };
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG(SGROSSATO), uniforms: u, depthTest: false, depthWrite: false });
    const tela = new THREE.Mesh(geo, mat); tela.frustumCulled = false; scena.add(tela);
    const raggi = await sgrossa(motore.renderer, scena, camera, tela, stato);

    let z = 3, tempo = 0, fase = 0, angolo = 0, cadi = 0, preme = 0.6, vivo = false, turno = 0;
    const urti = [{ eta: 99, base: 0 }, { eta: 99, base: 0 }];
    const avanti = u.uAvanti.value, destra = u.uDestra.value, su = u.uSu.value, dito = u.uDito.value, ro = u.uRo.value;

    return {
      scena, camera,
      eventi: [],
      entra() { vivo = true; },
      esci() { vivo = false; },
      distruggi() { u.uTex.value.dispose(); raggi.libera(); },
      aggiorna(s) {
        const p = s.p, quiete = s.calma ? 0.5 : 1, dt = s.dt;
        /* quali due stati, e quanto sono fusi */
        let a = 0, k = 0;
        for (let i = 0; i < 3; i++) { const e = lim((p - SOGLIE[i][0]) / (SOGLIE[i][1] - SOGLIE[i][0])); if (e >= 1) a = i + 1; else if (e > 0) { a = i; k = e; } }
        const b = Math.min(3, a + 1), A = STATI[a], B = STATI[b], m = (n) => misto(A[n], B[n], k);

        const spinta = lim((s.vel - 0.22) / 0.78);
        const paura = sfuma(0.24, 0.46, p), amore = sfuma(0.74, 0.95, p);
        const fine = sfuma(0.90, 1, p);
        z += dt * m('va') * (1 + spinta * 3.2) * quiete;
        tempo += dt * quiete * (1 + spinta * 0.6);

        /* battito: accelera nella paura, rallenta nell'amore, mai oltre due al secondo */
        let ritmo = m('bat'); if (a === 1 || b === 1) ritmo += 0.3 * paura * (a === 1 ? 1 - k : k); ritmo -= 0.2 * amore;
        const prima = fase; fase += dt * ritmo * (s.calma ? 0.75 : 1);
        if (Math.floor(fase) !== Math.floor(prima) && vivo) motore.effetto('battito', a === 1 ? 1 : a === 2 ? 0.9 : 0.6);
        const f = fase - Math.floor(fase), colpo = polso(f);

        /* camera */
        ro.set(viaX(z), viaY(z), z);
        const q = 2.6;
        avanti.set(viaX(z + q) - ro.x + s.mouse.x * 0.34, viaY(z + q) - ro.y + s.mouse.y * 0.24, q).normalize();
        const rollio = s.calma ? 0 : Math.sin(tempo * 0.17) * 0.10 + (a === 1 ? Math.sin(tempo * 2.3) * 0.012 : 0);
        su.set(Math.sin(rollio), Math.cos(rollio), 0);
        destra.crossVectors(avanti, su).normalize().negate(); su.crossVectors(avanti, destra).normalize();
        const apre = s.rapporto < 1 ? Math.pow(s.rapporto, -0.6) : 1;
        const campo = (0.66 + 0.30 * spinta * quiete - 0.015 * colpo + 0.15 * fine) * apre;
        u.uCampo.value.set(campo * s.rapporto, campo); raggi.tangente = campo;
        dito.copy(avanti).addScaledVector(destra, s.mouse.x * campo * s.rapporto).addScaledVector(su, s.mouse.y * campo).normalize();
        preme += ((s.premuto ? 1.5 : 0.6 + 0.6 * s.mossa) - preme) * (1 - Math.exp(-dt * 6));

        /* onde d'urto dal punto toccato */
        if (s.colpo) {
          turno = 1 - turno; const w = (turno ? u.uUrto1 : u.uUrto0).value, D = [2.0, 1.1, 2.3, 2.4][k > 0.5 ? b : a];
          w.set(ro.x + dito.x * D, ro.y + dito.y * D, ro.z + dito.z * D, 0); urti[turno].eta = 0;
          motore.effetto('colpo', a === 2 ? 1 : 0.6);
        }
        const forza = [0.26, 0.20, 0.42, 0.30][k > 0.5 ? b : a], corsa = [2.6, 3.4, 3.8, 1.9][k > 0.5 ? b : a];
        urti.forEach((o, i) => { o.eta += dt; (i ? u.uUrto1 : u.uUrto0).value.w = o.eta * corsa; const g = forza * Math.min(1, o.eta * 9) * Math.exp(-o.eta * 1.15); i ? u.uForza.value.y = g : u.uForza.value.x = g; });

        /* il nucleo della rabbia si spacca nelle due masse dell'amore, che poi si fondono e si aprono */
        const versoAmore = sfuma(0.68, 0.76, p), apri = sfuma(0.885, 0.975, p);
        u.uNucleo.value = misto(misto(6.6, 4.2, sfuma(0.48, 0.70, p)), s.rapporto < 1 ? 3.9 : 3.15, versoAmore) - 5.9 * Math.pow(lim((p - 0.90) / 0.10), 1.5);
        u.uSep.value = misto(0.1, 1.28, versoAmore) * (1 - sfuma(0.79, 0.895, p)) + 0.10 * Math.sin(tempo * 0.6) * (1 - apri);
        u.uApri.value = apri;
        angolo += dt * quiete * (0.42 + 1.1 * sfuma(0.78, 0.9, p)); u.uAng.value = angolo;
        cadi += dt * (0.12 + 0.5 * s.vel + 0.9 * fine) * quiete; u.uCadi.value = cadi;

        u.uA.value = a; u.uB.value = b; u.uK.value = k; u.uT.value = tempo; u.uFase.value = fase % 1000; u.uBat.value = colpo;
        u.uPreme.value = preme; u.uPaura.value = paura; u.uPressione.value = sfuma(0.52, 0.69, p) * (0.7 + 0.3 * colpo);
        u.uPasso.value = Math.min(A.passo, k > 0 ? B.passo : 1); { const F = [0.15, 0.3, 1, 1]; u.uFesta.value = misto(F[a], F[b], k); }

        const P = s.post;
        for (const n in A.post) P[n] = misto(A.post[n], B.post[n] ?? A.post[n], k);
        P.lente = misto(A.post.lente ?? 0, B.post.lente ?? 0, k) - spinta * 0.14;
        P.scia = Math.min(0.7, P.scia + 0.18 * spinta); P.sciaZoom = 0.012 + 0.035 * spinta + 0.02 * fine;
        P.aberrazione += spinta * 0.6 + (a === 2 ? 0.4 * u.uForza.value.x : 0);
        camera.fov = 60;
      },
    };
  },
};

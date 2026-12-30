/* Il rumore: la superficie della mente. Un uragano di pensieri, un compito, e qualcosa di enorme che passa. */
import { atlante, pelle } from './rumore/parole.js';
import { creaCielo } from './rumore/cielo.js';
import { creaVortice } from './rumore/vortice.js';
import { creaUccelli, MAX } from './rumore/uccelli.js';
import { creaBalena } from './rumore/balena.js';

const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const liscio = (a, b, v) => { const x = lim((v - a) / (b - a)); return x * x * (3 - 2 * x); };
const caso = (a, b) => a + Math.random() * (b - a);
/* conta: finestra dei lampi; passa: la balena sullo sfondo; torna: la balena sopra la testa */
const CONTA = [0.335, 0.64], PASSA = [0.32, 0.69], TORNA = [0.703, 0.895], SPEGNE = 0.956;

/* cuore, alone, nubi, bordo: dal tramonto alla notte */
const TINTE = [
  [0.00, [2.0, 0.95, 0.32], [1.05, 0.24, 0.05], [0.26, 0.030, 0.045], [0.022, 0.010, 0.036]],
  [0.26, [1.7, 0.82, 0.32], [0.80, 0.19, 0.07], [0.17, 0.030, 0.045], [0.012, 0.013, 0.045]],
  [0.50, [1.05, 0.60, 0.36], [0.62, 0.21, 0.11], [0.16, 0.055, 0.060], [0.010, 0.020, 0.050]],
  [0.70, [0.85, 0.52, 0.32], [0.40, 0.15, 0.11], [0.080, 0.050, 0.075], [0.005, 0.018, 0.034]],
  [0.80, [1.30, 0.68, 0.28], [0.46, 0.13, 0.07], [0.040, 0.045, 0.070], [0.003, 0.016, 0.030]],
  [0.92, [2.40, 1.00, 0.34], [1.10, 0.20, 0.06], [0.28, 0.030, 0.055], [0.022, 0.010, 0.040]],
];

export default {
  durata: 62,
  async crea({ THREE, motore, stato }) {
    const scena = new THREE.Scene(), camera = new THREE.PerspectiveCamera(72, stato.rapporto, 0.3, 900);
    const u = (value) => ({ value });
    const U = { uT: u(0), uFlusso: u(0), uSpento: u(0), uCuore: u(1), uC0: u(new THREE.Vector3()), uC1: u(new THREE.Vector3()), uC2: u(new THREE.Vector3()), uC3: u(new THREE.Vector3()),
      uDist: u(0), uGiro: u(0), uRap: u(1), uTan: u(1), uRag: u(1), uApri: u(0), uVivo: u(1), uVel: u(0), uBolla: u(0.5), uForza: u(1), uMouse: u(new THREE.Vector2()), uPolvere: u(0), uRado: u(0) };
    const atl = await atlante(THREE), tel = stato.telefono || stato.w < 600;
    const vortice = creaVortice(THREE, U, atl, tel), uccelli = creaUccelli(THREE, U), { gruppo: balena, B } = creaBalena(THREE, U, pelle(THREE), tel);
    scena.add(creaCielo(THREE, U), balena, vortice, camera); camera.add(uccelli.gruppo);

    let vivo = false, pPrima = 0, fov = 72, giroCam = 0, voli = [], giro = 0, ultimoBianco = -9;

    /* ---- i lampi ---- */
    const posti = Array.from({ length: MAX }, () => ({ k: -1, dura: 1 }));
    function semina(p) {
      const n = 10 + Math.floor(Math.random() * 3), passo = (CONTA[1] - CONTA[0]) / (n - 1); voli = [];
      for (let i = 0; i < n; i++) voli.push({ p: CONTA[0] + (i + (i && i < n - 1 ? caso(-0.2, 0.2) : 0)) * passo, oro: false });
      const d = n + 5; for (let i = 0; i < d; i++) voli.push({ p: CONTA[0] - 0.008 + (i + caso(0.1, 0.9)) / d * (CONTA[1] - CONTA[0] + 0.02), oro: true });
      voli.sort((a, b) => a.p - b.p); voli.forEach((v) => { v.via = v.p < p; });
      posti.forEach((x) => { x.k = -1; });
    }
    const contati = () => voli.filter((v) => !v.oro && v.via).length;
    function lancia(v, s) {
      if (!v.oro && s.tempo - ultimoBianco < 0.52) return;          // mai più di due al secondo
      const i = posti.findIndex((x) => x.k < 0 || x.k > 1); if (i < 0) return;
      v.via = true; if (!v.oro) ultimoBianco = s.tempo;
      const lx = 4.6 * Math.min(1, 0.32 + s.rapporto * 0.42), an = caso(-0.65, 0.65) + (Math.random() < 0.5 ? Math.PI : 0), c = Math.cos(an), n = Math.sin(an);
      const ox = caso(-0.8, 0.8), oy = caso(-1.1, 1.1);
      uccelli.uA[i].set(-c * lx + ox, -n * lx + oy, c * lx + ox, n * lx + oy + caso(-1, 1));
      uccelli.uB[i].set(ox + caso(-1.4, 1.4), oy + caso(-1.6, 1.6), 0, (v.oro ? 60 : 0) + caso(0, 6));
      posti[i].k = 0; posti[i].dura = caso(1.9, 2.4) * (v.oro ? 0.95 : 1);
    }

    /* ---- le domande ---- */
    async function interroga(s) {
      const n = contati(), giusta = Math.floor(Math.random() * 3), op = [0, 1, 2].map((i) => String(n + (i - giusta) * 2));
      const a = await motore.chiedi('Quanti erano?', op); if (a === null || !vivo) return;
      const b = await motore.chiedi('E la balena, l\'hai vista?', ['Quale balena?', 'Sì']); if (b === null || !vivo) return;
      const risposta = +op[a], vista = b === 1;
      s.memoria.esiti.rumore = { lampi: n, risposta, balena: vista };
      motore.effetto('apparizione', 1);
      motore.scrivi(!vista ? 'Era lì per tutto il tempo' : risposta !== n ? 'Allora hai perso qualche lampo?' : 'Hai visto tutto. Capita di rado', { dove: 'basso', dura: 4.6 });
    }

    const v0 = new THREE.Vector3();
    function tinte(p) {
      let i = 0; while (i < TINTE.length - 2 && p > TINTE[i + 1][0]) i++;
      const a = TINTE[i], b = TINTE[i + 1], k = liscio(a[0], b[0], p);
      [U.uC0, U.uC1, U.uC2, U.uC3].forEach((c, j) => { c.value.fromArray(a[j + 1]); v0.fromArray(b[j + 1]); c.value.lerp(v0, k); });
    }

    /* ---- la balena ---- */
    const muso = new THREE.Vector3(), alto = new THREE.Vector3(), lato = new THREE.Vector3(), M = new THREE.Matrix4();
    function rotta(q, w) { /* dal fondo del pozzo, su, sopra la testa */
      const a = 1 - q, b0 = a * a * a, b1 = 3 * a * a * q, b2 = 3 * a * q * q, b3 = q * q * q, l = lim(stato.rapporto / 1.6, 0.4, 1);
      return w.set((125 * b0 - 70 * b1) * l - 12 * b2 + 5 * b3, -8 * b0 - 50 * b1 + 45 * b2 + 42 * b3, -118 * b0 - 135 * b1 - 60 * b2 + 130 * b3);
    }
    const qA = new THREE.Vector3(), qB = new THREE.Vector3();
    function muoviBalena(s, p) {
      const passa = p > PASSA[0] && p < PASSA[1], q = (p - TORNA[0]) / (TORNA[1] - TORNA[0]), torna = q > 0 && q < 1;
      balena.visible = passa || torna; if (!balena.visible) return 0;
      if (passa) {
        const k = (p - PASSA[0]) / (PASSA[1] - PASSA[0]), D = 105, H = D * Math.tan(36 * Math.PI / 180), W = H * s.rapporto, inp = s.rapporto < 0.9;
        const lungo = inp ? H * 1.25 : Math.min(W * 1.95, H * 3.4), an = inp ? 0.95 : 0.1, est = (inp ? H * 1.05 : W) + lungo * 0.56, x = (k * 2 - 1) * est;
        balena.scale.setScalar(lungo); balena.rotation.set(0.18, -0.32, an + Math.sin(k * 5) * 0.05, 'ZYX');
        balena.position.set(x * Math.cos(an), x * Math.sin(an) - H * 0.06, -D);
        B.uPiena.value = 0; B.uTono.value = 1; B.uPosa.value = -0.03; return 0;
      }
      rotta(q, qA); rotta(q + 0.01, qB); muso.subVectors(qB, qA).normalize();
      lato.set(0, 1, 0); lato.crossVectors(muso, lato).normalize(); alto.crossVectors(lato, muso);
      const ro = Math.sin(q * 6) * 0.16; alto.multiplyScalar(Math.cos(ro)).addScaledVector(lato, Math.sin(ro)); lato.crossVectors(muso, alto);
      M.makeBasis(muso, alto, lato); balena.quaternion.setFromRotationMatrix(M); balena.scale.setScalar(130); balena.position.copy(qA);
      B.uPiena.value = liscio(0, 0.12, q); B.uTono.value = 1; B.uPosa.value = 0.02;
      return liscio(0.3, 0.66, q) * (1 - liscio(0.86, 1, q));
    }

    return {
      scena, camera,
      eventi: [
        { p: 0.28, fa() { motore.scrivi('Conta i lampi bianchi', { dove: 'centro', dura: 3.2 }); } },
        { p: 0.70, fa(s) { interroga(s); } },
        { p: 0.80, fa() { motore.effetto('sub', 1); } },
        { p: SPEGNE, fa() { motore.effetto('respiro', 0.6); } },
      ],
      entra(s) { vivo = true; pPrima = s.p; semina(0); },
      esci() { vivo = false; },
      distruggi() { atl.trama.dispose(); B.uPelle.value.dispose(); },
      aggiorna(s) {
        const p = s.p, dt = s.dt, c = s.calma ? 0.12 : 1;
        if (!voli.length || Math.abs(p - pPrima) > 0.02) semina(p); pPrima = p;

        /* moto */
        const caduta = liscio(0.90, 0.95, p), dopo = liscio(SPEGNE, 1, p);
        U.uT.value = s.t; U.uDist.value += dt * (6 + s.vel * 46 + caduta * 40 + dopo * 50) * (s.calma ? 0.6 : 1);
        U.uDist.value %= 140 * 2; giro += dt * (0.16 + s.vel * 0.5 + caduta * 1.6) * c; U.uGiro.value = giro;
        U.uFlusso.value += dt * (0.5 + s.vel * 2.6 + caduta * 2) * c;
        U.uVel.value = lim(s.vel + caduta * 0.6);

        /* forma del pozzo */
        const spento = liscio(SPEGNE, SPEGNE + 0.004, p), apre = liscio(0, 0.13, p), conta = liscio(0.29, 0.34, p) * (1 - liscio(0.87, 0.92, p)), pq = liscio(0.70, 0.75, p) * (1 - liscio(0.87, 0.91, p));
        U.uRag.value = (0.42 + 0.58 * apre) * (1 - 0.72 * liscio(0.90, SPEGNE, p));
        U.uApri.value = conta * 8 + pq * 5; U.uRado.value = conta * 0.42; U.uVivo.value = 1 - spento; U.uSpento.value = spento; U.uPolvere.value = spento * (0.5 + dopo);
        U.uCuore.value = spento > 0 ? THREE.MathUtils.lerp(0.9, 0.16 + dopo * 2.3, spento) : 0.9 - conta * 0.7 + (1 - apre) * 0.3 + caduta * 1.2;
        vortice.visible = true; vortice.children[0].visible = vortice.children[1].visible = vortice.children[2].visible = spento < 1; vortice.userData.polvere.visible = spento > 0;
        tinte(p);

        /* balena e telecamera */
        B.uFase.value += dt * (balena.visible && p > 0.7 ? 1.9 : 1.15);
        const su = muoviBalena(s, p), mx = s.mouse.x, my = s.mouse.y, conte = 1 - su * 0.6;
        fov = 72 + s.vel * 20 + dopo * 22 - 3; camera.fov = Math.min(112, fov + (s.rapporto < 0.8 ? 8 : 0)); camera.updateProjectionMatrix();
        giroCam = Math.sin(s.t * 0.21) * 0.07 * c;
        camera.rotation.set(my * 0.11 * conte + su * 0.62 + Math.sin(s.t * 0.33) * 0.012, -mx * 0.16 * conte, giroCam, 'YXZ');
        U.uTan.value = Math.tan(camera.fov * Math.PI / 360); U.uRap.value = s.rapporto; U.uMouse.value.set(mx, my);
        U.uBolla.value = (s.rapporto < 0.8 ? 0.5 : 0.72) * (1 + 0.04 * Math.sin(s.t * 1.1)); U.uForza.value = liscio(0.02, 0.1, p) * (1 - caduta);
        B.uPx.value = s.h * 0.72 / U.uTan.value * 0.5;

        /* lampi */
        for (const v of voli) if (!v.via && p >= v.p) lancia(v, s);
        const fretta = 1 + lim((s.vel - 0.22) / 0.78) * 0.55;
        for (let i = 0; i < MAX; i++) { const o = posti[i]; if (o.k >= 0 && o.k <= 1) o.k += dt / o.dura * fretta; uccelli.uB[i].z = o.k > 1 ? -1 : o.k; }

        /* effetti */
        const P = s.post, corre = lim((s.vel - 0.22) / 0.78);
        P.bagliore = 0.62 + pq * 0.25; P.soglia = 0.95; P.scia = (0.12 + corre * (0.34 - 0.2 * Math.max(conta, pq)) + caduta * 0.12) * (1 - spento * 0.6); P.sciaZoom = 0.012 + corre * 0.02 + caduta * 0.015; P.sciaGiro = 0.004 + corre * 0.012;
        P.aberrazione = 0.1 + corre * 0.35 + caduta * 0.25; P.lente = s.rapporto < 1.2 ? 0 : (-0.05 - corre * 0.2 - caduta * 0.25) * (1 - spento); P.vignetta = 0.42; P.saturazione = 1.08; P.contrasto = 1.06; P.grana = 0.05; P.esposizione = 1 - caduta * 0.25 * (1 - spento) - corre * 0.08;
      },
    };
  },
};

/* Il sogno. Quattro visioni che si aprono l'una dentro l'altra:
   la luna che respira, la città che si ripiega, il fiore infinito, la spirale che inganna l'occhio.
   Ogni visione ha il suo shader; nei passaggi ciascuno scarta i punti dell'altro, così se ne paga uno solo. */
import { VERT, volume } from './sogno/comune.js';
import { cuoci, VEGLIA } from './sogno/luna.js';
import { CIELO } from './sogno/cielo.js';
import { CITTA } from './sogno/citta.js';
import { FIORE } from './sogno/fiore.js';
import { SPIRALE, VEL } from './sogno/spirale.js';
import { pesci } from './sogno/pesci.js';

const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const tra = (v, a, b) => { const x = lim((v - a) / (b - a)); return x * x * (3 - 2 * x); };
const mix = (a, b, k) => a + (b - a) * k;
/* l'effetto postumo vuole almeno venti secondi di sguardo fermo; poi si vede meglio sulla stessa spirale, bloccata */
const SPIRALE_S = 24, BLOCCO_S = 6, SCRITTA_S = 3.5, SCIOGLI_S = 0.7, FERMA_S = 5;

export default {
  durata: 76,
  async crea({ THREE, motore, stato }) {
    const scena = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, stato.rapporto, 0.1, 100);
    const tR = volume(THREE), rtL = await cuoci({ THREE, renderer: motore.renderer, tR, telefono: stato.telefono });
    const C = { // uniformi in comune
      uT: { value: 0 }, uAsp: { value: 1 }, tR: { value: tR }, tL: { value: rtL.texture }, uFov: { value: 0.6 }, uCam: { value: new THREE.Matrix3() },
      uLuna: { value: new THREE.Vector3(0, 0, 0.4) }, uApri: { value: 0 }, uBocca: { value: 0 }, uFiato: { value: 0 }, uPup: { value: 0.03 }, uLod: { value: 0 }, uOcchio: { value: new THREE.Vector2() }, uDist: { value: 0 },
    };
    const piano = new THREE.PlaneGeometry(2, 2);
    const visione = (frag, ordine, u = {}) => {
      const m = new THREE.Mesh(piano, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, depthTest: false, depthWrite: false,
        uniforms: { ...C, uKi: { value: 1 }, uKo: { value: 0 }, ...Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])) } }));
      m.frustumCulled = false; m.renderOrder = ordine; m.u = m.material.uniforms; scena.add(m); return m;
    };
    const cielo = visione(CIELO, 0, { uAlt: 1.5, uNuv: 1, uCam: new THREE.Matrix3() });
    const citta = visione(CITTA, 1, { uCurl: 0.1, uTorci: 0, uPorte: 0, uSim: 1 });
    const fiore = visione(FIORE, 2, { uRot: 0, uFebbre: 0, uSguardo: new THREE.Vector2() });
    const spira = visione(SPIRALE, 3, { uV: 0 });
    const veglia = visione(VEGLIA, 4, { uSciogli: 1, uPunto: 0 });
    const branco = pesci(THREE, tR, stato.telefono ? 9 : 14); scena.add(branco);
    /* compilazione anticipata per il bersaglio lineare in cui disegna il motore */
    const finto = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
    motore.renderer.setRenderTarget(finto); const pronta = motore.renderer.compileAsync(scena, camera); motore.renderer.setRenderTarget(null);
    await pronta.catch(() => {}); finto.dispose();

    let vivo = false, dist = 0, giro = 0, fv = 0, fase = 0, tf = 0, pFermo = 0, tSp = 0, detto = false, respiro = -1;
    const E = new THREE.Euler(), M4 = new THREE.Matrix4();
    /* dettaglio della texture scelto a mano: la pelle spostata non lascia cuciture */
    const livello = (R) => { C.uLod.value = Math.max(0, Math.log2(rtL.width / 2.04 / (R * motore.renderer.domElement.height * 0.75))); };
    /* fase dell'illusione: 0 niente, 1 spirale che gira, 4 spirale bloccata, 2 si scioglie, 3 luna ferma */
    const chiudi = () => { if (fase) { fase = 0; motore.riprendi(); } };
    const istanza = {
      scena, camera,
      eventi: [
        { p: 0.165, fa() { motore.effetto('respiro'); } },
        { p: 0.235, fa() { motore.effetto('sub', 0.8); } },
        { p: 0.36, fa() { motore.effetto('colpo', 0.4); } },
        { p: 0.462, fa() { motore.effetto('vetro'); } },
        { p: 0.55, fa() { motore.effetto('apparizione'); } },
        { p: 0.62, fa() { motore.effetto('vetro', 0.6); } },
        { p: 0.7, fa(s) { chiudi(); if (s.calma) { istanza.p = 0.8; return; } motore.ferma(); fase = 1; tf = 0; pFermo = s.p = istanza.p; detto = false; motore.scrivi('Fissa il punto al centro finché la spirale si ferma', { dove: 'alto', piccola: true, dura: 5 }); } },
        { p: 0.883, fa() { motore.effetto('apparizione'); } },
        { p: 0.93, fa() { motore.effetto('sub'); } },
      ],
      entra() { vivo = true; },
      esci() { vivo = false; chiudi(); },
      distruggi() { tR.dispose(); rtL.dispose(); },
      aggiorna(s) {
        const p = s.p, calma = s.calma, dt = s.dt, o = s.post, asp = s.rapporto, stretto = asp < 0.8;
        /* illusione: tempo proprio, sordo alla pressione */
        if (fase) {
          tf += dt;
          if (Math.abs(p - pFermo) > 1e-5) chiudi();                 // si è saltati altrove
          else if (calma) { chiudi(); istanza.p = 0.8; }
          else if (fase === 1 && tf > SPIRALE_S) { fase = 4; tf = 0; }
          /* la scritta arriva tardi: leggerla sposta gli occhi, e l'effetto vive solo dove si guardava */
          else if (fase === 4 && tf > SCRITTA_S && !detto) { detto = true; motore.scrivi('È ferma. Quello che si muove sei tu', { dove: 'basso', piccola: true, dura: 4.5 }); }
          else if (fase === 4 && tf > BLOCCO_S) { fase = 2; tf = 0; }
          else if (fase === 2 && tf > SCIOGLI_S) { fase = 3; tf = 0; }
          else if (fase === 3 && tf > FERMA_S) { chiudi(); istanza.p = 0.88; }
        }
        const illusione = fase > 0 || (p >= 0.7 && p < 0.88);
        const lunaFerma = fase === 3 || fase === 2 || (!fase && p >= (calma ? 0.665 : 0.8));
        if (fase !== 4 && fase !== 2) tSp += dt; if (tSp > 600) tSp -= 600;
        fv += (s.vel - fv) * (1 - Math.exp(-dt * 3));
        const lento = calma ? 0.45 : 1;

        C.uAsp.value = asp; if (!illusione) C.uT.value = s.t;
        cielo.visible = p < 0.25; citta.visible = p >= 0.165 && p < 0.485; fiore.visible = p >= 0.445 && p < 0.7 && !fase;
        spira.visible = !calma && (fase === 1 || fase === 4 || fase === 2 || (!fase && p >= 0.662 && p < 0.8)); veglia.visible = lunaFerma;
        branco.visible = p < 0.235;

        /* sguardo e campo visivo: premendo il mondo si stira */
        const amp = p < 0.25 ? 0.16 : 0.34;
        E.set(s.mouse.y * amp * 0.7, -s.mouse.x * amp, calma || p < 0.25 ? 0 : -s.mouse.x * 0.12, 'YXZ');
        C.uCam.value.setFromMatrix4(M4.makeRotationFromEuler(E));
        if (cielo.visible) { E.x += 0.17; cielo.u.uCam.value.setFromMatrix4(M4.makeRotationFromEuler(E)); }   // sguardo un po' alzato, verso la luna
        camera.quaternion.setFromEuler(E);
        const fov = (stretto ? 78 : 62) + fv * (calma ? 6 : 26); camera.fov = fov; camera.updateProjectionMatrix(); C.uFov.value = Math.tan(fov * Math.PI / 360);

        if (p < 0.25) this.lunaChiama(s, p, asp, lento);
        if (citta.visible) {
          const u = citta.u; dist += p >= 0.25 || !cielo.visible ? (0.7 + fv * 7.5) * dt * lento : (1 + fv * 3) * dt * lento;
          u.uCurl.value = mix(0.05, 1, tra(p, 0.225, 0.325)); u.uTorci.value = (calma ? 0.02 : 0.055) * tra(p, 0.30, 0.40) * Math.sin(s.t * 0.12 * lento + 1);
          u.uPorte.value = tra(p, 0.35, 0.39); u.uSim.value = calma ? 1 : 1 - tra(p, 0.405, 0.462) * 0.86; u.uKo.value = lim((p - 0.445) / 0.04);
          if (p >= 0.25) C.uBocca.value = 0;
          o.bagliore = 0.85; o.soglia = 0.85; o.aberrazione = 0.1 + fv * 0.6; o.lente = p > 0.25 ? 0.12 + fv * 0.35 : 0; o.scia = 0.25 * tra(p, 0.25, 0.3); o.sciaZoom = 0.02;
        }
        if (fiore.visible) {
          const u = fiore.u, f = tra(p, 0.5, 0.66), dentro = p >= 0.485;
          if (dentro) dist += (0.55 + fv * 4.2) * dt * lento;
          giro += dt * (0.05 + s.mossa * 0.25) * (calma ? 0.2 : 1); u.uRot.value = giro + s.mouse.x * (calma ? 0.2 : 0.8); u.uFebbre.value = f; u.uSguardo.value.set(s.mouse.x, s.mouse.y);
          u.uKi.value = lim((p - 0.445) / 0.04); u.uKo.value = lim((p - 0.662) / 0.036);
          if (dentro) {
            const via = 1 - tra(p, 0.655, 0.675);
            o.bagliore = 0.6; o.soglia = 0.9; o.esposizione = 1 - 0.22 * f * via; o.aberrazione = (0.3 + fv) * via; o.saturazione = 1.15; o.tinta = calma ? 0 : Math.sin((p - 0.5) * 34) * 1.1 * f * via;
            o.scia = (0.45 + 0.27 * f) * via; o.sciaZoom = 0.018 + fv * 0.03; o.sciaGiro = 0.012 * (1 + s.mouse.x * 3) * f;
            if (!calma) { o.specchi = p < 0.55 ? 0 : p < 0.62 ? 6 : p < 0.655 ? 10 : 0; o.giro = s.mouse.x * Math.PI * 0.8 + giro; }
          }
        }
        if (spira.visible) { spira.u.uV.value = tSp * VEL; spira.u.uKi.value = lim((p - 0.662) / 0.036); }
        if (veglia.visible) this.lunaDesta(s, p, asp, stretto);
        if (p >= 0.68 || fase) {
          const v = tra(p, 0.88, 0.95) * (fase ? 0 : 1);
          o.bagliore = mix(0.22, 0.7, v); o.soglia = 0.9; o.scia = calma ? 0 : 0.55 * v * tra(p, 0.93, 0.97); o.sciaZoom = 0.03; o.aberrazione = v * (0.4 + fv); o.grana = 0.05 * v; o.vignetta = 0.3; o.lente = 0.3 * v * fv; o.specchi = 0; o.giro = 0; o.tinta = 0; o.saturazione = 1;
        }
      },
      /* prima visione: la luna dorme, si avvicina, apre la bocca e inspira */
      lunaChiama(s, p, asp, lento) {
        const T = 5.2, f = (s.t % T) / T, b = 0.5 - 0.5 * Math.cos(f * Math.PI * 2); C.uFiato.value = b * 2 - 1;
        const n = Math.floor(s.t / T); if (n !== respiro) { respiro = n; if (vivo && p < 0.2) motore.effetto('respiro', 0.6); }
        const R0 = Math.min(0.33, asp * 0.43) * (1 + 0.45 * tra(p, 0, 0.13)), z = tra(p, 0.12, 0.262), R = R0 * Math.pow(17 / R0, z * z * 0.35 + z * 0.65) * (1 + 0.012 * (b * 2 - 1));
        const k = tra(p, 0.10, 0.185); C.uLuna.value.set(-s.mouse.x * -0.05 * (1 - k), 0.085 * (1 - k) + 0.475 * R * k - s.mouse.y * 0.05 * (1 - k), R);
        livello(R); C.uBocca.value = tra(p, 0.158, 0.215); C.uApri.value = 0;
        const u = cielo.u; dist += (1.6 + fv * 11) * s.dt * lento; u.uAlt.value = 1.35 + 0.12 * Math.sin(s.t * 0.4) + 3 * tra(p, 0.15, 0.22); u.uNuv.value = 1 - tra(p, 0.175, 0.215);
        camera.position.set(0, u.uAlt.value, 0); branco.muovi(dist * 1.0, s.t * lento, 0); branco.u.uVelo.value = 1 - tra(p, 0.18, 0.215);
        const o = s.post; o.bagliore = 0.75; o.soglia = 0.9; o.aberrazione = 0.2 + fv * 0.5; o.lente = fv * 0.25; o.onda = 0.12 + 0.2 * tra(p, 0.15, 0.2); o.vignetta = 0.4;
      },
      /* ultima: ferma del tutto, poi apre gli occhi e ci si cade dentro */
      lunaDesta(s, p, asp, stretto) {
        const u = veglia.u; u.uPunto.value = fase === 2 ? 1 : fase === 3 ? 1 - tra(tf, FERMA_S - 1, FERMA_S) : 0; u.uSciogli.value = fase === 2 ? lim(tf / SCIOGLI_S) : 1; u.uKi.value = !fase && p < 0.7 ? lim((p - 0.662) / 0.036) : 1;
        const desta = fase ? 0 : 1, q = desta ? p : 0.8;
        const R1 = Math.min(0.70, asp * 0.94), Rf = 1.35 * Math.max(1, asp) / 0.05;
        const z = lim((q - 0.905) / 0.095), R = R1 * Math.pow(Rf / R1, z * z * (1.55 - 0.55 * z)), k = tra(q, 0.892, 0.945);
        C.uFiato.value = 0; C.uBocca.value = 0; C.uApri.value = tra(q, 0.883, 0.908) - 0.6 * Math.max(0, 1 - Math.abs(q - 0.9135) / 0.0035);
        C.uPup.value = mix(0.026, 0.05, tra(q, 0.915, 0.975));
        const m = 1 - k; C.uOcchio.value.set(s.mouse.x * 0.02 * m * desta * C.uApri.value, s.mouse.y * 0.012 * m * desta * C.uApri.value);
        C.uLuna.value.set(0.335 * R * k, -0.125 * R * k - 0.02 * (1 - k), R); livello(R);
        if (q > 0.88) C.uT.value = s.t;
      },
    };
    return istanza;
  },
};

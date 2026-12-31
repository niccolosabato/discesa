/* Il sogno. Quattro visioni che si aprono l'una dentro l'altra:
   la luna che respira, la città che si ripiega, il fiore infinito, la città di notte con qualcuno che si avvicina solo se non lo si guarda.
   Ogni visione ha il suo shader; nei passaggi ciascuno scarta i punti dell'altro, così se ne paga uno solo. */
import { VERT, volume } from './sogno/comune.js';
import { cuoci, VEGLIA } from './sogno/luna.js';
import { CIELO } from './sogno/cielo.js';
import { CITTA } from './sogno/citta.js';
import { FIORE } from './sogno/fiore.js';
import { FIGURA } from './sogno/figura.js';
import { scolpisci } from './sogno/velata.js';
import { pesci } from './sogno/pesci.js';
import { sgrossa } from '../sgrossa.js';

/* fra -1 e 1, sempre uguale per lo stesso numero */
const caso1 = (n) => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const tra = (v, a, b) => { const x = lim((v - a) / (b - a)); return x * x * (3 - 2 * x); };
const mix = (a, b, k) => a + (b - a) * k;
/* la figura non si vede mai muovere: cambia posto solo mentre le palpebre sono chiuse. PASSI è quanto è vicina a ogni battito di ciglia
   (0 lontana, 1 addosso), ATTESE i secondi fra uno e l'altro, volutamente irregolari; fissandola gli occhi cedono dopo FISSA_S */
const PASSI = [0, 0.30, 0.52, 0.70, 0.88], ATTESE = [3.4, 2.6, 4.2, 1.7, 3.0], FISSA_S = 4.2, VUOTO_S = 4.6, URLO_S = 1.15, BUIO_S = 1.1, SCIOGLI_S = 1.6, LONTANA = 0.015, ADDOSSO = 0.15;

export default {
  durata: 76,
  async crea({ THREE, motore, stato }) {
    const scena = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, stato.rapporto, 0.1, 100);
    const tR = volume(THREE), rtL = await cuoci({ THREE, renderer: motore.renderer, tR, telefono: stato.telefono }), rtV = await scolpisci({ THREE, renderer: motore.renderer, tR });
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
    const citta = visione(CITTA, 1, { uCurl: 0.1, uTorci: 0, uPorte: 0, uSim: 1, uPorta: 1, uNotte: 0 });
    const fiore = visione(FIORE, 2, { uRot: 0, uFebbre: 0, uSguardo: new THREE.Vector2() });
    const figura = visione(FIGURA, 3, { uVede: 0, uVeste: 1, uPalp: 0, uPende: 0.2, uUrla: 0, tV: rtV.texture });
    Object.assign(figura.material, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    const veglia = visione(VEGLIA, 4, { uSciogli: 1 }); veglia.material.transparent = true;   // dopo la figura
    const branco = pesci(THREE, tR, stato.telefono ? 9 : 14); scena.add(branco);
    const raggi = [await sgrossa(motore.renderer, scena, camera, citta, stato), await sgrossa(motore.renderer, scena, camera, fiore, stato)];
    /* compilazione anticipata per il bersaglio lineare in cui disegna il motore */
    const finto = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
    motore.renderer.setRenderTarget(finto); const pronta = motore.renderer.compileAsync(scena, camera); motore.renderer.setRenderTarget(null);
    await pronta.catch(() => {}); finto.dispose();

    let vivo = false, dist = 0, giro = 0, fv = 0, fase = 0, tf = 0, pFermo = 0, respiro = -1;
    const E = new THREE.Euler(), M4 = new THREE.Matrix4();
    /* dettaglio della texture scelto a mano: la pelle spostata non lascia cuciture */
    const livello = (R) => { C.uLod.value = Math.max(0, Math.log2(rtL.width / 2.04 / (R * motore.renderer.domElement.height * 0.75))); };
    /* chi si avvicina. fase: 0 niente, 1 si avvicina, 2 addosso e poi buio, 3 la città si scioglie attorno alla luna */
    const lei = { u: 0, x: 0, y: 0, vx: 0, vy: 0, lato: 1, vista: false, fissa: 0, vede: 0, cuore: 0, palp: 0, blocco: 0, teso: 0, n: 0, conta: 0, batte: -1, ciglia: [0.1, 0.1, 0.1], mosso: false, sparita: false, alito: false, pende: 0.2 }, dir = new THREE.Vector3(), inv = new THREE.Matrix3();
    const altrove = () => { lei.lato = -lei.lato; lei.vx = lei.lato * (0.20 + Math.random() * 0.12); lei.vy = 0.02 + Math.random() * 0.10; };
    const chiudi = () => { if (fase) { fase = 0; motore.riprendi(); } };
    const istanza = {
      scena, camera, adattabile: true,
      eventi: [
        { p: 0.165, fa() { motore.effetto('respiro'); } },
        { p: 0.235, fa() { motore.effetto('sub', 0.8); } },
        { p: 0.36, fa() { motore.effetto('colpo', 0.4); } },
        { p: 0.462, fa() { motore.effetto('vetro'); } },
        { p: 0.55, fa() { motore.effetto('apparizione'); } },
        { p: 0.62, fa() { motore.effetto('vetro', 0.6); } },
        { p: 0.7, fa(s) { chiudi(); motore.ferma(); fase = 1; tf = 0; pFermo = s.p = istanza.p; Object.assign(lei, { u: 0, vista: false, fissa: 0, vede: 0, cuore: 0, palp: 0, blocco: 0, teso: 0, n: 0, conta: 0, batte: -1, mosso: false, sparita: false, alito: false, pende: 0.2, lato: Math.random() < 0.5 ? 1 : -1 }); altrove(); lei.x = lei.vx; lei.y = lei.vy; motore.scrivi('Non perderla di vista', { dove: 'alto', piccola: true, dura: 4 }); } },
        { p: 0.883, fa() { motore.effetto('apparizione'); } },
        { p: 0.93, fa() { motore.effetto('sub'); } },
      ],
      entra() { vivo = true; },
      esci() { vivo = false; chiudi(); },
      distruggi() { tR.dispose(); rtL.dispose(); rtV.dispose(); raggi.forEach((r) => r.libera()); },
      aggiorna(s) {
        const p = s.p, calma = s.calma, dt = s.dt, o = s.post, asp = s.rapporto, stretto = asp < 0.8;
        /* la figura ha un tempo proprio: qui p è fermo */
        if (fase) { tf += dt; if (Math.abs(p - pFermo) > 1e-5) chiudi(); }                 // si è saltati altrove
        const notte = p >= 0.655 && (p < 0.82 || fase > 0) && p < 0.883;
        fv += (s.vel - fv) * (1 - Math.exp(-dt * 3));
        const lento = calma ? 0.45 : 1;

        C.uAsp.value = asp; C.uT.value = s.t;
        cielo.visible = p < 0.25; citta.visible = (p >= 0.165 && p < 0.485) || notte; fiore.visible = p >= 0.445 && p < 0.7 && !fase;
        veglia.visible = fase === 3 || (!fase && p >= 0.8); figura.visible = fase > 0;
        branco.visible = p < 0.235;

        /* sguardo e campo visivo: premendo il mondo si stira */
        const amp = p < 0.25 ? 0.16 : mix(0.34, 0.05, fase ? lei.blocco : 0);   // più lei è vicina, meno il corpo risponde: restano solo gli occhi
        E.set(s.mouse.y * amp * 0.7, -s.mouse.x * amp, calma || p < 0.25 ? 0 : -s.mouse.x * 0.12, 'YXZ');
        C.uCam.value.setFromMatrix4(M4.makeRotationFromEuler(E));
        if (cielo.visible) { E.x += 0.17; cielo.u.uCam.value.setFromMatrix4(M4.makeRotationFromEuler(E)); }   // sguardo un po' alzato, verso la luna
        camera.quaternion.setFromEuler(E);
        const fov = (stretto ? 78 : 62) + fv * (calma ? 6 : 26); camera.fov = fov; camera.updateProjectionMatrix(); C.uFov.value = Math.tan(fov * Math.PI / 360); for (const r of raggi) r.tangente = C.uFov.value;

        if (p < 0.25) this.lunaChiama(s, p, asp, lento);
        if (notte) this.cittaDiNotte(s, p, asp, lento);
        else if (citta.visible) {
          const u = citta.u; dist += p >= 0.25 || !cielo.visible ? (0.7 + fv * 7.5) * dt * lento : (1 + fv * 3) * dt * lento;
          u.uCurl.value = mix(0.05, 1, tra(p, 0.225, 0.325)); u.uTorci.value = (calma ? 0.02 : 0.055) * tra(p, 0.30, 0.40) * Math.sin(s.t * 0.12 * lento + 1);
          u.uPorta.value = 1; u.uNotte.value = 0; u.uKi.value = 1; u.uPorte.value = tra(p, 0.35, 0.39); u.uSim.value = calma ? 1 : 1 - tra(p, 0.405, 0.462) * 0.86; u.uKo.value = lim((p - 0.445) / 0.04);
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
        if (veglia.visible) this.lunaDesta(s, p, asp, stretto);
        if (p >= 0.82 && !fase) {
          const v = tra(p, 0.88, 0.95);
          o.bagliore = mix(0.22, 0.7, v); o.soglia = 0.9; o.scia = calma ? 0 : 0.55 * v * tra(p, 0.93, 0.97); o.sciaZoom = 0.03; o.aberrazione = v * (0.4 + fv); o.grana = 0.05 * v; o.vignetta = 0.3; o.lente = 0.3 * v * fv; o.specchi = 0; o.giro = 0; o.tinta = 0; o.saturazione = 1;
        }
      },
      /* la città di notte: si continua a cadere, piano, e lei scende insieme a chi guarda */
      cittaDiNotte(s, p, asp, lento) {
        const u = citta.u, dt = s.dt, o = s.post, calma = s.calma, v = lei.vista && fase === 1 ? 0.25 : 1;
        dist += (0.35 + fv * 2) * dt * lento * v;
        u.uCurl.value = 1; u.uTorci.value = 0.03; u.uPorte.value = 0; u.uPorta.value = 0; u.uSim.value = 1; u.uKo.value = 0; u.uNotte.value = 1; u.uKi.value = lim((p - 0.662) / 0.036); C.uBocca.value = 0; C.uApri.value = 0; C.uFiato.value = 0;
        let teso = 0;
        if (fase) {
          lei.blocco += ((fase === 1 ? Math.min(1, 0.25 + lei.u) : 1) - lei.blocco) * (1 - Math.exp(-dt * 0.8));
          const R1 = Math.min(0.70, asp * 0.94), stretta = Math.min(1, asp), f = figura.u;
          let R = LONTANA * Math.pow(ADDOSSO / LONTANA, lei.u), palp = 0;
          if (fase === 1) {
            /* dove cade sullo schermo: la direzione è fissa nella città, girandosi si sposta */
            dir.set(lei.x * 2 * C.uFov.value, lei.y * 2 * C.uFov.value, -1).applyMatrix3(inv.copy(C.uCam.value).transpose());
            const qx = dir.x / -dir.z / 2 / C.uFov.value, qy = dir.y / -dir.z / 2 / C.uFov.value, lato = Math.max(0, asp * 0.5 - R * 0.95);   // su uno schermo stretto il volto resta intero
            C.uLuna.value.set(lim(qx, -lato, lato), qy, R);
            /* guardata = il puntatore è su di lei, corpo compreso; per uscirne serve un po' di più che per entrarci */
            const dx = s.mouseVero.x * asp / 2 - C.uLuna.value.x, dy = s.mouseVero.y / 2 - qy, giu = lim(-dy, 0, R * 3), presa = (0.07 + R * 1.05) * (lei.vista ? 1.3 : 1);
            const vista = !lei.sparita && lei.batte < 0 && tf > 0.8 && Math.hypot(dx, dy + giu) < presa;
            lei.vista = vista; lei.fissa = vista ? lei.fissa + dt : 0;
            lei.vede = lei.sparita ? 0 : lei.n ? 1 : lei.vede + (1 - lei.vede) * (1 - Math.exp(-dt * 2));
            /* fissata piega la testa, pianissimo: è l'unica cosa che si vede succedere */
            lei.pende += ((vista ? 0.50 : 0.20) - lei.pende) * (1 - Math.exp(-dt * (vista ? 0.35 : 0.1)));
            lei.teso += ((lei.sparita ? 0 : lei.u) - lei.teso) * (1 - Math.exp(-dt * (lei.sparita ? 0.9 : 3)));
            /* le palpebre: [si chiudono, stanno chiuse, si riaprono] in secondi */
            if (lei.batte < 0) {
              if (tf > 2) lei.conta += dt * (vista ? 0.4 : 1);
              const cede = lei.fissa > FISSA_S, basta = lei.conta > (lei.sparita ? VUOTO_S : ATTESE[lei.n]);
              if (lei.sparita && !lei.alito && lei.conta > 1.9) { lei.alito = true; motore.effetto('alito', 1); }
              if (cede || basta) { lei.batte = 0; lei.mosso = false; lei.ciglia = lei.sparita ? [1.5, 1.0, 9] : cede ? [0.7, 0.45, 0.3] : [0.10, 0.13, 0.20]; }
            } else {
              lei.batte += dt; const [a, b, c] = lei.ciglia;
              if (!lei.mosso && lei.batte > a + b * 0.6 && !lei.sparita) {
                lei.mosso = true; lei.conta = lei.fissa = 0; altrove(); lei.x = lei.vx * stretta; lei.y = lei.vy; lei.pende = 0.2;
                if (++lei.n >= PASSI.length) { lei.sparita = true; lei.vede = 0; } else { lei.u = PASSI[lei.n]; if (lei.n > 1) motore.effetto('passo', 0.4 + 0.6 * lei.u); }
              }
              palp = lei.batte < a ? tra(lei.batte, 0, a) : 1 - tra(lei.batte, a + b, a + b + c);
              if (lei.sparita && lei.batte > a + b && lei.mosso === false) { fase = 2; tf = 0; motore.effetto(calma ? 'sub' : 'urlo', calma ? 0.6 : 1); }
              else if (lei.batte > a + b + c) lei.batte = -1;
            }
            /* il battito accelera quando è vicina, mai oltre due al secondo; quando sparisce si ferma anche lui */
            if (!lei.sparita) { lei.cuore += dt * (0.7 + 1.1 * lei.u); if (lei.cuore > 1) { lei.cuore -= 1; if (vivo && tf > 1.5) motore.effetto('battito', 0.5 + 0.5 * lei.u); } }
            const pesa = (0.14 + 0.10 * lei.teso + 0.03 * Math.sin(s.t * 1.1) + 0.26 * tra(lei.fissa, 1.5, FISSA_S)) * tra(tf, 0, 2.5);
            lei.palp += (pesa - lei.palp) * (1 - Math.exp(-dt * 3)); palp = Math.max(lei.palp, palp); f.uVeste.value = 1; f.uUrla.value = 0; f.uPende.value = lei.pende;
          }
          if (fase === 2) {
            /* addosso, poi le palpebre si richiudono e nel buio il telo lascia il posto alla luna */
            const k = lim(tf / URLO_S), urla = tf < URLO_S + 0.12, w = Math.floor(tf * 22), scossa = calma ? 0 : 1; teso = lei.teso = 1;
            if (urla) {
              R = Math.min(0.60, asp * 0.78) * mix(0.58, 1, k < 0.55 ? 0.35 * tra(k, 0, 0.2) : 0.35 + 0.65 * tra(k, 0.55, 0.68)) * (1 + 0.03 * scossa * caso1(w));   // appare, resta, poi scatta in avanti
              C.uLuna.value.set(-0.10 * stretta + 0.018 * scossa * caso1(w + 7), 0.22 * R + 0.016 * scossa * caso1(w + 13), R); f.uPende.value = 0.42 + 0.10 * scossa * caso1(w + 29);
            } else { R = R1; C.uLuna.value.set(0, -0.02, R); }
            /* prima fissa, poi la bocca cede mentre scatta */
            C.uApri.value = urla ? 1.25 : 0; C.uBocca.value = urla ? 0.25 + 0.75 * tra(k, 0.42, 0.62) : 0; if (urla) C.uPup.value = 0.012;
            f.uVeste.value = urla ? 1 : 0; f.uUrla.value = urla ? 1 : 0;
            palp = Math.max(1 - tra(tf, 0, calma ? 0.5 : 0.06), tra(tf, URLO_S, URLO_S + 0.09)); lei.palp = 1;
            if (tf > URLO_S + BUIO_S) { fase = 3; tf = 0; motore.effetto('apparizione', 0.7); }
          }
          if (fase === 3) { R = R1; C.uLuna.value.set(0, -0.02, R); f.uVeste.value = f.uUrla.value = 0; lei.palp *= Math.exp(-dt * 2); palp = lei.palp; }
          teso = lei.teso; u.uNotte.value = 1 + 0.32 * tra(teso, 0.2, 1);   // le finestre si spengono, la città sprofonda
          f.uPalp.value = palp < 0.004 ? 0 : palp; f.uVede.value = fase === 1 ? lei.vede : 1; livello(R);
          if (fase === 3 && tf > SCIOGLI_S) { chiudi(); istanza.p = 0.872; figura.visible = citta.visible = false; }
        }
        o.bagliore = 0.7; o.soglia = 0.8; o.vignetta = 0.45 + 0.25 * teso * (fase === 3 ? 0 : 1); o.saturazione = 0.95 - 0.25 * (lei.vista && fase === 1 ? 1 : 0); o.scia = s.calma || fase === 2 ? 0 : 0.2; o.sciaZoom = 0.008; o.aberrazione = 0.1 + (fase === 2 && !s.calma ? 0.6 : 0.35 * teso) * (fase === 3 ? 0 : 1); o.grana = 0.06; o.lente = 0.1;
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
      /* ultima: apre gli occhi e ci si cade dentro */
      lunaDesta(s, p, asp, stretto) {
        const u = veglia.u; u.uSciogli.value = fase ? lim(tf / SCIOGLI_S) : lim((p - 0.8) / 0.018);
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

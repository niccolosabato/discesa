/* Primo mondo: un occhio enorme. Ci si avvicina, si vola fra le fibre
   dell'iride, si precipita nella pupilla fino alla retina. */
import { trame } from './occhio/trame.js';
import { VERT, FRAG, POLVERE_V, POLVERE_F, LUCI_V, LUCI_F } from './occhio/ombre.js';

const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ss = (a, b, x) => { x = lim((x - a) / (b - a)); return x * x * (3 - 2 * x); };

/* rotta della camera: p, y, z, sguardo y, sguardo z (la prima quota dipende dallo schermo) */
const ROTTA = [
  [0, 0, 0, 0, 0],
  [0.10, -0.05, 1.75, 0, 0],
  [0.18, -0.52, 0.82, -0.05, 0],
  [0.255, -0.93, 0.36, -0.02, 0.02],
  [0.34, -0.80, 0.235, 0, 0.03],
  [0.43, -0.58, 0.225, 0, -0.03],
  [0.50, -0.34, 0.25, 0, -0.35],
  [0.55, -0.12, 0.17, 0, -1.2],
  [0.60, -0.01, -0.35, 0, -3],
  [0.68, 0, -1.1, 0, -5],
  [1, 0, -4, 0, -9],
];
function rotta(p, j, H0) {
  let i = 0; while (i < ROTTA.length - 2 && p > ROTTA[i + 1][0]) i++;
  const v = (k) => (k === 0 && j === 2 ? H0 : ROTTA[k][j]), x = (k) => ROTTA[k][0];
  const tan = (k) => (k <= 0 || k >= ROTTA.length - 1 ? 0 : (v(k + 1) - v(k - 1)) / (x(k + 1) - x(k - 1)));
  const d = x(i + 1) - x(i), u = lim((p - x(i)) / d), u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * v(i) + (u3 - 2 * u2 + u) * d * tan(i) + (3 * u2 - 2 * u3) * v(i + 1) + (u3 - u2) * d * tan(i + 1);
}

export default {
  durata: 24,
  async crea({ THREE, motore, stato }) {
    const scena = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, 0.01, 60);
    const T = trame(THREE, motore.renderer, stato.telefono);
    const v = (x) => ({ value: x });
    const U = {
      uInv: v(camera.projectionMatrixInverse), uMondo: v(camera.matrixWorld), uRo: v(camera.position), uG: v(new THREE.Matrix3()),
      tR: v(T.rilievo), tC: v(T.colore), tP: v(T.pelle), tV: v(T.vasi), tL: v(T.ciglia), uNu: v(T.larga),
      uT: v(0), uRp: v(0.3), uAmp: v(0.07), uCan: v(0), uPix: v(0.001), uAperto: v(0), uCorsa: v(0), uFili: v(0), uRet: v(0), uFondo: v(0), uVel: v(0),
      uBat: v(0), uDentro: v(0), uLid: v(0), uSguY: v(0), uImm: v(0), uCorn: v(1),
      uForza: v(0), uAlt: v(720), uS: v(0), uR: v(0), uRiempi: v(0), uAsp: v(1), uGrano: v(0.006), uW: v(new THREE.Vector2(1, 1)),
    };
    const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    const fasi = [0, 1, 2].map((f) => {
      const m = new THREE.Mesh(tri, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: U, defines: { FASE: f }, depthTest: false, depthWrite: false }));
      m.frustumCulled = false; m.renderOrder = 0; scena.add(m); return m;
    });
    const luce = { uniforms: U, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor };

    /* pulviscolo */
    const nP = 2600, pp = new Float32Array(nP * 3), ps = new Float32Array(nP * 4);
    for (let i = 0; i < nP; i++) { const a = Math.random() * 6.283, r = 0.2 + Math.random() * 1.0; pp.set([Math.cos(a) * r, Math.sin(a) * r, 0.05 + Math.random() * 0.4], i * 3); ps.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4); }
    const gP = new THREE.BufferGeometry(); gP.setAttribute('position', new THREE.BufferAttribute(pp, 3)); gP.setAttribute('aS', new THREE.BufferAttribute(ps, 4));
    const polvere = new THREE.Points(gP, new THREE.ShaderMaterial({ vertexShader: POLVERE_V, fragmentShader: POLVERE_F, ...luce })); polvere.frustumCulled = false; polvere.renderOrder = 1; scena.add(polvere);

    /* immagine capovolta fatta di luci */
    const iw = 512, ih = 320, dati = T.paesaggio(iw, ih), gx = stato.telefono ? 176 : 264, gy = stato.telefono ? 110 : 165;
    const aP = [], aC = [], aS = [], col = new THREE.Color();
    for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) {
      const x = (i + 0.5 + (Math.random() - 0.5) * 0.8) / gx, y = (j + 0.5 + (Math.random() - 0.5) * 0.8) / gy, X = x * 2 - 1, Y = 1 - y * 2;
      if (X * X * 0.95 + Y * Y > 1.04 - 0.42 * Math.random() ** 2.5) continue;   /* campo tondo, come la retina */
      const k = (Math.min(ih - 1, y * ih | 0) * iw + Math.min(iw - 1, x * iw | 0)) * 4;
      col.setRGB(dati[k] / 255, dati[k + 1] / 255, dati[k + 2] / 255, THREE.SRGBColorSpace);
      if (col.r + col.g + col.b < 0.03) continue;
      aP.push(X, Y); aC.push(col.r, col.g, col.b); aS.push(Math.random(), Math.random(), Math.random(), Math.random());
    }
    const gL = new THREE.InstancedBufferGeometry(); gL.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); gL.setIndex([0, 1, 2, 0, 2, 3]);
    gL.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(aP), 2)); gL.setAttribute('aC', new THREE.InstancedBufferAttribute(new Float32Array(aC), 3)); gL.setAttribute('aS', new THREE.InstancedBufferAttribute(new Float32Array(aS), 4));
    gL.instanceCount = aP.length / 2;
    const luci = new THREE.Mesh(gL, new THREE.ShaderMaterial({ vertexShader: LUCI_V, fragmentShader: LUCI_F, side: THREE.DoubleSide, ...luce })); luci.frustumCulled = false; luci.renderOrder = 2; scena.add(luci);

    /* stato dell'occhio */
    const mira = new THREE.Vector3(), eul = new THREE.Euler(0, 0, 0, 'YXZ'), m4 = new THREE.Matrix4();
    let fx = 0, fy = 0, ex = 0, ey = 0, ultima = 0, attesaMicro = 1, mx = 0, my = 0;
    let rp = 0.36, vp = 0, batti = 3.2, blink = -1, doppio = false, corsa = 0, primaBat = 0;

    function sguardo(s) {
      const amp = 1 - ss(0.02, 0.1, s.p), k = s.calma ? 0.5 : 1;
      const tx = s.mouseVero.x * 0.17 * k, ty = s.mouseVero.y * 0.095 * k;
      ultima += s.dt;
      if (ultima > attesaMicro) {   /* piccole saccadi spontanee; ogni tanto uno sguardo altrove */
        const via = Math.random() < 0.16 && s.mossa < 0.05; const g = (via ? 0.07 : 0.016) * k;
        mx = (Math.random() - 0.5) * 2 * g; my = (Math.random() - 0.5) * 1.3 * g; attesaMicro = via ? 0.5 + Math.random() * 0.5 : 0.7 + Math.random() * 1.8; fx = tx + mx; fy = ty + my; ultima = 0;
      } else if (ultima > 0.17 && Math.hypot(tx + mx - fx, ty + my - fy) > 0.02) { fx = tx + mx; fy = ty + my; ultima = 0; }
      const v = 1 - Math.exp(-s.dt * (s.calma ? 9 : 34)); ex += (fx - ex) * v; ey += (fy - ey) * v;
      const tr = s.calma ? 0 : 0.0008;   /* tremore */
      eul.set(-(ey + tr * Math.sin(s.t * 47)) * amp, (ex + tr * Math.sin(s.t * 39 + 1)) * amp, 0);
      m4.makeRotationFromEuler(eul); U.uG.value.setFromMatrix4(m4); U.uSguY.value = ey * amp * 1.8;
    }

    function palpebre(s) {
      if (s.t >= batti && blink < 0 && s.p < 0.05) { blink = 0; }
      let ap = ss(0.15, 2.1, s.t);
      if (blink >= 0) {
        blink += s.dt * (s.calma ? 0.7 : 1);
        const chiuso = blink < 0.17 ? ss(0, 0.17, blink) : 1 - ss(0.24, 0.72, blink);
        ap *= 1 - chiuso; if (blink > 0.72) { blink = -1; doppio = !doppio && Math.random() < 0.22; batti = s.t + (doppio ? 0.12 : 3 + Math.random() * 4.5); }
      }
      U.uAperto.value = Math.max(ap * (1 + 0.012 * Math.sin(s.t * 1.1)) - 0.10 * s.mossa, 0) * (1 - ss(0.03, 0.08, s.p)) + ss(0.03, 0.08, s.p);
    }

    return {
      scena, camera,
      aggiorna(s) {
        const p = s.p, asp = s.rapporto, stretto = lim((1 - asp) / 0.5);
        /* ottica */
        const fv = ss(0.10, 0.27, p), f0 = 40, f1 = 64 + 14 * stretto, f2 = 74 + 12 * stretto;
        let fov = f0 + (f1 - f0) * fv + (f2 - f1) * ss(0.5, 0.6, p); fov += (s.calma ? 2 : 11) * (s.vel - 0.22) * ss(0.08, 0.2, p) + 14 * ss(0.92, 1, p);
        const tg0 = Math.tan(f0 * Math.PI / 360), H0 = 1 / (tg0 * Math.min(0.72, 0.90 * asp));
        const tg = Math.tan(fov * Math.PI / 360);
        camera.fov = fov;
        /* distanza percorsa */
        corsa = (corsa + s.dt * (0.35 + 2.1 * s.vel) * (s.calma ? 0.5 : 1)) % 1000;
        /* rotta */
        const resp = Math.sin(s.t * 0.5) * 0.012 * (1 - ss(0.02, 0.1, p));
        const y = rotta(p, 1, H0), z = rotta(p, 2, H0) * (1 + resp), volo = ss(0.12, 0.26, p) * (1 - ss(0.46, 0.56, p)), giu = ss(0.52, 0.6, p);
        const k = s.calma ? 0.4 : 1;
        camera.position.set(volo * k * (0.05 * s.mouse.x + 0.028 * Math.sin(s.t * 0.55)) + giu * k * (0.06 * s.mouse.x + 0.03 * Math.sin(s.t * 0.7)), y + giu * k * (0.05 * s.mouse.y + 0.03 * Math.cos(s.t * 0.6)), z + volo * 0.03 * s.mouse.y * k);
        mira.set(volo * s.mouse.x * 0.10 * k, rotta(p, 3, H0) + giu * camera.position.y, rotta(p, 4, H0));
        if (giu > 0) mira.x += camera.position.x * giu;
        /* l'alto dello schermo passa con continuità da y a z */
        camera.up.set(0, 1, 0); camera.lookAt(mira);
        const rollio = k * (volo * (-s.mouse.x * 0.10 + 0.05 * Math.sin(s.t * 0.37)) + giu * (0.25 * Math.sin(s.t * 0.21) + 0.10 * s.mouse.x));
        if (rollio) camera.rotateZ(rollio);
        camera.updateProjectionMatrix(); camera.updateMatrixWorld();

        sguardo(s); palpebre(s);

        /* pupilla: molla che si stringe se il puntatore corre e si allarga cadendo */
        const sveglio = 1 - ss(0.12, 0.24, p);
        const vuole = 0.31 + sveglio * (0.018 * Math.sin(s.t * 0.9) + 0.012 * Math.sin(s.t * 2.3 + 1) - 0.13 * Math.min(1, s.mossa * 1.6) + 0.17 * (s.premuto ? 1 : 0) + 0.08 * lim((s.vel - 0.22) / 0.78));
        vp += ((vuole - rp) * 60 - vp * 11) * s.dt; rp = lim(rp + vp * s.dt, 0.15, 0.58);

        const battito = s.t * 1.05 % 1, bat = Math.exp(-Math.pow((battito - 0.12) * 9, 2)) + 0.6 * Math.exp(-Math.pow((battito - 0.38) * 9, 2));
        if (p > 0.58 && p < 0.8 && battito < primaBat) motore.effetto('battito', 0.5); primaBat = battito;

        const u = U;
        u.uT.value = s.t % 3600; u.uRp.value = rp; u.uCorsa.value = corsa; u.uVel.value = s.vel; u.uBat.value = bat;
        u.uPix.value = 2 * tg / Math.max(1, s.h * 0.7); u.uAlt.value = s.h; u.uAsp.value = asp;
        u.uCan.value = ss(0.13, 0.27, p) * (1 - 0.4 * ss(0.48, 0.55, p)); u.uAmp.value = 0.085 + 0.055 * ss(0.12, 0.27, p);
        u.uDentro.value = ss(0.03, 0.095, p); u.uLid.value = ss(0.015, 0.1, p); u.uCorn.value = 1 - ss(0.05, 0.1, p);
        u.uFili.value = ss(0.30, 0.50, p) * (1 - ss(0.60, 0.67, p)) + 0.35 * ss(0.86, 0.97, p);
        u.uRet.value = ss(0.565, 0.65, p) * (1 - 0.72 * ss(0.68, 0.74, p)) * (1 - 0.6 * ss(0.86, 0.95, p));
        u.uFondo.value = 0.10 * ss(0.5, 0.6, p) * (1 - ss(0.68, 0.72, p)) + ss(0.86, 1, p);
        u.uForza.value = ss(0.12, 0.2, p) * (1 - ss(0.5, 0.56, p));
        u.uS.value = lim((p - 0.645) / 0.115); u.uRiempi.value = ss(0.755, 0.84, p); u.uR.value = lim((p - 0.835) / 0.11);
        const hy = Math.min(0.98 * tg * 2.4, 1.02 * tg * asp * 2.4 / 1.5); u.uW.value.set(hy * 1.5, hy); u.uGrano.value = 0.0062 * Math.max(0.6, hy / (0.8 * tg * 2.4));

        const f = p < 0.1 ? 0 : p < 0.575 ? 1 : 2; fasi.forEach((m, i) => { m.visible = i === f; });
        polvere.visible = u.uForza.value > 0; luci.visible = p > 0.645;

        const P = s.post, vola = ss(0.12, 0.26, p), dentro = ss(0.5, 0.62, p), piove = ss(0.86, 0.97, p);
        P.bagliore = 0.5 + 0.35 * vola + 0.2 * piove; P.soglia = 0.95 - 0.2 * vola;
        P.scia = vola * (0.10 + 0.30 * (1 - dentro) * lim((s.vel - 0.22) / 0.78)) + 0.10 * dentro + 0.15 * piove;
        P.sciaZoom = p > 0.8 ? -0.012 : 0.012;
        P.aberrazione = 0.10 + 0.2 * vola * s.vel + 0.15 * piove; P.lente = -0.22 * dentro * s.vel;
        P.vignetta = 0.45; P.contrasto = 1.06; P.saturazione = 1.08; P.grana = 0.045;
      },
      eventi: [
        { p: 0.12, fa() { motore.effetto('respiro', 0.8); } },
        { p: 0.45, fa() { motore.scrivi('Quello che vedi arriva capovolto', { dove: 'alto', dura: 4 }); } },
        { p: 0.53, fa() { motore.effetto('sub', 1); } },
        { p: 0.72, fa() { motore.scrivi('Il resto lo inventa la mente', { dove: 'basso', dura: 4 }); } },
        { p: 0.88, fa() { motore.effetto('apparizione', 0.8); } },
      ],
      entra() { ultima = 0; batti = 3.2 + Math.random(); blink = -1; rp = 0.36; vp = 0; ex = ey = fx = fy = 0; },
      distruggi() { T.libera(); },
    };
  },
};

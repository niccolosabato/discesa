/* Costruisce nuvole di punti campionando superfici composte, con luce già calcolata nei colori. */

export const hex = (h) => [16, 8, 0].map((s) => { const c = ((h >> s) & 255) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
export const caso = (seme) => () => { seme = (seme + 0x6d2b79f5) | 0; let t = Math.imul(seme ^ (seme >>> 15), 1 | seme); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const TAU = Math.PI * 2;
export const HDR = 5;          // massimo codificabile nei colori
const codifica = (c) => Math.min(255, Math.sqrt(Math.max(0, c) / HDR) * 255);
const pausa = () => new Promise((r) => setTimeout(r, 0));

export class Cantiere {
  constructor(THREE, seme, luce) {
    this.T = THREE; this.r = caso(seme); this.luce = luce; this.pezzi = [];
    this.M = new THREE.Matrix4(); this.ogg = 0; this.oggetti = [{ x: 0, y: 0, z: 0 }]; this.Alt = null; this.moto = 0;
  }
  matrice({ x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1 }) {
    const T = this.T; return new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), typeof s === 'number' ? new T.Vector3(s, s, s) : new T.Vector3(...s));
  }
  con(t, fn) { const v = this.M; this.M = v.clone().multiply(this.matrice(t)); fn(); this.M = v; return this; }
  muove(k, fn) { const v = this.moto; this.moto = k; fn(); this.moto = v; }
  /* un oggetto che può ricomporsi altrove: perno, spostamento, rotazione, scala del secondo ricordo */
  oggetto({ perno = [0, 0, 0], sposta = [0, 0, 0], gira = [0, 0, 0], scala = 1 }, fn) {
    const T = this.T, [a, b, c] = perno, vo = this.ogg, va = this.Alt;
    const A = this.matrice({ x: a + sposta[0], y: b + sposta[1] * 0.45, z: c + sposta[2], rx: gira[0] * 0.6, ry: gira[1] * 0.8, rz: gira[2] * 0.6, s: scala }).multiply(new T.Matrix4().makeTranslation(-a, -b, -c));
    this.Alt = this.M.clone().multiply(A).multiply(this.M.clone().invert()).elements.slice();
    this.ogg = this.oggetti.length; const p = new T.Vector3(a, b, c).applyMatrix4(this.M); this.oggetti.push({ x: p.x, y: p.y, z: p.z });
    fn(); this.ogg = vo; this.Alt = va;
  }
  pezzo(area, prendi, col, o = {}) {
    const e = this.M.elements, sc = Math.cbrt(Math.abs(this.M.determinant()));
    this.pezzi.push({ area: area * sc * sc, prendi, col, dens: o.dens ?? 1, emi: o.emi ?? 0, liscio: o.liscio ?? 0, col2: o.col2, M: e.slice(), Alt: this.Alt, ogg: this.ogg, moto: o.moto ?? this.moto, grana: o.grana ?? 1 });
    return this;
  }

  /* ---- forme ---- */
  quad(o, a, b, col, op) {
    const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...n), buco = op?.buco;
    return this.pezzo(l * (op?.pieno ?? 1), (r, q) => {
      let u, v, k = 0; do { u = r(); v = r(); } while (buco && buco(u, v) && ++k < 40);
      q.x = o[0] + a[0] * u + b[0] * v; q.y = o[1] + a[1] * u + b[1] * v; q.z = o[2] + a[2] * u + b[2] * v;
      q.nx = n[0] / l; q.ny = n[1] / l; q.nz = n[2] / l; q.u = u; q.v = v;
    }, col, op);
  }
  box(cx, cy, cz, sx, sy, sz, col, op = {}) {
    const A = [sy * sz, sx * sz, sx * sy], tot = 2 * (A[0] + A[1] + A[2]), S = [sx, sy, sz], filo = op.filo ?? Math.min(0.03, Math.min(sx, sy, sz) * 0.25);
    return this.pezzo(tot, (r, q) => {
      let k = r() * tot / 2, f = 0; while (f < 2 && k > A[f]) k -= A[f++];
      const s = r() < 0.5 ? -1 : 1, p = [r() - 0.5, r() - 0.5, r() - 0.5]; p[f] = s * 0.5;
      const i = (f + 1) % 3, j = (f + 2) % 3, bordo = Math.min((0.5 - Math.abs(p[i])) * S[i], (0.5 - Math.abs(p[j])) * S[j]);
      q.x = cx + p[0] * sx; q.y = cy + p[1] * sy; q.z = cz + p[2] * sz; q.nx = q.ny = q.nz = 0; q[['nx', 'ny', 'nz'][f]] = s;
      q.u = p[i] + 0.5; q.v = p[j] + 0.5; if (bordo < filo) q.b = 1.7;
    }, col, op);
  }
  /* tronco di cono fra due punti */
  cil(a, b, r1, r2, col, op) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1e-6, w = d.map((x) => x / L);
    const t = Math.abs(w[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    let e = [w[1] * t[2] - w[2] * t[1], w[2] * t[0] - w[0] * t[2], w[0] * t[1] - w[1] * t[0]]; const le = Math.hypot(...e); e = e.map((x) => x / le);
    const f = [w[1] * e[2] - w[2] * e[1], w[2] * e[0] - w[0] * e[2], w[0] * e[1] - w[1] * e[0]], area = Math.PI * (r1 + r2) * L;
    return this.pezzo(Math.max(area, 1e-5), (r, q) => {
      const an = r() * TAU, v = r(), R = r1 + (r2 - r1) * v, c = Math.cos(an), s = Math.sin(an);
      q.nx = e[0] * c + f[0] * s; q.ny = e[1] * c + f[1] * s; q.nz = e[2] * c + f[2] * s;
      q.x = a[0] + d[0] * v + q.nx * R; q.y = a[1] + d[1] * v + q.ny * R; q.z = a[2] + d[2] * v + q.nz * R; q.u = an / TAU; q.v = v;
    }, col, op);
  }
  sfera(c, rx, ry, rz, col, op = {}) {
    const m = (rx * ry + ry * rz + rx * rz) / 3, y0 = op.da ?? -1, y1 = op.a ?? 1;
    return this.pezzo(4 * Math.PI * m * (y1 - y0) / 2, (r, q) => {
      const y = y0 + (y1 - y0) * r(), an = r() * TAU, k = Math.sqrt(1 - y * y), x = k * Math.cos(an), z = k * Math.sin(an);
      q.x = c[0] + x * rx; q.y = c[1] + y * ry; q.z = c[2] + z * rz; const l = Math.hypot(x / rx, y / ry, z / rz); q.nx = x / rx / l; q.ny = y / ry / l; q.nz = z / rz / l; q.u = an / TAU; q.v = y * 0.5 + 0.5;
    }, col, op);
  }
  disco(c, rx, rz, col, op = {}) {
    return this.pezzo(Math.PI * rx * rz, (r, q) => { const an = r() * TAU, R = Math.sqrt((op.r0 ?? 0) + (1 - (op.r0 ?? 0)) * r()); q.x = c[0] + Math.cos(an) * R * rx; q.y = c[1]; q.z = c[2] + Math.sin(an) * R * rz; q.nx = q.nz = 0; q.ny = 1; q.u = an / TAU; q.v = R; }, col, op);
  }
  tubo(punti, raggio, col, op) {
    for (let i = 1; i < punti.length; i++) { const f = (k) => (typeof raggio === 'function' ? raggio(k / (punti.length - 1)) : raggio); this.cil(punti[i - 1], punti[i], f(i - 1), f(i), col, op); }
    return this;
  }
  /* superficie qualsiasi (u,v) -> [x,y,z] */
  sup(f, col, op) {
    let area = 0; const n = 10, P = (i, j) => f(i / n, j / n);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = P(i, j), b = P(i + 1, j), c = P(i, j + 1); const u = b.map((x, k) => x - a[k]), v = c.map((x, k) => x - a[k]); area += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]); }
    return this.pezzo(area, (r, q) => {
      const u = r(), v = r(), a = f(u, v), b = f(u + 1e-3, v), c = f(u, v + 1e-3), p = b.map((x, k) => x - a[k]), t = c.map((x, k) => x - a[k]);
      const nx = p[1] * t[2] - p[2] * t[1], ny = p[2] * t[0] - p[0] * t[2], nz = p[0] * t[1] - p[1] * t[0], l = Math.hypot(nx, ny, nz) || 1;
      q.x = a[0]; q.y = a[1]; q.z = a[2]; q.nx = nx / l; q.ny = ny / l; q.nz = nz / l; q.u = u; q.v = v;
    }, col, op);
  }
  /* profilo di rivoluzione attorno a y: [[r, y], ...] */
  tornio(c, prof, col, op) { for (let i = 1; i < prof.length; i++) this.cil([c[0], c[1] + prof[i - 1][1], c[2]], [c[0], c[1] + prof[i][1] + 1e-4, c[2]], prof[i - 1][0], prof[i][0], col, op); return this; }
  /* punti liberi in un volume */
  polvere(peso, prendi, col, op) { return this.pezzo(peso, prendi, col, op); }

  /* ---- dalla forma ai punti, a piccoli passi per non bloccare il mondo in corso ---- */
  async finisci(N) {
    const { T, r, pezzi } = this, tot = pezzi.reduce((a, p) => a + p.area * p.dens, 0);
    const quanti = pezzi.map((p) => Math.max(3, Math.round(N * p.area * p.dens / tot))); N = quanti.reduce((a, b) => a + b, 0);
    const ordine = new Uint32Array(N).map((_, i) => i); for (let i = N - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0, t = ordine[i]; ordine[i] = ordine[j]; ordine[j] = t; }
    const A = new Float32Array(N * 3), B = new Float32Array(N * 3), CA = new Uint8Array(N * 4), CB = new Uint8Array(N * 4), X = new Float32Array(N * 3);
    const q = {}, L = [0, 0, 0]; let n = 0, ora = performance.now();
    for (let k = 0; k < pezzi.length; k++) {
      const P = pezzi[k], e = P.M, a = P.Alt, passo = Math.sqrt(P.area / quanti[k]);
      for (let i = 0; i < quanti[k]; i++) {
        q.b = 1; q.k = 1; q.nx = q.ny = q.nz = 0; q.u = q.v = 0; P.prendi(r, q);
        const x = e[0] * q.x + e[4] * q.y + e[8] * q.z + e[12], y = e[1] * q.x + e[5] * q.y + e[9] * q.z + e[13], z = e[2] * q.x + e[6] * q.y + e[10] * q.z + e[14];
        let nx = e[0] * q.nx + e[4] * q.ny + e[8] * q.nz, ny = e[1] * q.nx + e[5] * q.ny + e[9] * q.nz, nz = e[2] * q.nx + e[6] * q.ny + e[10] * q.nz; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
        const c = typeof P.col === 'function' ? P.col(q.u, q.v, q.x, q.y, q.z) : P.col, c2 = P.col2 ?? [c[0] * 0.42 + c[2] * 0.6 + 0.04, c[1] * 0.85 + c[0] * 0.12, c[2] * 0.45 + c[0] * 0.55];
        const o = ordine[n++], o3 = o * 3, o4 = o * 4, br = q.b * (0.82 + 0.36 * r());
        let x2 = x, y2 = y, z2 = z; if (a) { x2 = a[0] * x + a[4] * y + a[8] * z + a[12]; y2 = a[1] * x + a[5] * y + a[9] * z + a[13]; z2 = a[2] * x + a[6] * y + a[10] * z + a[14]; }
        A[o3] = x; A[o3 + 1] = y; A[o3 + 2] = z; B[o3] = x2; B[o3 + 1] = y2; B[o3 + 2] = z2;
        if (P.emi) { L[0] = L[1] = L[2] = P.emi; } else this.luce(x, y, z, nx, ny, nz, L);
        for (let j = 0; j < 3; j++) CA[o4 + j] = codifica(c[j] * L[j] * br);
        if (a && !P.emi) this.luce(x2, y2, z2, nx, ny, nz, L);
        for (let j = 0; j < 3; j++) CB[o4 + j] = codifica(c2[j] * L[j] * br);
        CA[o4 + 3] = CB[o4 + 3] = P.moto; X[o3] = passo * q.k * P.grana; X[o3 + 1] = P.ogg; X[o3 + 2] = r();
        if ((n & 511) === 0 && performance.now() - ora > 7) { await pausa(); ora = performance.now(); }
      }
    }
    const g = new T.BufferGeometry(), at = (nome, v, d, norm) => g.setAttribute(nome, new T.BufferAttribute(v, d, norm));
    at('position', A, 3); at('pos2', B, 3); at('colA', CA, 4, true); at('colB', CB, 4, true); at('misc', X, 3);
    g.boundingSphere = new T.Sphere(new T.Vector3(), 1e6); g.userData = { n: N, oggetti: this.oggetti.slice(0, 24) };
    this.pezzi = null; return g;
  }
}

/* luce: ambiente blu, lampade puntiformi, sole che entra dalle aperture */
export function illumina({ amb, punti = [], sole }) {
  return (x, y, z, nx, ny, nz, L) => {
    const su = 0.72 + 0.28 * ny; L[0] = amb[0] * su; L[1] = amb[1] * su; L[2] = amb[2] * su;
    const libero = nx === 0 && ny === 0 && nz === 0;
    for (const p of punti) {
      const dx = p.x - x, dy = p.y - y, dz = p.z - z, d = Math.hypot(dx, dy, dz) + 0.05, c = libero ? 0.6 : (nx * dx + ny * dy + nz * dz) / d, k = (c > 0 ? c : -c * 0.28) * p.forza / (1 + (d / p.raggio) ** 2);
      L[0] += p.col[0] * k; L[1] += p.col[1] * k; L[2] += p.col[2] * k;
    }
    if (sole) {
      const c = libero ? 0.7 : nx * sole.dir[0] + ny * sole.dir[1] + nz * sole.dir[2], k = (c > 0 ? c * 0.85 + 0.15 : -c * 0.2) * sole.forza * (sole.passa ? sole.passa(x, y, z) : 1);
      L[0] += sole.col[0] * k; L[1] += sole.col[1] * k; L[2] += sole.col[2] * k;
    }
  };
}

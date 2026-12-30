/* La figura intera: un corpo di punti e, dentro, le linee dello sguardo di chi visita. */
const curva = (P) => (v) => { if (v <= P[0][0]) return P[0].slice(1); for (let i = 1; i < P.length; i++) if (v <= P[i][0]) { let t = (v - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); t = t * t * (3 - 2 * t) * 0.5 + t * 0.5; return P[i - 1].slice(1).map((a, k) => a + (P[i][k + 1] - a) * t); } return P.at(-1).slice(1); };
/* busto: quota (dal basso), mezza larghezza, mezza profondità */
const BUSTO = curva([[-94, 9, 7], [-86, 16, 10.5], [-78, 16.8, 11], [-68, 14.4, 9.5], [-58, 12.6, 8.6], [-48, 14, 9.6], [-38, 16.2, 10.8], [-30, 17.5, 9.5], [-26, 15, 7.5], [-22, 9, 6.4], [-18, 5.6, 5.4]]);
const ARTI = [   // capsule: a, b, raggio a, raggio b
  [[17.5, -29.5, -13], [20.5, -43, -14], 5.6, 4.7], [[20.5, -43, -14], [24.5, -56, -15], 4.7, 3.7], [[24.5, -56, -15], [28, -67, -12], 3.9, 3.7], [[28, -67, -12], [31, -80, -8], 3.7, 2.3], [[31, -81, -7.5], [32.5, -93, -4], 2.7, 1.5],
  [[8.6, -86, -12], [9.6, -102, -11.5], 8.6, 7.4], [[9.6, -102, -11.5], [10.5, -120, -11], 7.4, 5.2], [[10.5, -120, -11], [11.4, -134, -13.5], 5.2, 5.5], [[11.4, -134, -13.5], [12, -156, -14], 5.5, 2.9], [[12, -159, -15], [14.5, -161.5, 1], 3.2, 2.1],
];
const capsula = (x, y, z, [a, b, r, q]) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], h = Math.min(1, Math.max(0, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz))); return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (r + (q - r) * h); };
const dist = (x, y, z) => { x = Math.abs(x); const [w, p] = BUSTO(y); let d = (Math.hypot(x / w, (z + 12) / p) - 1) * Math.min(w, p); d = Math.max(d, -94 - y, y + 18); for (const c of ARTI) { const e = capsula(x, y, z, c), k = 6, h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * h * k / 6; } return d; };
const base = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, d = [0, 1, 2].map((k) => (b[k] - a[k]) / l), e = [-d[1], d[0], 0], m = Math.hypot(...e) || 1; e.forEach((v, k) => (e[k] = v / m)); return [d, e, [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]], l]; };

export function pelle(THREE, n) {
  const p = new Float32Array(n * 3), nn = new Float32Array(n * 3), pesi = ARTI.map((c) => base(c[0], c[1])[3] * (c[2] + c[3])), tot = pesi.reduce((a, b) => a + b, 0) + 1150;
  for (let i = 0; i < n; i++) {
    let v = Math.random() * tot, k = 0, q; while (k < ARTI.length && (v -= pesi[k]) > 0) k++;
    const a = Math.random() * 6.2832, g1 = Math.random();
    if (k === ARTI.length) { const y = -94 + 76 * g1, [w, z] = BUSTO(y); q = [Math.cos(a) * w, y, -12 + Math.sin(a) * z]; }
    else { const c = ARTI[k], [d, e, f, l] = base(c[0], c[1]), r = c[2] + (c[3] - c[2]) * g1 + 0.5; q = [0, 1, 2].map((j) => c[0][j] + d[j] * l * (g1 * 1.1 - 0.05) + (e[j] * Math.cos(a) + f[j] * Math.sin(a)) * r); }
    if (Math.random() < 0.5) q[0] = -q[0];
    let g = [0, 0, 1]; for (let s = 0; s < 4; s++) { const D = dist(...q), m = 0.3; g = [dist(q[0] + m, q[1], q[2]) - D, dist(q[0], q[1] + m, q[2]) - D, dist(q[0], q[1], q[2] + m) - D]; const w = Math.hypot(...g) || 1; g = g.map((x) => x / w); q = q.map((x, j) => x - g[j] * D * 0.9); }
    p.set(q, i * 3); nn.set(g, i * 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); return g;
}

/* le vie che le linee percorrono dentro il corpo: x, y, z, raggio di lato, raggio in profondità */
const VIE = [
  [[0, -62, -12, 11, 7], [2, -46, -12, 12, 8.5], [8, -34, -12, 10, 8], [17, -30, -13, 5.4, 5.4], [20.5, -43, -14, 4.5, 4.5], [24.5, -56, -15, 3.6, 3.6], [28, -67, -12, 3.5, 3.5], [31, -80, -8, 2.2, 2.2], [32.5, -94, -4, 2, 1.4]],
  [[1, -24, -12, 11, 6], [1, -38, -11.5, 14, 9.5], [1, -56, -12, 11.5, 8], [3, -70, -12, 12, 9], [8, -86, -12, 8.2, 9], [9.6, -102, -11.5, 7.2, 7.4], [10.5, -120, -11, 5, 5.2], [11.4, -134, -13.5, 5.2, 5.4], [12, -156, -14, 2.8, 3], [13.6, -161, -5, 2.6, 2], [14.5, -162, 2, 2, 1]],
  [[0, -56, -12, 11, 8], [0, -36, -12, 14, 9], [0, -24, -12, 7, 5.5], [0, -14, -11, 4.6, 4.6], [0, -5, -8.5, 5, 6], [0, 3, -8, 6.4, 8], [0, 10, -9, 3, 4]],
].map((v) => curva(v.map((q, i) => [i / (v.length - 1), ...q])));

const COLORI = { occhio: [1.0, 0.42, 0.12], rumore: [0.35, 0.85, 1.0], memoria: [1.0, 0.72, 0.25], emozioni: [1.0, 0.12, 0.30], sogno: [0.45, 0.25, 1.0], io: [0.15, 0.5, 1.0], ritorno: [1, 1, 1] };
/* uno sguardo inventato, a scatti e pause come quello vero */
function finto(n) { const o = [], id = Object.keys(COLORI); let x = 0, y = 0, a = 0, b = 0, t = 0; for (let i = 0; i < n; i++) { if (--t < 0) { a = (Math.random() * 2 - 1) * 0.9; b = (Math.random() * 2 - 1) * 0.7; t = 3 + Math.random() * 9; } x += (a - x) * 0.4; y += (b - y) * 0.4; o.push([x, y, id[Math.floor(i / n * 6)]]); } return o; }

export const FILI = 190, NODI = 56, COPIE = 3;
/* riempie la geometria delle linee: posizione nel corpo, posizione nel tunnel, colore */
export function fili(THREE, sguardo, geo) {
  const n = FILI * (NODI - 1) * 2 * COPIE;
  if (!geo) { geo = new THREE.BufferGeometry(); for (const [k, q] of [['position', 3], ['tunnel', 3], ['colore', 3], ['filo', 2]]) geo.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * q), q)); }
  const G = sguardo.length >= 100 ? sguardo : finto(FILI * 20), P = geo.attributes.position.array, T = geo.attributes.tunnel.array, C = geo.attributes.colore.array, F = geo.attributes.filo.array;
  let w = 0;
  const passo = Math.max(1, (G.length - NODI) / FILI);
  for (let f = 0; f < FILI; f++) {
    const via = VIE[[0, 1, 1, 0, 2, 1, 2][f % 7]], lato = Math.random() < 0.5 ? -1 : 1, t0 = Math.random() * 0.3, t1 = 0.78 + Math.random() * 0.22, da = Math.floor(f * passo) % Math.max(1, G.length - NODI), a0 = Math.random() * 6.2832, r0 = 0.25 + Math.sqrt(Math.random()) * 0.62, verso = Math.random() < 0.5 ? 1 : -1, ang = Math.random() * 6.2832, Rt = 26 + 150 * Math.random() ** 1.3, z0 = Math.random() * 1000, seme = Math.random();
    let mx = 0, my = 0; for (let i = 0; i < NODI; i++) { mx += G[da + i][0] / NODI; my += G[da + i][1] / NODI; }
    const nodo = [], tun = [], col = [], tono = [0, 1, 2].map(() => 0.45 + Math.random() * 1.1);
    for (let i = 0; i < NODI; i++) {
      const q = G[da + i], t = i / (NODI - 1), h = t0 + (t1 - t0) * (verso > 0 ? t : 1 - t), c = via(h), c2 = via(h + 0.02), [, e, g] = base(c, c2[1] === c[1] ? via(h - 0.02) : c2); let ax = Math.cos(a0 + t * 2.2) * r0 + (q[0] - mx) * 0.42, ay = Math.sin(a0 + t * 2.2) * r0 + (q[1] - my) * 0.42; const m = Math.hypot(ax, ay); if (m > 0.93) { ax *= 0.93 / m; ay *= 0.93 / m; }
      nodo.push([0, 1, 2].map((j) => (c[j] + (e[j] * c[3] * ax + g[j] * c[4] * ay)) * (j ? 1 : lato)));
      const an = ang + t * 0.5 + (q[0] - mx) * 0.35, R = Rt * (1 + (q[1] - my) * 0.3); tun.push([Math.cos(an) * R, Math.sin(an) * R, z0 + t * 230]); col.push((COLORI[q[2]] ?? [1, 1, 1]).map((v, j) => v * tono[j]));
    }
    for (let z = 0; z < COPIE; z++) { const sx = (Math.random() - 0.5) * 0.5 * (z ? 1 : 0), sy = (Math.random() - 0.5) * 0.5 * (z ? 1 : 0), sz = (Math.random() - 0.5) * 0.5 * (z ? 1 : 0);
      for (let i = 0; i < NODI - 1; i++) for (const j of [i, i + 1]) { const a = w * 3; P[a] = nodo[j][0] + sx; P[a + 1] = nodo[j][1] + sy; P[a + 2] = nodo[j][2] + sz; T[a] = tun[j][0] + sx; T[a + 1] = tun[j][1] + sy; T[a + 2] = tun[j][2]; C.set(col[j], a); F[w * 2] = seme; F[w * 2 + 1] = j / (NODI - 1); w++; } }
  }
  for (const k in geo.attributes) geo.attributes[k].needsUpdate = true;
  return geo;
}

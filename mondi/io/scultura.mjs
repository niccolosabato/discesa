/* La scultura del volto: una funzione di distanza in centimetri.
   Origine fra le pupille, x a sinistra di chi guarda, y in su, z verso chi guarda.
   Serve solo a cuoci.mjs, che la trasforma nella mappa usata dal mondo. */
const { sqrt, abs, min, max, exp, hypot } = Math;
const lim = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const ss = (a, b, v) => { v = lim((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * h * k / 6; };
const smax = (a, b, k) => -smin(-a, -b, k);
const ell = (x, y, z, a, b, c) => { const k0 = hypot(x / a, y / b, z / c), k1 = hypot(x / (a * a), y / (b * b), z / (c * c)); return k1 < 1e-6 ? -min(a, b, c) : k0 * (k0 - 1) / k1; };
const caps = (x, y, z, A, B, r1, r2) => { const bx = B[0] - A[0], by = B[1] - A[1], bz = B[2] - A[2], px = x - A[0], py = y - A[1], pz = z - A[2]; const h = lim((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)); return hypot(px - bx * h, py - by * h, pz - bz * h) - (r1 + (r2 - r1) * h); };
const g = (v, s) => exp(-v * v / (2 * s * s));
/* curva morbida per punti [ascissa, valore] */
export function curva(P) { const n = P.length, m = P.map((_, i) => { const a = P[max(0, i - 1)], b = P[min(n - 1, i + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); });
  return (x) => { if (x <= P[0][0]) return P[0][1]; if (x >= P[n - 1][0]) return P[n - 1][1]; let i = 0; while (x > P[i + 1][0]) i++; const h = P[i + 1][0] - P[i][0], t = (x - P[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * P[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * P[i + 1][1] + (t3 - t2) * h * m[i + 1]; }; }

/* occhio: centro, raggio, contorno delle palpebre (x locale da -1.55 naso a 1.55 tempia) */
export const OCCHIO = { x: 3.2, y: 0, z: -1.76, r: 1.29 };
export const palpSu = curva([[-1.62, -0.24], [-1.3, 0.06], [-0.8, 0.40], [-0.1, 0.56], [0.6, 0.52], [1.2, 0.30], [1.66, 0.08]]);
export const palpGiu = curva([[-1.62, -0.24], [-1.3, -0.30], [-0.7, -0.44], [0.1, -0.54], [0.8, -0.45], [1.3, -0.18], [1.66, 0.08]]);
const piega = curva([[-1.5, 0.35], [-0.8, 0.86], [0, 1.02], [0.8, 0.94], [1.4, 0.62], [1.9, 0.25]]);
/* bocca */
export const labSu = curva([[0, -6.36], [0.42, -6.17], [0.9, -6.33], [1.7, -6.74], [2.5, -7.05]]);
export const labMe = curva([[0, -7.16], [0.5, -7.08], [1.2, -7.09], [2.0, -7.1], [2.6, -7.04]]);
export const labGiu = curva([[0, -8.28], [0.6, -8.26], [1.3, -8.0], [2.0, -7.52], [2.55, -7.06]]);

export function occhioLocale(x, y, z) { return [abs(x) - OCCHIO.x, y - OCCHIO.y, z - OCCHIO.z]; }

export function distanza(px, y, z, chiuso = 0) { const d = testa(px, y, z, chiuso); return min(d, collo(px, y, z)); }
export function testa(px, y, z, chiuso = 0) {
  const x = abs(px);
  /* cranio e fronte */
  let d = ell(x, y - 3.1, z + 9.3, 7.35, 8.3, 9.3);
  d = smin(d, ell(x, y - 3.9, z + 5.0, 6.0, 5.0, 5.55), 4);
  /* massiccio facciale */
  d = smin(d, ell(x, y + 2.6, z + 6.2, 5.85, 6.6, 6.4), 4);
  d = smin(d, ell(x, y + 7.0, z + 5.0, 4.5, 4.4, 5.3), 4);
  /* mento e mandibola */
  d = smin(d, ell(x, y + 10.05, z + 1.35, 1.75, 1.45, 1.75), 3.2);
  d = smin(d, caps(x, y, z, [1.0, -10.4, -2.0], [4.35, -7.0, -7.8], 1.15, 1.3), 3.4);
  d = smin(d, caps(x, y, z, [4.35, -7.0, -7.8], [5.3, -1.5, -8.4], 1.3, 1.1), 4);
  /* zigomi */
  d = smin(d, caps(x, y, z, [3.7, -2.5, -2.45], [5.5, -1.7, -5.0], 1.3, 1.0), 3.6);
  /* guance sotto lo zigomo, appena scavate */
  d = smin(d, ell(x - 3.5, y + 5.0, z + 2.5, 1.9, 2.2, 1.9), 3);
  d += 0.14 * g(x - 4.6, 1.3) * g(y + 5.4, 1.7) * ss(-7, -2, z);
  /* tempie */
  d += 0.35 * g(y - 2.8, 1.6) * g(z + 4.2, 1.8) * ss(4, 6, x);
  /* arcata sopraccigliare */
  d = smin(d, caps(x, y, z, [1.0, 1.7, -0.55], [3.6, 2.2, -1.0], 0.85, 0.85), 2.6);
  d = smin(d, caps(x, y, z, [3.6, 2.2, -1.0], [5.1, 1.0, -3.0], 0.85, 0.85), 2.6);
  /* orbite */
  d = smax(d, -ell(x - 3.0, y - 0.15, z - 0.5, 2.1, 1.3, 1.75), 2.4);
  /* naso */
  let n = caps(x, y, z, [0, 0.9, -0.62], [0, -3.3, 1.85], 0.68, 0.62);
  n = smin(n, caps(x, y, z, [0.2, -0.6, -0.4], [0.75, -3.6, 0.6], 0.7, 0.85), 0.8);
  n = smin(n, ell(x, y + 3.78, z - 2.05, 0.92, 0.80, 0.98), 0.7);
  n = smin(n, ell(x - 1.02, y + 4.15, z - 0.9, 0.62, 0.68, 0.98), 0.75);
  n = smin(n, caps(x, y, z, [0, -4.4, 2.2], [0, -4.85, 0.9], 0.36, 0.45), 0.55);
  d = smin(d, n, 1.15);
  /* solco dell'ala e narici */
  d += 0.06 * g(hypot(x - 1.1, (y + 3.98) * 1.05) - 0.72, 0.13) * ss(0.95, 1.5, x) * ss(-0.3, 0.4, z);
  d = smax(d, -caps(x, y, z, [0.5, -4.85, 1.75], [0.78, -4.85, 1.0], 0.22, 0.32), 0.3);
  /* massa della bocca */
  d = smin(d, ell(x, y + 7.1, z + 2.4, 3.0, 2.3, 3.62), 1.8);
  d = smin(d, caps(x, y, z, [0, -5.2, 0.35], [0.9, -5.5, 0.15], 0.72, 0.7), 1.2);
  if (z > -3 && y < -3.5 && y > -12) {
    const f = ss(-3, -1, z);
    /* filtro */
    d += f * (0.075 * g(x, 0.22) - 0.06 * g(x - 0.45, 0.18)) * ss(-6.45, -6.1, y) * ss(-5.0, -5.5, y);
    /* labbra */
    const a = labSu(x), m = labMe(x), b = labGiu(x), fine = 1 - ss(1.9, 2.65, x);
    const u = (y - m) / (a - m), v = (m - y) / (m - b);
    let h = 0;
    if (u >= 0) h = 0.33 * fine * (u < 1 ? max(0, 1 - (1 - min(1, u * 1.7)) ** 2) ** 0.8 * (1 - 0.5 * ss(0.5, 1.08, u)) : 0.51 * exp(-(u - 1) * 2.6));
    else h = 0.42 * fine * (v < 1 ? max(0, 1 - (1 - min(1, v * 1.7)) ** 2) ** 0.8 * (1 - 0.66 * ss(0.5, 1.1, v)) : 0.37 * exp(-(v - 1) * 3));
    /* tubercolo centrale e i due cuscinetti del labbro inferiore */
    h += 0.07 * g(x, 0.35) * g(y + 6.85, 0.2) + 0.07 * g(x - 0.65, 0.4) * g(y + 7.65, 0.28);
    d -= h * f;
    d += f * 0.13 * g(y - m, 0.09) * (1 - ss(2.3, 2.8, x));
    /* angoli della bocca */
    d += f * 0.22 * g(x - 2.66, 0.28) * g(y + 7.06, 0.24);
    /* solco sotto il labbro */
    d += f * 0.24 * g(y + 8.95, 0.42) * g(x, 1.5);
  }
  /* piega fra naso e bocca, lievissima */
  if (z > -4) d += 0.10 * g((x - 1.75) - (-y - 4.3) * 0.42, 0.3) * ss(-3.9, -4.7, y) * ss(-7.6, -6.2, y);
  /* occhi */
  const ex = x - OCCHIO.x, ey = y - OCCHIO.y, ez = z - OCCHIO.z;
  if (abs(ex) < 3 && abs(ey) < 3 && ez > -1) {
    const R = hypot(ex, ey, ez), e = R - OCCHIO.r;
    const su = palpSu(ex), giu = palpGiu(ex);
    const taglio = su + (giu + 0.03 - su) * chiuso;
    /* le palpebre sono un guscio più ampio dell'occhio */
    let p = ell(ex, ey, ez, 1.68, 1.44, 1.45);
    p = max(p, -ez - 0.2);
    d = smin(d, p, 1.1);
    /* piega della palpebra */
    d += 0.17 * g(ey - piega(ex) - 0.03, 0.1) * ss(-1.7, -1.1, ex) * ss(2.1, 1.3, ex) * (1 - 0.45 * chiuso);
    /* borsa sotto l'occhio, appena accennata */
    d += 0.05 * g(ey + 1.15 + 0.12 * ex, 0.16) * ss(-1.7, -0.8, ex) * ss(1.6, 0.6, ex);
    /* apertura */
    const ap = max(ey - taglio, giu - ey) * 0.9;
    if (ez > 0) d = smax(d, -max(ap, abs(ex) - 1.7), 0.1);
    d = min(d, e);
    /* caruncola */
    d = smin(d, hypot(ex + 1.42, ey + 0.2, ez - 0.62) - 0.2, 0.14);
  }
  /* orecchie */
  if (x > 5) {
    const c = 0.93, s = 0.36, qx = x - 7.1, qz = z + 9.6, ax = qx * c + qz * s, az = -qx * s + qz * c, ay = y + 1.5 , bz = az - ay * 0.18;
    let o = ell(ax, ay, bz, 0.5, 2.9, 1.65);
    o = smax(o, -ell(ax - 0.62, ay + 0.1, bz - 0.15, 0.55, 2.3, 1.12), 0.35);
    o = smin(o, caps(ax, ay, bz, [0.25, 1.3, -0.35], [0.3, -1.1, -0.65], 0.24, 0.26), 0.35);
    o = smin(o, ell(ax - 0.1, ay + 0.55, bz - 1.25, 0.32, 0.5, 0.3), 0.3);
    d = smin(d, o, 0.7);
  }
  return d;
}
export function collo(px, y, z) {
  const x = abs(px);
  let k = caps(x, y, z, [0, -5, -10.5], [0, -20, -12], 4.5, 4.9);
  k = smin(k, caps(x, y, z, [4.9, -5, -11.2], [1.3, -20.5, -7.3], 1.3, 0.9), 3);
  k = smin(k, ell(x, y + 14.4, z + 7.6, 1.3, 1.7, 1.2), 2.6);
  k = smin(k, caps(x, y, z, [2, -20.5, -13.5], [17.5, -25, -13], 4.3, 4.6), 5);
  return k;
}

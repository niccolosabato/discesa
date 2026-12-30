/* Forme fatte di punti: volto, balena, sedia, letto, finestra.
   Ogni forma è un elenco di punti [x, y, z, luce, tono]. */
const G = (x, s) => Math.exp(-(x * x) / (s * s));
const lis = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const R = Math.random;
const gauss = () => (R() + R() + R() - 1.5) * 0.8;

export const OCCHI = { x: 0.3, y: 0.12, mezzo: 0.172 };   // posizione e mezza larghezza degli occhi nel volto

export function larghezza(y) {
  const v = 1 - ((y - 0.1) / 1.18) ** 2; if (v <= 0) return 0;
  return 0.8 * Math.pow(v, 0.46) * (1 - 0.2 * lis(-0.15, -0.75, y)) * (1 - 0.04 * G(y - 0.12, 0.25));
}
/* altezza del volto visto di fronte */
export function rilievo(x, y) {
  const w = larghezza(y); if (Math.abs(x) >= w) return null;
  const a = Math.abs(x), u = x / w;
  let z = 0.74 * Math.pow(1 - u * u, 0.42) * Math.pow(Math.max(0, 1 - ((y - 0.02) / 1.3) ** 2), 0.4);
  const n = lis(0.24, -0.24, y) * (1 - lis(-0.25, -0.36, y));
  z += (0.05 + 0.25 * n) * G(x, 0.055 + 0.055 * n) * lis(-0.38, -0.27, y) * (1 - lis(0.2, 0.42, y));
  z += 0.09 * G(a - 0.105, 0.05) * G(y + 0.27, 0.055);
  z -= 0.15 * G(a - 0.29, 0.18) * G(y - 0.11, 0.125);
  z += 0.055 * G(a - 0.29, 0.13) * G(y - 0.1, 0.085);
  z += 0.07 * G(a - 0.27, 0.2) * G(y - 0.31 + (a - 0.27) ** 2 * 0.8, 0.065);
  z += 0.06 * G(a - 0.47, 0.16) * G(y + 0.14, 0.14);
  z -= 0.07 * G(a - 0.45, 0.14) * G(y + 0.52, 0.2);
  const b = 1 - lis(0.17, 0.27, a);
  z += b * (0.075 * G(y + 0.505 - 0.02 * G(a - 0.06, 0.05), 0.036) + 0.09 * G(y + 0.6, 0.045) - 0.05 * G(y + 0.552, 0.014));
  z -= 0.025 * G(x, 0.03) * G(y + 0.42, 0.05);
  z -= 0.05 * G(x, 0.2) * G(y + 0.71, 0.05);
  z += 0.1 * G(x, 0.17) * G(y + 0.86, 0.12);
  return z;
}
export function palpebra(x) {   // x da -1 a 1 -> [bordo basso, bordo alto], in mezze larghezze
  const v = Math.max(0, 1 - x * x);
  return [-0.33 * Math.pow(v, 0.85), 0.43 * Math.pow(v, 0.66)];
}

export function volto(n, { occhi = true, polvere = 0.1 } = {}) {
  const f = [], e = 0.012, L = [-0.55, 0.5, 0.67];
  let giri = 0;
  while (f.length < n && giri++ < n * 60) {
    if (R() < polvere * 0.12) {   // luce che si stacca dal bordo e si perde nel buio
      const y = R() * 2 - 0.85, w = larghezza(y), s = R() < 0.5 ? -1 : 1, d = -Math.log(1 - R()) * 0.13;
      f.push([s * (w + d), y + gauss() * 0.1 + d * 0.5, -0.1 - d * 1.2 + gauss() * 0.2, 0.5 * Math.exp(-d * 2.2), 0.75]); continue;
    }
    const x = R() * 1.64 - 0.82, y = R() * 2.36 - 1.08, z = rilievo(x, y); if (z === null) continue;
    const ex = (Math.abs(x) - OCCHI.x) / OCCHI.mezzo, ey = (y - OCCHI.y) / OCCHI.mezzo;
    if (Math.abs(ex) < 1) { const [b, a] = palpebra(ex); if (ey > b && ey < a) {
      if (!occhi) continue;
      const r = Math.hypot(ex, ey - 0.05);
      const l = r < 0.17 ? 0 : r < 0.4 ? 1.5 : 0.35; if (R() < l) f.push([x, y, z, l * 0.9, r < 0.4 ? 0.1 : 0.6]);
      continue;
    } }
    const zx = rilievo(x + e, y), zy = rilievo(x, y + e); if (zx === null || zy === null) { if (R() < 0.12) f.push([x, y, z, 0.7, 0.9]); continue; }
    const nx = -(zx - z) / e, ny = -(zy - z) / e, m = Math.hypot(nx, ny, 1);
    const lam = Math.max(0, (nx * L[0] + ny * L[1] + L[2]) / m), rad = 1 - 1 / m;
    let l = 0.07 + 0.95 * Math.pow(lam, 3.4) + 0.5 * Math.pow(rad, 3) * (nx > 0 ? 1.1 : 0.25);
    let tono = 0.25 + 0.65 * (nx > 0 ? Math.pow(rad, 1.5) : 0);
    /* linea delle palpebre, sopracciglia, labbra */
    if (Math.abs(ex) < 1.12) { const [b, a] = palpebra(Math.min(1, Math.abs(ex))); const d = Math.min(Math.abs(ey - a), Math.abs(ey - b) * 1.5); l += 0.9 * G(d, 0.1); l *= 1 - 0.55 * G(ey - a - 0.27, 0.07); }
    const sp = G(y - 0.335 + (Math.abs(x) - 0.27) ** 2 * 1.5, 0.03) * lis(0.1, 0.16, Math.abs(x)) * (1 - lis(0.4, 0.47, Math.abs(x)));
    l *= 1 - 0.8 * sp;
    const boc = (1 - lis(0.17, 0.25, Math.abs(x))); l *= 1 - 0.9 * boc * G(y + 0.552, 0.012); if (y < -0.47 && y > -0.65) { l *= 1 + 0.35 * boc; tono -= 0.2 * boc; }
    l *= 1 - 0.85 * G(Math.abs(x) - 0.06, 0.03) * G(y + 0.325, 0.02);
    l *= lis(-1.08, -0.8, y) * (1 - 0.75 * lis(0.45, 1.2, y));
    if (R() * 1.15 < Math.pow(l, 0.85)) f.push([x, y, z, 0.25 + l * 0.6, tono]);
  }
  return f;
}

export function balena(n) {
  const f = [];
  while (f.length < n) {
    const c = R();
    if (c < 0.8) {
      const u = R(), a = R() * 6.2832, r = 0.27 * Math.pow(Math.sin(Math.pow(u, 0.62) * 3.1416), 0.8) * (1 - 0.3 * u) + 0.012, x = 1 - u * 2.1;
      const y = Math.sin(a) * r * 0.92, z = Math.cos(a) * r;
      const ventre = y < -r * 0.25 && u < 0.5, riga = ventre ? 0.35 + 0.9 * (Math.sin(a * 34) > 0 ? 1 : 0) : 0.55 + 0.7 * Math.pow(Math.max(0, Math.sin(a)), 2);
      if (R() < riga) f.push([x, y - 0.03 * G(u - 0.12, 0.1), z, riga, ventre ? 0.1 : 0.75]);
    } else if (c < 0.92) {
      const s = R() < 0.5 ? -1 : 1, v = R(), k = (R() - 0.5) * 0.26 * Math.sqrt(1 - v) ;
      f.push([-1.08 - v * 0.2 + k + 0.1 * v * v, 0.02 + v * 0.05, s * v * 0.44, 1.1, 0.6]);
    } else {
      const s = R() < 0.5 ? -1 : 1, v = R(), k = (R() - 0.5) * 0.17 * (1 - v * 0.6);
      f.push([0.42 - v * 0.32 + k, -0.14 - v * 0.26, s * (0.2 + v * 0.5), 1, 0.5]);
    }
  }
  return f;
}

/* scatole [cx, cy, cz, lx, ly, lz]: metà dei punti sugli spigoli, perché la forma si legga */
function scatole(n, elenco) {
  const f = [], pesi = elenco.map(([, , , a, b, c]) => a + b + c), tot = pesi.reduce((x, y) => x + y);
  while (f.length < n) {
    let k = R() * tot, i = 0; while ((k -= pesi[i]) > 0 && i < elenco.length - 1) i++;
    const [cx, cy, cz, lx, ly, lz] = elenco[i], q = [R() - 0.5, R() - 0.5, R() - 0.5], sp = R() < 0.62;
    const asse = R() * (lx + ly + lz), lib = asse < lx ? 0 : asse < lx + ly ? 1 : 2;
    if (sp) { for (let j = 0; j < 3; j++) if (j !== lib) q[j] = Math.sign(q[j]) * 0.5; } else { const j = Math.floor(R() * 3); q[j] = Math.sign(q[j]) * 0.5; }
    f.push([cx + q[0] * lx, cy + q[1] * ly, cz + q[2] * lz, sp ? 1.25 : 0.4, sp ? 0.1 : 0.4]);
  }
  return f;
}
export const sedia = (n) => scatole(n, [[0, 0, 0, 0.8, 0.07, 0.8], [-0.36, -0.45, 0.36, 0.07, 0.9, 0.07], [0.36, -0.45, 0.36, 0.07, 0.9, 0.07], [-0.36, 0.05, -0.36, 0.07, 1.9, 0.07], [0.36, 0.05, -0.36, 0.07, 1.9, 0.07], [0, 0.88, -0.36, 0.75, 0.2, 0.05], [0, 0.5, -0.36, 0.75, 0.09, 0.05], [0, 0.26, -0.36, 0.75, 0.09, 0.05]]);
export const letto = (n) => scatole(n, [[0, 0, 0, 1.3, 0.26, 2.1], [0, 0.3, -1.05, 1.4, 1.1, 0.08], [0, 0, 1.05, 1.4, 0.6, 0.08], [-0.33, 0.2, -0.72, 0.5, 0.14, 0.34], [0.33, 0.2, -0.72, 0.5, 0.14, 0.34], [-0.62, -0.35, 1, 0.08, 0.5, 0.08], [0.62, -0.35, 1, 0.08, 0.5, 0.08], [0, 0.17, 0.35, 1.34, 0.08, 1.3]]);
export function finestra(n) {
  const f = scatole(Math.floor(n * 0.62), [[-0.6, 0, 0, 0.07, 1.8, 0.1], [0.6, 0, 0, 0.07, 1.8, 0.1], [0, 0.9, 0, 1.27, 0.07, 0.1], [0, -0.9, 0, 1.4, 0.1, 0.2], [0, 0, 0, 0.05, 1.8, 0.05], [0, 0.25, 0, 1.2, 0.05, 0.05]]);
  while (f.length < n) { const d = R() * R() * 1.9; f.push([(R() - 0.5) * 1.1 + d * 0.25, (R() - 0.5) * 1.7 - d * 0.45, d, 0.5 * (1 - d / 2), 0.2]); }   // la luce che entra
  return f;
}

/* La casa: ogni stanza è un cantiere di forme semplici. x a destra, y in alto, si entra da z = 0 verso -z. Pavimento a y = -1.5. */
import { Cantiere, hex, illumina } from './cantiere.js';

const C = Object.fromEntries(Object.entries({
  panna: 0xfff0d8, pesca: 0xffb98c, pescaScura: 0xd9805a, oro: 0xffd49a, ambra: 0xdc9250, legno: 0xa9683a, legnoScuro: 0x6b3d24, noce: 0x8a5230,
  polvere: 0x9fb8d6, azzurro: 0x6f97c8, blu: 0x35558f, notte: 0x1a2a55, rosso: 0xd8503a, corallo: 0xf07a5c, salvia: 0x8fb0b4, foglia: 0xf0b478, erba: 0x8c7a62, bianco: 0xffffff, rosa: 0xf4a7a0, crema: 0xf6dcae,
}).map(([k, v]) => [k, hex(v)]));
export { C };
const mis = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k], per = (a, k) => a.map((x) => x * k);
const F = -1.5, h1 = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const assi = (lungo, a, b) => (u, v, x, y, z) => { const k = Math.floor(x / 0.17), g = x / 0.17 - k, t = h1(k + Math.floor((z + h1(k) * 9) / lungo) * 17); return g < 0.07 ? per(a, 0.35) : mis(a, b, t); };
const righe = (a, b, c, passo) => (coord) => { const g = coord / passo - Math.floor(coord / passo); return g < 0.5 ? a : g < 0.56 || g > 0.94 ? c : b; };

/* ---- mobili riusati ---- */

export function letto(c, toppe = true) {   // testata verso -z, 1.4 x 2.4, appoggiato a y = 0
  const T = [C.corallo, C.panna, C.azzurro, C.oro, C.rosa, C.polvere, C.pesca];
  for (const x of [-0.68, 0.68]) { c.box(x, 0.55, -1.15, 0.09, 1.1, 0.09, C.legno, { dens: 5 }); c.sfera([x, 1.15, -1.15], 0.075, 0.075, 0.075, C.oro, { dens: 5 }); c.box(x, 0.36, 1.15, 0.09, 0.72, 0.09, C.legno, { dens: 5 }); c.sfera([x, 0.77, 1.15], 0.075, 0.075, 0.075, C.oro, { dens: 5 }); c.box(x, 0.3, 0, 0.06, 0.16, 2.3, C.noce, { dens: 4 }); }
  c.sup((u, v) => { const x = (u - 0.5) * 1.3; return [x, 0.35 + v * (0.62 + 0.3 * Math.cos(x * 2.3)), -1.15]; }, (u) => (((u * 8) % 1) < 0.12 ? C.legnoScuro : C.legno), { dens: 5 });
  c.sup((u, v) => { const x = (u - 0.5) * 1.3; return [x, 0.22 + v * (0.3 + 0.14 * Math.cos(x * 2.3)), 1.15]; }, (u) => (((u * 8) % 1) < 0.12 ? C.legnoScuro : C.legno), { dens: 5 });
  c.box(0, 0.42, 0, 1.28, 0.24, 2.2, C.panna, { dens: 3 });
  const co = (u, v, x, y, z) => { if (!toppe) return C.corallo; const a = Math.floor((x + 5) / 0.235), b = Math.floor((z + 5) / 0.235), fx = (x + 5) / 0.235 - a, fz = (z + 5) / 0.235 - b; return fx < 0.07 || fz < 0.07 ? C.bianco : T[(a * 3 + b * 5 + ((a * b) % 3)) % 7]; };
  c.sup((u, v) => { const x = (u - 0.5) * 1.42, z = -0.42 + v * 1.56, g = 0.045 * Math.sin(x * 7 + z * 3) * Math.sin(z * 5 + 1) + 0.09 * Math.cos(x * 1.9); return [x, 0.55 + g, z]; }, co, { dens: 6 });
  for (const s of [-1, 1]) c.sup((u, v) => { const z = -0.42 + u * 1.56; return [s * (0.71 + 0.03 * Math.sin(z * 14) * v), 0.57 - v * (0.34 + 0.04 * Math.sin(z * 9)), z]; }, co, { dens: 5 });
  c.sup((u, v) => [(u - 0.5) * 1.42, 0.61 + 0.05 * Math.sin(v * 3.14) + 0.09 * Math.cos((u - 0.5) * 2.7), -0.62 + v * 0.26], C.bianco, { dens: 6 });
  c.con({ x: 0, y: 0.66, z: -0.86, rx: 0.35 }, () => c.sup((u, v) => { const a = u * 6.283, b = (v - 0.5) * 3.1416, p = (k) => Math.sign(k) * Math.abs(k) ** 0.6; return [0.5 * p(Math.cos(a)) * Math.max(0, Math.cos(b)) ** 0.5, 0.15 * Math.sin(b), 0.26 * p(Math.sin(a)) * Math.max(0, Math.cos(b)) ** 0.5]; }, C.bianco, { dens: 7 }));
}

export function sedia(c, col = C.legno, d = 5) {   // seduta a 0.46, schienale verso -z
  for (const x of [-0.2, 0.2]) { c.box(x, 0.23, 0.19, 0.045, 0.46, 0.045, col, { dens: d }); c.box(x, 0.5, -0.2, 0.045, 1.0, 0.045, col, { dens: d }); c.box(x, 0.2, 0, 0.03, 0.03, 0.38, col, { dens: d }); }
  c.box(0, 0.46, 0, 0.47, 0.045, 0.45, mis(col, C.oro, 0.3), { dens: d }); c.box(0, 0.14, 0.19, 0.38, 0.03, 0.03, col, { dens: d });
  for (const y of [0.66, 0.8, 0.95]) c.box(0, y, -0.2, 0.4, y > 0.9 ? 0.11 : 0.06, 0.03, col, { dens: d });
}

function lampadaTavolo(c) { c.tornio([0, 0, 0], [[0.001, 0.02], [0.1, 0.02], [0.09, 0.05], [0.03, 0.08], [0.06, 0.17], [0.025, 0.27], [0.012, 0.34]], C.azzurro, { dens: 9 }); c.cil([0, 0.3, 0], [0, 0.54, 0], 0.2, 0.11, C.oro, { emi: 2.4, dens: 8 }); }

function porta(c, col, aperta = 0) {   // cardine a x = 0, larga 0.86, alta 2.1, faccia verso +z
  c.con({ ry: aperta }, () => {
    c.box(0.43, 1.05, 0, 0.86, 2.1, 0.05, (u, v, x, y) => { const a = Math.abs(x - 0.43), b = y > 1.05 ? Math.abs(y - 1.52) - 0.38 : Math.abs(y - 0.52) - 0.34, k = Math.max(a - 0.27, b); return Math.abs(k) < 0.022 ? per(col, 0.3) : k < 0 ? per(col, 0.85) : col; }, { dens: 2.4 });
    c.sfera([0.76, 1.0, 0.07], 0.04, 0.04, 0.04, C.oro, { emi: 1.8, dens: 14 });
  });
}

function quadro(c, l, h, tipo) {   // faccia verso +z
  const q = [C.azzurro, C.pescaScura, C.salvia, C.crema][tipo % 4];
  c.quad([-l / 2, -h / 2, 0], [l, 0, 0], [0, h, 0], (u, v) => { if (u < 0.09 || u > 0.91 || v < 0.09 || v > 0.91) return C.oro; if (u < 0.17 || u > 0.83 || v < 0.17 || v > 0.83) return C.panna; const x = u - 0.5, y = v - 0.5;
    if (tipo % 2) return x * x + (y + 0.02) ** 2 < 0.018 ? C.pesca : y < -0.12 && Math.abs(x) < 0.25 + y * 0.5 + 0.15 ? C.notte : q; return y < -0.02 + 0.08 * Math.sin(u * 14) ? C.blu : (x - 0.12) ** 2 + (y - 0.18) ** 2 < 0.008 ? C.oro : q; }, { dens: 5 });
}

function tenda(c, x0, x1, y0, y1, z, seme) { c.muove(110, () => c.sup((u, v) => { const g = 1 - 0.32 * Math.sin(v * 3.14) * (x0 < 0 ? 1 : 1), x = x0 + (x1 - x0) * u * g; return [x, y1 + (y0 - y1) * v, z + 0.07 * Math.sin(u * 26 + seme) + 0.03 * v]; }, (u) => mis(C.panna, C.pesca, 0.3 + 0.3 * Math.sin(u * 26)), { dens: 3.6, emi: 0.7 })); }

/* fascio di luce: polvere accesa lungo i raggi che entrano dal vano */
function fascio(c, x0, x1, y0, y1, z, dir, lungo, peso, col) {
  c.polvere(peso, (r, q) => { let x, y, t; do { x = x0 + (x1 - x0) * r(); y = y0 + (y1 - y0) * r(); t = r() ** 0.8 * lungo; } while (y - dir[1] / -dir[2] * t < F); q.x = x - dir[0] / -dir[2] * t; q.y = y - dir[1] / -dir[2] * t; q.z = z + t; q.k = 0.6; }, col, { emi: 0.5, dens: 1, grana: 0.3 });
}

/* ---- la camera da letto ---- */

export function camera(THREE, N) {
  const W = 2.6, H = 1.7, L = 7, dir = [-0.14, 0.42, -1], l = Math.hypot(...dir), D = dir.map((x) => x / l);
  const passa = (x, y, z) => { const t = z + L; if (t < 0.02) return 0; const a = x + dir[0] * t, b = y + dir[1] * t; if (Math.abs(a) > 0.82 || b < -0.8 || b > 0.95 || Math.abs(a) < 0.045 || Math.abs(b - 0.1) < 0.04) return 0;
    if (y < -0.95 && x < 2.3) { const s = (0.92 - x) / dir[0]; if (x < 0.92 && s > 0) return 1; } return 1; };
  const c = new Cantiere(THREE, 11, illumina({ amb: [0.15, 0.2, 0.42], punti: [{ x: 0, y: 0.1, z: -6.7, col: [1, 0.66, 0.36], forza: 1.5, raggio: 2.0 }, { x: -1.6, y: -0.5, z: -6.2, col: [1, 0.55, 0.22], forza: 1.1, raggio: 0.8 }], sole: { dir: D, col: [1, 0.7, 0.4], forza: 2.7, passa } }));
  const carta = righe(C.pesca, C.crema, C.pescaScura, 0.42), parato = (k) => (u, v, x, y, z) => { const t = k ? z : x; if (y < -0.62) return y > -0.68 ? C.oro : ((t * 5) % 1 + 1) % 1 < 0.06 ? C.blu : C.polvere; const f = Math.hypot(((t / 0.42 % 1) + 1) % 1 - 0.75, (((y / 0.42 + Math.floor(t / 0.42) * 0.5) % 1) + 1) % 1 - 0.5); return f < 0.13 ? C.azzurro : carta(t); };
  c.quad([-W, F, 0], [2 * W, 0, 0], [0, 0, -L], assi(1.6, C.noce, C.pescaScura), { dens: 1.25 });
  c.quad([-W, F, -L], [0, 0, L], [0, H - F, 0], parato(1), { dens: 0.95 }); c.quad([W, F, 0], [0, 0, -L], [0, H - F, 0], parato(1), { dens: 0.95 });
  c.quad([-W, H, -L], [2 * W, 0, 0], [0, 0, L], (u, v) => per(C.polvere, 0.8), { dens: 0.45 });
  c.quad([-W, F, -L], [2 * W, 0, 0], [0, H - F, 0], parato(0), { dens: 1.6, pieno: 0.83, buco: (u, v) => Math.abs((u - 0.5) * 2 * W) < 0.84 && v * (H - F) + F > -0.82 && v * (H - F) + F < 0.97 });
  // finestra
  for (const x of [-0.86, 0, 0.86]) c.box(x, 0.08, -L, x ? 0.1 : 0.05, 1.86, 0.1, C.panna, { dens: 6 }); for (const y of [-0.84, 0.1, 0.99]) c.box(0, y, -L + (y < -0.5 ? 0.08 : 0), y < -0.5 ? 2.0 : 1.75, y > 0 && y < 0.5 ? 0.05 : 0.09, y < -0.5 ? 0.28 : 0.1, C.panna, { dens: 6 });
  c.cil([-1.6, 1.16, -L + 0.12], [1.6, 1.16, -L + 0.12], 0.025, 0.025, C.oro, { dens: 6 });
  tenda(c, -1.5, -0.72, -1.05, 1.15, -L + 0.14, 0); tenda(c, 1.5, 0.72, -1.05, 1.15, -L + 0.14, 2);
  // letto
  c.oggetto({ perno: [1.72, F, -5.4], sposta: [-0.1, 1.15, 0.7], gira: [0.12, -0.5, 0.14] }, () => c.con({ x: 1.72, y: F, z: -5.5 }, () => letto(c)));
  // comodino e lampada
  c.oggetto({ perno: [-1.72, F, -6.4], sposta: [0.2, 0.5, 1.2], gira: [0, 0.8, 0] }, () => c.con({ x: -1.72, y: F, z: -6.5 }, () => { c.box(0, 0.3, 0, 0.5, 0.6, 0.42, (u, v, x, y) => (Math.abs(y - 0.32) < 0.015 ? C.legnoScuro : C.legno), { dens: 5 }); c.sfera([0, 0.44, 0.23], 0.03, 0.03, 0.03, C.oro, { dens: 10, emi: 1.5 }); c.con({ y: 0.6 }, () => lampadaTavolo(c)); }));
  // armadio con un'anta aperta e i vestiti
  c.oggetto({ perno: [-2.25, F, -3.9], sposta: [0, 0.55, 0.9], gira: [0, 0.25, -0.12] }, () => c.con({ x: -2.28, y: F, z: -3.9, ry: Math.PI / 2 }, () => {
    c.box(0, 1.15, -0.02, 1.5, 2.3, 0.5, (u, v, x, y, z) => (z > 0.2 ? (Math.abs(x) < 0.7 && y > 0.12 && y < 2.18 ? per(C.notte, 0.8) : C.legno) : C.legno), { dens: 1.6 }); c.box(0, 2.36, 0, 1.66, 0.09, 0.62, C.legno, { dens: 4 });
    for (let i = 0; i < 7; i++) { const x = -0.55 + i * 0.17, k = [C.corallo, C.panna, C.azzurro, C.oro, C.rosa, C.salvia, C.pesca][i]; c.sup((u, v) => [x + (u - 0.5) * (0.12 + 0.05 * v), 1.95 - v * (0.75 + 0.25 * h1(i)), 0.26 + 0.03 * Math.sin(u * 9 + i)], k, { dens: 4 }); }
    c.con({ x: -0.72, y: 0.1, z: 0.25, ry: -1.9 }, () => { c.con({ s: [0.8, 1, 1] }, () => porta(c, C.legno)); }); c.con({ x: 0.72, y: 0.1, z: 0.27, ry: Math.PI - 0.5 }, () => c.con({ s: [0.8, 1, 1] }, () => porta(c, C.legno)));
  }));
  // tappeto
  c.oggetto({ perno: [-0.2, F, -3.4], sposta: [0.1, 1.9, 0], gira: [0.35, 0, 0.3] }, () => c.disco([-0.2, F + 0.015, -3.4], 1.35, 0.95, (u, v) => [C.corallo, C.panna, C.azzurro, C.panna, C.oro, C.corallo][Math.floor(v * 5.99)], { dens: 3.4 }));
  // cavallo a dondolo
  c.oggetto({ perno: [1.5, F, -2.7], sposta: [-2.6, 0, -0.5], gira: [0, -1.9, 0] }, () => c.con({ x: 1.5, y: F, z: -2.7, ry: 2.6, s: 0.92 }, () => {
    for (const x of [-0.17, 0.17]) { c.tubo(Array.from({ length: 11 }, (_, i) => { const a = -0.72 + i * 0.144; return [x, 1.25 - 1.22 * Math.cos(a), 1.22 * Math.sin(a)]; }), 0.03, C.rosso, { dens: 7 }); for (const z of [-0.3, 0.32]) c.cil([x * 0.75, 0.62, z * 0.8], [x, 0.1, z * 1.25], 0.055, 0.035, C.crema, { dens: 7 }); }
    c.sfera([0, 0.72, 0], 0.19, 0.2, 0.42, C.crema, { dens: 7 }); c.cil([0, 0.78, 0.3], [0, 1.18, 0.52], 0.14, 0.09, C.crema, { dens: 7 }); c.con({ y: 1.2, z: 0.62, rx: 0.55 }, () => { c.sfera([0, 0, 0], 0.085, 0.1, 0.2, C.crema, { dens: 9 }); c.cil([0.05, 0.08, -0.12], [0.06, 0.2, -0.13], 0.03, 0.005, C.crema, { dens: 9 }); c.cil([-0.05, 0.08, -0.12], [-0.06, 0.2, -0.13], 0.03, 0.005, C.crema, { dens: 9 }); });
    c.sup((u, v) => [(u - 0.5) * 0.05, 0.86 + v * 0.42, 0.2 + v * 0.25 - 0.1 * u], C.rosso, { dens: 9 }); c.box(0, 0.92, -0.04, 0.26, 0.06, 0.3, C.rosso, { dens: 7 }); c.tubo([[0, 0.8, -0.38], [0, 0.78, -0.55], [0, 0.5, -0.62]], 0.035, C.rosso, { dens: 7 });
  }));
  // orsacchiotto
  c.oggetto({ perno: [-1.15, F, -2.5], sposta: [2.5, 0.72, -2.4], gira: [0, -0.4, 0], scala: 1.3 }, () => c.con({ x: -1.15, y: F, z: -2.5, ry: 0.45, s: 0.95 }, () => { const m = C.ambra, d = { dens: 7 };
    c.sfera([0, 0.27, 0], 0.19, 0.24, 0.16, m, d).sfera([0, 0.6, 0.02], 0.17, 0.155, 0.15, m, d).sfera([0, 0.56, 0.16], 0.07, 0.055, 0.05, C.crema, d).sfera([0, 0.58, 0.215], 0.022, 0.018, 0.015, C.notte, { dens: 20 });
    for (const s of [-1, 1]) { c.sfera([s * 0.13, 0.74, 0], 0.06, 0.06, 0.035, m, d).sfera([s * 0.06, 0.64, 0.155], 0.018, 0.018, 0.012, C.notte, { dens: 20 }).sfera([s * 0.21, 0.33, 0.06], 0.07, 0.15, 0.07, m, d).sfera([s * 0.13, 0.08, 0.2], 0.08, 0.08, 0.17, m, d).sfera([s * 0.14, 0.09, 0.365], 0.05, 0.05, 0.01, C.crema, d); } }));
  // palla
  c.oggetto({ perno: [0.55, F + 0.2, -2.2], sposta: [-0.5, 1.7, -2], scala: 1.7 }, () => c.sfera([0.55, F + 0.2, -2.2], 0.2, 0.2, 0.2, (u) => [C.rosso, C.panna, C.azzurro][Math.floor(u * 6) % 3], { dens: 7 }));
  // quadri, lampadario di carta, stelle
  c.oggetto({ perno: [-W, 0.45, -1.7], sposta: [0, -0.35, -0.2], gira: [0.5, 0, 0] }, () => { c.con({ x: -W + 0.03, y: 0.5, z: -1.4, ry: Math.PI / 2 }, () => quadro(c, 0.8, 0.6, 0)); c.con({ x: -W + 0.03, y: 0.42, z: -2.4, ry: Math.PI / 2 }, () => quadro(c, 0.46, 0.62, 1)); });
  c.oggetto({ perno: [W, 0.45, -3], sposta: [0, 0.4, 1.2], gira: [-0.4, 0, 0] }, () => { c.con({ x: W - 0.03, y: 0.45, z: -2.6, ry: -Math.PI / 2 }, () => quadro(c, 0.95, 0.68, 2)); c.con({ x: W - 0.03, y: 0.55, z: -4.2, ry: -Math.PI / 2 }, () => quadro(c, 0.5, 0.5, 3)); });
  c.oggetto({ perno: [0, 1.7, -3.2], sposta: [-1.3, 0, 0.6] }, () => { c.cil([0, H, -3.2], [0, 1.42, -3.2], 0.01, 0.01, C.panna, { dens: 14 }); c.sfera([0, 1.18, -3.2], 0.3, 0.25, 0.3, (u, v) => (((v * 8) % 1) < 0.12 ? C.pescaScura : C.panna), { dens: 5, emi: 0.85 }); });
  c.muove(110, () => c.oggetto({ perno: [1.7, 1.2, -5.4], sposta: [-1.2, -0.2, 1.4] }, () => { for (let i = 0; i < 6; i++) { const a = i * 1.047, x = 1.7 + Math.cos(a) * 0.4, z = -5.2 + Math.sin(a) * 0.4, y = 0.75 - 0.2 * h1(i + 3); c.cil([1.7, 1.5, -5.2], [x, y + 0.08, z], 0.005, 0.005, C.panna, { dens: 25 }); c.sup((u, v) => { const b = u * 6.283, R = 0.11 * v * (0.62 + 0.38 * Math.cos(b * 5)); return [x + Math.sin(b) * R, y + Math.cos(b) * R, z]; }, C.oro, { emi: 2.2, dens: 14 }); } }));
  fascio(c, -0.8, 0.8, -0.8, 0.95, -L, dir, 6.4, 14, C.oro);
  return c.finisci(N);
}

/* ---- il pozzo delle scale: si cade dentro una chiocciola ---- */

export const POZZO = 40;
export function scale(THREE, N) {
  const c = new Cantiere(THREE, 23, (x, y, z, nx, ny, nz, L) => {
    const r = Math.hypot(x, y), g = 0.5 + 0.5 * Math.sin(z * 0.5), su = Math.max(0, nz), giu = Math.max(0, -nz), dentro = Math.max(0, -(nx * x + ny * y) / (r + 0.01)), al = r > 5 ? 0.6 : 1;
    L[0] = (0.17 + su * (0.5 + 0.9 * g) + giu * 2.6 + dentro * 0.75) * al; L[1] = (0.23 + su * (0.42 + 0.52 * g) + giu * 1.45 + dentro * 0.48) * al; L[2] = (0.5 + su * (0.5 + 0.2 * g) + giu * 0.6 + dentro * 0.42) * al;
  });
  const giro = 14, alza = 0.3, n = Math.floor(POZZO / alza), r0 = 1.75, r1 = 3.9; let an = 0; const corr = [], est = [];
  for (let i = 0; i < n; i++) {
    const z = -i * alza, verso = z > -14 ? 1 : z > -27 ? -1 : 1, a0 = an, da = verso * 6.2832 / giro; an += da;
    const tinta = mis(C.pesca, C.crema, h1(i)), bordo = (u, v) => { if (verso < 0) u = 1 - u; const r = r0 + (r1 - r0) * Math.sqrt(v), k = u < 0.1 ? 2.2 : 0.85 * (1 - u) ** 1.4 + 0.04, b = r > 2.25 && r < 3.3 ? (Math.abs(r - 2.775) > 0.46 ? C.oro : C.corallo) : tinta; return [b[0] * k, b[1] * k * (1 - 0.1 * u), b[2] * k + 0.09 * u]; };
    const S = (h) => (u, v) => { const a = a0 + da * u * 1.04, r = r0 + (r1 - r0) * Math.sqrt(v); return verso > 0 ? [Math.cos(a) * r, Math.sin(a) * r, z - h] : [Math.sin(-a + 1.57) * r, Math.sin(a) * r, z - h]; };
    const giusta = S(0), sotto = S(0.09);
    c.sup(verso > 0 ? giusta : (u, v) => giusta(1 - u, v), verso > 0 ? bordo : (u, v) => bordo(u, v), { dens: 1.8, grana: 1.5 }); c.sup(verso > 0 ? (u, v) => sotto(1 - u, v) : sotto, C.azzurro, { dens: 0.5 });
    c.quad([Math.cos(a0) * r0, Math.sin(a0) * r0, z], [Math.cos(a0) * (r1 - r0), Math.sin(a0) * (r1 - r0), 0], [0, 0, alza], C.crema, { dens: 1.1 });
    corr.push([Math.cos(a0) * r0, Math.sin(a0) * r0, z + 0.85]); est.push(a0);
    c.cil([Math.cos(a0) * r0, Math.sin(a0) * r0, z], [Math.cos(a0) * r0, Math.sin(a0) * r0, z + 0.85], 0.018, 0.018, C.panna, { dens: 6 });
  }
  c.tubo(corr, 0.05, C.legno, { dens: 5 });
  // pareti a brani, con porte e finestre accese
  for (let k = 0; k < 15; k++) {
    const z = -1.4 - k * 2.6, a = k * 2.399; if (k % 4 === 3) continue;
    c.pezzo(4 * 1.5 * 2.3, (r, q) => { const s = (r() - 0.5) * 1.5, h = r(), R = r1 + 0.05; q.x = Math.cos(a + s) * R; q.y = Math.sin(a + s) * R; q.z = z + (h - 0.5) * 2.3; q.nx = -Math.cos(a + s); q.ny = -Math.sin(a + s); q.u = s * 4; q.v = h; const e = Math.abs(s) / 0.75; q.k = 1; if (r() < (e - 0.55) * 2) { q.x *= 1 + r() * 0.35; q.y *= 1 + r() * 0.35; q.k = 0.6; } },
      (u, v) => (v < 0.05 ? C.oro : ((u / 0.44) % 1 + 1) % 1 < 0.5 ? C.polvere : C.blu), { dens: 0.75 });
    c.con({ x: Math.cos(a) * 3.86, y: Math.sin(a) * 3.86, z, rz: a + Math.PI / 2 }, () => c.con({ rx: Math.PI / 2 }, () => { if (k % 2) { c.con({ x: -0.43, y: -1.1 }, () => porta(c, [C.corallo, C.salvia, C.oro][k % 3], k % 3 ? 0 : -0.7)); } else { c.quad([-0.5, -0.6, 0.02], [1, 0, 0], [0, 1.2, 0], (u, v) => (Math.abs(u - 0.5) < 0.04 || Math.abs(v - 0.5) < 0.04 || u < 0.05 || u > 0.95 || v < 0.04 || v > 0.96 ? per(C.legnoScuro, 0.2) : C.oro), { dens: 5, emi: 2.4 }); } }));
  }
  // rampe sbagliate, fuori dal pozzo
  const rampa = (t, m) => c.con(t, () => { for (let i = 0; i < m; i++) { c.box(0, i * 0.24, -i * 0.34, 1.9, 0.07, 0.4, mis(C.pesca, C.crema, h1(i)), { dens: 1.8 }); c.quad([-0.95, i * 0.24 - 0.2, -i * 0.34 + 0.18], [1.9, 0, 0], [0, 0.2, 0], C.polvere, { dens: 1.3 }); c.cil([-0.92, i * 0.24, -i * 0.34], [-0.92, i * 0.24 + 0.85, -i * 0.34], 0.02, 0.02, C.panna, { dens: 4 }); } c.cil([-0.92, 0.88, 0], [-0.92, (m - 1) * 0.24 + 0.88, -(m - 1) * 0.34], 0.05, 0.05, C.legno, { dens: 5 }); c.box(0, m * 0.24, -m * 0.34 - 0.7, 2.2, 0.1, 1.5, C.pesca, { dens: 1.5 }); c.con({ x: -0.43, y: m * 0.24, z: -m * 0.34 - 1.2 }, () => porta(c, C.corallo, -0.6)); });
  rampa({ x: -7.5, y: -3, z: -9, ry: 0.8 }, 14); rampa({ x: 7.2, y: 4, z: -15, rz: Math.PI, ry: 0.5 }, 14); rampa({ x: 1, y: 8, z: -24, rz: 1.57, rx: 0.4 }, 14); rampa({ x: -8, y: 2, z: -30, rx: 1.57, ry: 0.6 }, 13); rampa({ x: 6, y: -6.5, z: -31, rz: -1.2 }, 14);
  return c.finisci(N);
}

/* ---- la cucina ---- */

export function cucina(THREE, N) {
  const W = 3, H = 1.8, L = 8, dir = [0.1, 0.3, -1], l = Math.hypot(...dir), D = dir.map((x) => x / l);
  const passa = (x, y, z) => { const t = z + L; if (t < 0.02) return 0; const a = x + dir[0] * t, b = y + dir[1] * t; return Math.abs(a) < 0.66 && b < 0.72 ? 1 : a < -1.2 && a > -2.4 && b > -0.35 && b < 0.85 && Math.abs(a + 1.8) > 0.04 ? 1 : 0; };
  const c = new Cantiere(THREE, 37, illumina({ amb: [0.14, 0.19, 0.4], punti: [{ x: 0, y: 0.75, z: -3.8, col: [1, 0.62, 0.28], forza: 3.0, raggio: 1.7 }, { x: 0, y: -0.2, z: -7.6, col: [1, 0.7, 0.42], forza: 1.9, raggio: 1.7 }], sole: { dir: D, col: [1, 0.72, 0.42], forza: 2.8, passa } }));
  c.quad([-W, F, 0], [2 * W, 0, 0], [0, 0, -L], (u, v, x, y, z) => { const a = Math.floor(x / 0.42), b = Math.floor(z / 0.42), fx = x / 0.42 - a, fz = z / 0.42 - b; return fx < 0.04 || fz < 0.04 ? C.notte : (a + b) & 1 ? C.panna : C.azzurro; }, { dens: 1.3 });
  const muro = (k) => (u, v, x, y, z) => { const t = k ? z : x; if (y < 0.1) { const a = t / 0.2 - Math.floor(t / 0.2), b = y / 0.2 - Math.floor(y / 0.2); return a < 0.09 || b < 0.09 ? C.polvere : h1(Math.floor(t / 0.2) * 7 + Math.floor(y / 0.2) * 31) > 0.9 ? C.azzurro : C.panna; } return y < 0.15 ? C.azzurro : C.oro; };
  c.quad([-W, F, -L], [0, 0, L], [0, H - F, 0], muro(1), { dens: 0.8 }); c.quad([W, F, 0], [0, 0, -L], [0, H - F, 0], muro(1), { dens: 0.8 }); c.quad([-W, H, -L], [2 * W, 0, 0], [0, 0, L], C.crema, { dens: 0.4 });
  const y01 = (v) => v * (H - F) + F, x01 = (u) => (u - 0.5) * 2 * W;
  c.quad([-W, F, -L], [2 * W, 0, 0], [0, H - F, 0], muro(0), { dens: 1.3, pieno: 0.76, buco: (u, v) => (Math.abs(x01(u)) < 0.68 && y01(v) < 0.74) || (Math.abs(x01(u) + 1.8) < 0.6 && y01(v) > -0.35 && y01(v) < 0.85) });
  for (const x of [-0.72, 0.72]) c.box(x, -0.36, -L, 0.11, 2.28, 0.12, C.panna, { dens: 5 }); c.box(0, 0.79, -L, 1.55, 0.11, 0.12, C.panna, { dens: 5 });
  c.con({ x: 0.68, y: F, z: -L + 0.05 }, () => c.con({ s: [1.4, 1.05, 1], ry: -1.15 }, () => porta(c, C.salvia)));
  for (const x of [-2.4, -1.8, -1.2]) c.box(x, 0.25, -L, 0.06, 1.24, 0.08, C.panna, { dens: 5 }); for (const y of [-0.36, 0.25, 0.86]) c.box(-1.8, y, -L, 1.26, 0.06, 0.1, C.panna, { dens: 5 }); tenda(c, -2.45, -2.05, -0.1, 0.9, -L + 0.1, 1); tenda(c, -1.15, -1.55, -0.1, 0.9, -L + 0.1, 3);
  // tavola apparecchiata
  const quadri = (u, v, x, y, z) => { const a = ((x / 0.16) % 1 + 1) % 1 < 0.5, b = (((z + y) / 0.16) % 1 + 1) % 1 < 0.5; return a && b ? C.rosso : a || b ? C.rosa : C.bianco; }, Y = -0.72;
  c.quad([-0.7, Y, -5], [0, 0, 2.4], [1.4, 0, 0], quadri, { dens: 5 });
  for (const s of [-1, 1]) { c.sup((u, v) => [s * (0.7 + 0.035 * v * Math.sin(u * 40)), Y - v * 0.3, -5 + u * 2.4], quadri, { dens: 4 }); c.sup((u, v) => [(u - 0.5) * 1.4, Y - v * 0.3, -3.8 + s * (1.2 + 0.035 * v * Math.sin(u * 24))], quadri, { dens: 4 }); for (const z of [-4.8, -2.8]) c.cil([s * 0.58, F, z], [s * 0.58, Y, z], 0.03, 0.05, C.legno, { dens: 4 }); }
  for (const [x, z] of [[-0.45, -4.5], [0.45, -4.5], [-0.45, -3.2], [0.45, -3.2]]) { c.disco([x, Y + 0.025, z], 0.17, 0.17, (u, v) => (v > 0.88 ? C.azzurro : v > 0.62 ? C.bianco : v > 0.58 ? C.polvere : C.panna), { dens: 9 }); c.tornio([x * 0.62, Y, z - 0.24], [[0.035, 0.005], [0.045, 0.14]], C.polvere, { dens: 14 }); c.box(x - 0.23, Y + 0.012, z, 0.018, 0.01, 0.2, C.bianco, { dens: 16 }); c.box(x + 0.23, Y + 0.012, z, 0.018, 0.01, 0.2, C.bianco, { dens: 16 }); }
  c.oggetto({ perno: [0, Y, -3.75], sposta: [0, 0.55, -0.9], gira: [0.5, 0, 0.4], scala: 1.4 }, () => { c.tornio([0, Y, -3.75], [[0.08, 0.01], [0.17, 0.07], [0.25, 0.17]], C.azzurro, { dens: 9 }); for (let i = 0; i < 7; i++) { const a = i * 1.05, r = i === 6 ? 0 : 0.13; c.sfera([Math.cos(a) * r, Y + (i === 6 ? 0.24 : 0.17), -3.75 + Math.sin(a) * r], 0.075, 0.075, 0.075, i % 3 ? C.ambra : C.rosso, { dens: 9 }); } });
  c.oggetto({ perno: [0.12, Y, -4.45], sposta: [0, 0.6, 0.3], gira: [0, 1.3, 0.6] }, () => { c.con({ x: 0.1, y: Y + 0.02, z: -4.45, ry: 0.5 }, () => { c.box(0, 0.01, 0, 0.46, 0.025, 0.24, C.legnoScuro, { dens: 8 }); c.sfera([0, 0.09, 0], 0.2, 0.09, 0.095, (u, v, x) => (Math.abs(((x / 0.08) % 1 + 1) % 1 - 0.5) < 0.12 && v > 0.6 ? C.crema : C.ambra), { dens: 9 }); }); });
  c.oggetto({ perno: [-0.05, Y, -3.05], sposta: [0.35, 0.2, 0.1], gira: [0, 2, 0], scala: 1.5 }, () => c.tornio([-0.02, Y, -3.0], [[0.08, 0], [0.1, 0.05], [0.09, 0.14], [0.05, 0.2], [0.065, 0.27]], C.panna, { dens: 10 }));
  // sedie: nel secondo ricordo una è sul soffitto
  const S = [[-1.02, -4.4, 1.57], [-1.05, -3.2, 1.75], [1.02, -4.4, -1.57], [1.1, -3.1, -1.9]];
  S.forEach(([x, z, ry], i) => c.oggetto({ perno: [x, F + 0.5, z], sposta: [[0, 2.2, 0], [-0.9, 0, 1.2], [0.7, 1.1, 0], [0.3, 0, 1.6]][i], gira: [[3.14, 0, 0], [0, 1, 0], [0, 0, 0.9], [-1.5, 0.4, 0]][i] }, () => c.con({ x, y: F, z, ry: ry, s: 1.06 }, () => sedia(c))));
  // lampada sopra la tavola
  c.cil([0, H, -3.8], [0, 1.25, -3.8], 0.012, 0.012, C.notte, { dens: 10 }); c.tornio([0, 0.9, -3.8], [[0.44, 0], [0.4, 0.06], [0.16, 0.28], [0.05, 0.36]], C.corallo, { dens: 7, emi: 1.1 }); c.disco([0, 0.92, -3.8], 0.4, 0.4, C.oro, { dens: 6, emi: 3.4 });
  // fornelli e pensili a sinistra
  const X = -W + 0.32; c.box(X, -1.05, -4.7, 0.62, 0.9, 5.4, (u, v, x, y, z) => { const a = ((z / 0.62) % 1 + 1) % 1; return a < 0.04 || y > -0.68 ? C.legnoScuro : a > 0.44 && a < 0.56 && Math.abs(y + 0.76) < 0.02 ? C.oro : C.salvia; }, { dens: 1.9 }); c.box(X, -0.575, -4.7, 0.68, 0.05, 5.45, C.legno, { dens: 3 });
  c.box(-W + 0.18, 0.95, -5.4, 0.36, 0.75, 3.6, (u, v, x, y, z) => { const a = ((z / 0.6) % 1 + 1) % 1; return a < 0.05 ? C.legnoScuro : a > 0.85 && Math.abs(y - 0.7) < 0.05 ? C.oro : C.salvia; }, { dens: 2 });
  c.box(X + 0.02, -1.02, -3.0, 0.66, 0.92, 0.72, (u, v, x, y, z) => (Math.abs(y + 1.12) < 0.2 && Math.abs(z + 3) < 0.25 ? C.ambra : C.panna), { dens: 3 }); for (const [a, b] of [[-0.14, -2.84], [0.14, -2.84], [-0.14, -3.16], [0.14, -3.16]]) c.disco([X + a, -0.54, b], 0.1, 0.1, (u, v) => (v > 0.6 ? C.notte : C.corallo), { dens: 10, emi: 1 });
  c.oggetto({ perno: [X, -0.55, -3.1], sposta: [2.2, 0.7, 0.4], gira: [0.6, 0, 0.7], scala: 1.4 }, () => { c.tornio([X, -0.53, -3.1], [[0.16, 0], [0.17, 0.24], [0.18, 0.245], [0.02, 0.29]], C.rosso, { dens: 8 }); c.sfera([X, -0.22, -3.1], 0.03, 0.03, 0.03, C.oro, { dens: 14 }); c.cil([X, -0.35, -2.92], [X, -0.33, -2.82], 0.02, 0.02, C.notte, { dens: 14 }); });
  c.polvere(1.6, (r, q) => { const h = r(); q.x = X + Math.sin(h * 9) * 0.12 * h + (r() - 0.5) * 0.2 * (0.3 + h); q.y = -0.2 + h * 1.4; q.z = -3.1 + (r() - 0.5) * 0.2 * (0.3 + h); q.k = 0.5; }, C.panna, { emi: 0.6, moto: 110, grana: 0.4 });
  // frigorifero e credenza a destra
  c.oggetto({ perno: [W - 0.35, F, -6.6], sposta: [-0.1, 0.35, 1.3], gira: [0, -0.35, 0.2] }, () => { c.con({ x: W - 0.36, y: F, z: -6.9 }, () => { c.box(0, 0.9, 0, 0.66, 1.8, 0.72, (u, v, x, y) => (Math.abs(y - 1.25) < 0.02 ? C.blu : C.polvere), { dens: 3 }); c.box(-0.35, 0.95, 0.28, 0.03, 0.4, 0.03, C.oro, { dens: 9 }); c.box(-0.35, 1.45, 0.28, 0.03, 0.25, 0.03, C.oro, { dens: 9 }); for (let i = 0; i < 5; i++) c.box(-0.345, 0.75 + h1(i) * 0.9, -0.25 + h1(i + 9) * 0.42, 0.02, 0.1, 0.08, [C.rosso, C.oro, C.panna, C.corallo, C.foglia][i], { dens: 16 }); }); });
  c.oggetto({ perno: [W - 0.3, F, -4.2], sposta: [0, 0.3, 1.1], gira: [0.1, 0, 0] }, () => c.con({ x: W - 0.26, y: F, z: -4.2 }, () => { c.box(0, 0.45, 0, 0.5, 0.9, 1.9, (u, v, x, y, z) => (Math.abs(((z / 0.62) % 1 + 1) % 1 - 0.5) < 0.03 ? C.legnoScuro : C.legno), { dens: 2.6 }); for (const y of [1.25, 1.65, 2.05]) c.box(0.1, y, 0, 0.26, 0.04, 1.9, C.legno, { dens: 4 }); for (const z of [-0.95, 0.95]) c.box(0.1, 1.5, z, 0.26, 1.15, 0.04, C.legno, { dens: 4 });
    for (let i = 0; i < 12; i++) c.con({ x: 0.13, y: 1.42 + Math.floor(i / 6) * 0.4, z: -0.75 + (i % 6) * 0.3, rz: 1.35 }, () => c.disco([0, 0, 0], 0.13, 0.13, (u, v) => (v > 0.75 ? [C.azzurro, C.corallo][i % 2] : C.bianco), { dens: 7 })); }));
  // orologio: nel secondo ricordo segna un'altra ora
  c.oggetto({ perno: [1.65, 0.95, -L + 0.06], sposta: [0.3, -0.5, 0], gira: [0, 0, 2.2], scala: 1.5 }, () => c.con({ x: 1.65, y: 0.95, z: -L + 0.07 }, () => { c.con({ rx: Math.PI / 2 }, () => c.disco([0, 0, 0], 0.33, 0.33, (u, v) => (v > 0.88 ? C.legnoScuro : v > 0.7 && Math.abs(((u * 12) % 1) - 0.5) > 0.4 ? C.notte : C.bianco), { dens: 14 })); c.box(0.05, 0.05, 0.03, 0.15, 0.025, 0.01, C.notte, { dens: 24 }); c.con({ rz: 0.4 }, () => c.box(0, 0.11, 0.03, 0.02, 0.22, 0.01, C.notte, { dens: 24 })); }));
  c.con({ x: 2.2, y: -0.1, z: -L + 0.04 }, () => quadro(c, 0.5, 0.7, 2));
  fascio(c, -0.64, 0.64, -1.45, 0.72, -L, dir, 5, 9, C.oro);
  return c.finisci(N);
}

/* ---- il cortile: la sedia grande come una casa, l'albero, l'altalena ---- */

export const ALBERO = 50, PERNO = [-1.25, 4.75, -ALBERO + 1.2];
export function cortile(THREE, N) {
  const c = new Cantiere(THREE, 51, illumina({ amb: [0.2, 0.25, 0.5], sole: { dir: [0, 0.16, -0.987], col: [1, 0.5, 0.24], forza: 1.35 }, punti: [{ x: 0, y: 3, z: -70, col: [1, 0.5, 0.26], forza: 0.9, raggio: 26 }] }));
  // prato: più fitto vicino al sentiero
  c.pezzo(900, (r, q) => { const s = r() * 2 - 1, a = Math.abs(s); q.x = Math.sign(s) * (a ** 2.1) * 42; q.z = 6 - r() * 100; const e = r(); q.y = F + 0.1 * Math.sin(q.x * 0.3) * Math.sin(q.z * 0.2) * Math.min(1, a * 3) + (a > 0.18 ? e * e * 0.32 : 0); q.nx = 0; q.ny = 0.5; q.nz = -0.8; q.b = 0.45 + e; q.k = 0.32 + a * 1.5; q.u = a; }, (u, v, x, y, z) => { if (Math.abs(x) < 0.75 + 0.15 * Math.sin(z)) return ((z / 0.8) % 1 + 1) % 1 < 0.15 ? C.legnoScuro : C.crema; const k = h1(Math.floor(x * 1.7) + Math.floor(z * 1.3) * 57); return k > 0.93 ? C.corallo : mis(C.erba, C.foglia, k); }, { dens: 1, moto: 60 });
  // la sedia
  c.con({ y: F, z: -17, s: 23 }, () => sedia(c, C.legno, 0.42));
  // la casa vera, piccola accanto alla sedia
  c.con({ x: 13.5, y: F, z: -25, ry: -0.35 }, () => { const m = (u, v, x, y) => (y > 0.7 && y < 1.9 && Math.abs(Math.abs(x) - 1.35) < 0.45 ? C.oro : y > 2.9 && Math.abs(x) < 0.4 && y < 3.6 ? C.oro : y < 1.8 && Math.abs(x) < 0.45 ? C.rosso : C.crema);
    c.box(0, 1.6, 0, 5, 3.2, 4.4, m, { dens: 0.5 }); for (const x of [-1.35, 1.35]) c.quad([x - 0.45, 0.75, 2.24], [0.9, 0, 0], [0, 1.1, 0], (u, v) => (Math.abs(u - 0.5) < 0.05 || Math.abs(v - 0.5) < 0.05 ? C.legnoScuro : C.oro), { emi: 3, dens: 2 });
    for (const s of [-1, 1]) c.quad([s * 2.9, 2.95, -2.5], [-s * 2.9, 2.3, 0], [0, 0, 5], C.pescaScura, { dens: 0.6 }); c.box(1.4, 5, -0.6, 0.6, 1.4, 0.6, C.legno, { dens: 0.8 }); });
  // steccato
  for (let i = 0; i < 46; i++) for (const s of [-1, 1]) if (i % 9 !== 4) { const z = -3 - i * 1.7, x = s * (6.5 + 1.2 * Math.sin(i * 0.3)); c.box(x, F + 0.5, z, 0.05, 1, 0.2, C.panna, { dens: 0.6 }); c.box(x, F + 0.65, z - 0.85, 0.04, 0.07, 1.7, C.panna, { dens: 0.8 }); }
  // panni stesi
  c.oggetto({ perno: [-4, 0, -33], sposta: [7.5, 0.3, 1], gira: [0, 0.5, 0] }, () => { for (const x of [-6.2, -1.9]) c.cil([x, F, -34], [x, 1.1, -34], 0.05, 0.05, C.legno, { dens: 2 }); c.tubo(Array.from({ length: 9 }, (_, i) => [-6.2 + i * 0.54, 1.0 - 0.18 * Math.sin(i / 8 * 3.14), -34]), 0.012, C.panna, { dens: 5 }); c.muove(200, () => [[-5.9, 1.3, C.bianco], [-4.45, 0.9, C.rosa], [-3.4, 1.25, C.polvere]].forEach(([x, w, k], i) => c.sup((u, v) => [x + u * w, 0.85 - v * 1.5, -34 + 0.1 * Math.sin(u * 7 + i) * v], k, { dens: 1.6, emi: 0.9 }))); });
  // albero
  const base = [2.7, F, -ALBERO], punte = [], r = c.r;
  const ramo = (a, d, len, rag, liv) => { const p = [a]; let x = a, v = d; const n = 5; for (let i = 0; i < n; i++) { v = [v[0] + (r() - 0.5) * 0.35, v[1] + (r() - 0.42) * 0.3, v[2] + (r() - 0.5) * 0.35]; const l = Math.hypot(...v); v = v.map((k) => k / l); x = [x[0] + v[0] * len / n, x[1] + v[1] * len / n, x[2] + v[2] * len / n]; p.push(x); }
    c.tubo(p, (k) => rag * (1 - 0.55 * k), mis(C.legnoScuro, C.noce, r()), { dens: liv ? 0.9 : 1.6 }); if (liv >= 3) { punte.push(x, p[3]); return; } const m = liv ? 3 : 5; for (let i = 0; i < m; i++) { const an = i / m * 6.283 + r() * 0.8, s = 0.75 + r() * 0.4; const o = p[liv ? 2 + (i % 4) : 5 - (i % 2)]; ramo(o, [v[0] * 0.5 + Math.cos(an) * s, v[1] * 0.6 + 0.35, v[2] * 0.5 + Math.sin(an) * s], len * (0.6 + r() * 0.15), rag * 0.48, liv + 1); } };
  ramo(base, [-0.06, 1, 0], 4.6, 0.6, 0); for (let i = 0; i < 6; i++) c.cil([base[0], F + 0.7, base[2]], [base[0] + Math.cos(i * 1.05) * 1.3, F, base[2] + Math.sin(i * 1.05) * 1.3], 0.3, 0.06, C.legnoScuro, { dens: 1.2 });
  c.tubo([[2.6, 3.4, -ALBERO], [1.2, 4.5, -ALBERO + 0.6], [-0.4, 4.85, -ALBERO + 1.1], [-2.6, 4.95, -ALBERO + 1.3], [-4.2, 5.3, -ALBERO + 1.3]], (k) => 0.32 - 0.2 * k, C.noce, { dens: 2.4 }); punte.push([-4.2, 5.5, -ALBERO + 1.3], [-3, 5.6, -ALBERO + 1.6]);
  for (const p of punte) c.pezzo(5.2, (r2, q) => { let a, b, d; do { a = r2() * 2 - 1; b = r2() * 2 - 1; d = r2() * 2 - 1; } while (a * a + b * b + d * d > 1); q.x = p[0] + a * 1.15; q.y = p[1] + b * 0.8 + 0.2; q.z = p[2] + d * 1.15; q.nx = a * 0.3; q.ny = 0.35; q.nz = -0.85; q.b = 0.35 + 0.9 * r2() ** 2; q.k = 0.8; q.u = r2(); }, (u) => (u < 0.5 ? C.foglia : u < 0.8 ? C.pesca : C.corallo), { moto: 160, dens: 0.9 });
  c.polvere(14, (r2, q) => { q.x = (r2() - 0.4) * 12; q.y = F + r2() * 7; q.z = -ALBERO + (r2() - 0.5) * 9; q.k = 0.6; }, C.foglia, { moto: 200, emi: 0.8 });
  // altalena (moto 255: oscilla attorno a PERNO)
  c.oggetto({ perno: [-1.25, F + 0.6, -ALBERO + 1.2], sposta: [-1.3, 0, 0] }, () => c.muove(255, () => { for (const x of [-0.42, 0.42]) c.tubo([[PERNO[0] + x, PERNO[1], PERNO[2]], [PERNO[0] + x, -0.86, PERNO[2]]], 0.035, C.legnoScuro, { dens: 7, emi: 0.35 }); c.box(PERNO[0], -0.88, PERNO[2], 1.1, 0.1, 0.4, C.rosso, { dens: 18, emi: 1.0 }); }));
  return c.finisci(N);
}

/* ---- un tratto di corridoio, lungo 12, ripetuto ---- */

export const TRATTO = 12;
export function corridoio(THREE, N) {
  const W = 1.25, H = 1.55, L = TRATTO, luci = [-3, -9];
  const c = new Cantiere(THREE, 67, illumina({ amb: [0.16, 0.22, 0.46], punti: luci.map((z) => ({ x: 0, y: 1.1, z, col: [1, 0.6, 0.28], forza: 2.6, raggio: 1.4 })), sole: { dir: [0, 0.1, -0.99], col: [0.8, 0.75, 0.7], forza: 1.2 } }));
  const muro = (u, v, x, y, z) => { if (y < F + 0.16) return C.legnoScuro; if (y < -0.5) return y > -0.56 ? C.oro : Math.abs(((z / 0.75) % 1 + 1) % 1 - 0.5) > 0.42 || y < -1.24 ? C.legno : C.noce; if (y > 1.4) return C.oro; const k = ((z / 0.5) % 1 + 1) % 1, m = Math.hypot(k - 0.25, ((y / 0.5 % 1) + 1) % 1 - 0.5); return m < 0.14 ? C.oro : k < 0.5 ? C.azzurro : k < 0.55 || k > 0.95 ? C.panna : C.polvere; };
  c.quad([-W, F, 0], [2 * W, 0, 0], [0, 0, -L], (u, v, x, y, z) => { const a = Math.abs(x); if (a < 0.62) { if (a > 0.52) return C.oro; const k = Math.abs(((z / 1.2) % 1 + 1) % 1 - 0.5) * 1.2 + a; return k < 0.3 ? C.oro : k < 0.4 ? C.panna : C.rosso; } return assi(1.6, C.noce, C.legno)(u, v, x, y, z); }, { dens: 1.35 });
  c.quad([-W, F, -L], [0, 0, L], [0, H - F, 0], muro, { dens: 1 }); c.quad([W, F, 0], [0, 0, -L], [0, H - F, 0], muro, { dens: 1 }); c.quad([-W, H, -L], [2 * W, 0, 0], [0, 0, L], (u, v, x, y, z) => (((z / 3) % 1 + 1) % 1 < 0.06 ? C.oro : C.crema), { dens: 0.6 });
  [[-1, -1.2, C.panna, 0], [1, -4.0, C.corallo, 0.9], [-1, -7.0, C.salvia, 0.6], [1, -10.2, C.panna, 0]].forEach(([s, z, k, ap], i) => c.oggetto({ perno: [s * W, 0, z], sposta: [0, [0.7, 0.3, 0.9, 0.5][i], [0.4, -0.8, 0.9, -0.6][i]], gira: [[3.14, 0.4, 3.14, -0.3][i], 0, 0] }, () => { c.con({ x: s * (W - 0.03), y: F, z: z - s * 0.43, ry: s > 0 ? -Math.PI / 2 : Math.PI / 2 }, () => { if (ap) c.quad([0, 0, 0.012], [0.86, 0, 0], [0, 2.1, 0], C.oro, { emi: 3.2, dens: 3 }); porta(c, k, -ap); for (const x of [-0.06, 0.92]) c.box(x, 1.07, 0.02, 0.1, 2.2, 0.09, C.panna, { dens: 4 }); c.box(0.43, 2.16, 0.02, 1.08, 0.1, 0.09, C.panna, { dens: 4 }); }); }));
  [[-1, -3.4, 0], [-1, -4.7, 1], [1, -1.6, 2], [1, -6.6, 3], [1, -7.9, 0], [-1, -9.6, 3]].forEach(([s, z, k], i) => c.oggetto({ perno: [s * W, 0.35, z], sposta: [0, 0.3 - 0.6 * (i % 2), 0.4], gira: [0.6 - 0.4 * i, 0, 0], scala: 1.35 }, () => c.con({ x: s * (W - 0.03), y: 0.4, z, ry: -s * Math.PI / 2 }, () => quadro(c, k % 2 ? 0.52 : 0.8, k % 2 ? 0.7 : 0.55, k))));
  for (const z of luci) { c.cil([0, H, z], [0, 1.25, z], 0.012, 0.012, C.oro, { dens: 10 }); c.sfera([0, 1.14, z], 0.15, 0.13, 0.15, C.oro, { emi: 3.6, dens: 8 }); }
  return c.finisci(N);
}

/* ---- il mare in fondo al corridoio, con le cose della casa alla deriva ---- */

export function mare(THREE, N) {
  const c = new Cantiere(THREE, 83, illumina({ amb: [0.22, 0.28, 0.52], sole: { dir: [0, 0.2, -0.98], col: [1, 0.62, 0.3], forza: 3 } }));
  c.pezzo(1000, (r, q) => { const d = 1.2 * Math.exp(r() * 4.75), s = (r() + r() + r()) / 1.5 - 1; q.x = s * (d * 1.5 + 5); q.z = 2 - d; q.y = F - 0.1; q.k = d * 0.05 + 0.05; const via = Math.exp(-((q.x / (0.8 + d * 0.1)) ** 2)); q.b = 1; q.u = via; q.v = r(); }, (u, v) => { const k = v ** 3; return u * v > 0.32 ? [2.5 * u, 1.4 * u, 0.62 * u] : [0.09 + 0.5 * u + 0.35 * k, 0.17 + 0.28 * u + 0.28 * k, 0.4 + 0.1 * u + 0.25 * k]; }, { emi: 1, moto: 230 });
  c.polvere(200, (r, q) => { const f = Math.floor(r() * 9), a = h1(f) * 130 - 65, w = 14 + 22 * h1(f + 5), y = 9 + f * 4.2; q.x = a + (r() + r() - 1) * w; q.y = y + (r() + r() - 1) * 0.9 * (1 + Math.sin(q.x * 0.2 + f)); q.z = -105; q.k = 0.75; q.v = f / 9; }, (u, v) => mis([1.7, 0.72, 0.4], [0.5, 0.42, 0.7], v), { emi: 1, moto: 0 });
  c.muove(230, () => {
    c.oggetto({ perno: [-4.2, -1.5, -12], sposta: [1.5, 0.3, -3], gira: [0, 1.2, 0.1] }, () => c.con({ x: -4.4, y: -1.75, z: -12, ry: 0.7, rz: 0.06, s: 1.5 }, () => letto(c)));
    c.oggetto({ perno: [4.6, -1.5, -14], sposta: [-1, 0.2, -2], gira: [0, 0.6, -0.2] }, () => c.con({ x: 4.2, y: -1.75, z: -14, ry: -0.35, rz: -0.07, s: 1.5 }, () => { porta(c, C.corallo, -0.5); for (const x of [-0.06, 0.92]) c.box(x, 1.07, 0, 0.1, 2.2, 0.12, C.panna, { dens: 3 }); c.box(0.43, 2.16, 0, 1.08, 0.1, 0.12, C.panna, { dens: 3 }); }));
    c.oggetto({ perno: [1.9, -1.4, -8.4], sposta: [-4.5, 0, -1], gira: [0.4, 2, 0] }, () => c.con({ x: 2.3, y: -1.72, z: -8.6, ry: 2.4, rz: 0.22, s: 1.05 }, () => sedia(c)));
    c.con({ x: -1.9, y: -1.65, z: -18, rz: 0.15, s: 2.4 }, () => lampadaTavolo(c));
  });
  return c.finisci(N);
}

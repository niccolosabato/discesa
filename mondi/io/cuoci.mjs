/* Trasforma la scultura nella mappa del volto: node mondi/io/cuoci.mjs
   Scrive mappa-volto.js (raggi, occlusione, zone), che è ciò che il mondo carica. */
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { writeFileSync } from 'node:fs'; import { gzipSync } from 'node:zlib'; import { availableParallelism } from 'node:os';
import { distanza, testa, collo, OCCHIO, palpSu, palpGiu, labSu, labMe, labGiu } from './scultura.mjs';
import { LARGO as W, ALTO as H, TESTA, raggioDi } from './mappa.js';
const lim = (v) => Math.min(1, Math.max(0, v)), ss = (a, b, v) => { v = lim((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const MAX = 34;
function raggio(O, d, ch, forma) {      // dall'esterno verso l'interno, poi bisezione
  let r = MAX, prima = MAX; const D = (r) => forma(O[0] + d[0] * r, O[1] + d[1] * r, O[2] + d[2] * r, ch);
  for (let i = 0; i < 260; i++) { const e = D(r); if (e < 0.002) { let a = r - 0.02, b = prima; if (e < 0) { a = r; for (let k = 0; k < 20; k++) { const m = (a + b) / 2; D(m) < 0 ? (a = m) : (b = m); } return a; } return r; } prima = r; r -= Math.max(0.006, e * 0.45); if (r < 1) return 1; }
  return r;
}
if (isMainThread) {
  const N = availableParallelism(), ro = new Uint16Array(W * H), rc = new Uint16Array(W * H), al = [0, 1, 2, 3, 4].map(() => new Uint8Array(W * H));
  await Promise.all([...Array(N)].map((_, i) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { i, N } });
    w.on('message', (m) => { for (const q of m) { ro.set(q.ro, q.y * W); rc.set(q.rc, q.y * W); al.forEach((a, k) => a.set(q.al[k], q.y * W)); } }); w.on('error', no); w.on('exit', ok); })));
  /* differenze fra vicini, byte alti e bassi separati: si comprime molto meglio */
  const n = W * H, tutto = new Uint8Array(n * 9);
  const D = (a, b) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, v = (a[i] - (x ? a[i - 1] : y ? a[i - W] : 0)) & 65535, z = ((v << 1) ^ (v & 32768 ? 65535 : 0)) & 65535; tutto[b + i] = z >> 8; tutto[b + n + i] = z & 255; } };
  D(ro, 0); const dc = ro.map((v, i) => (rc[i] - v) & 65535); D(dc, 2 * n);
  al.forEach((a, k) => { for (let i = n - 1; i >= 0; i--) tutto[(4 + k) * n + i] = (a[i] - (i % W ? a[i - 1] : 0)) & 255; });
  const z = gzipSync(tutto, { level: 9 }); writeFileSync(new URL('./mappa-volto.js', import.meta.url), `/* generato da cuoci.mjs: la mappa del volto scolpito */\nexport const MAX = ${MAX};\nexport default '${z.toString('base64')}';\n`);
  console.log('mappa', (z.length / 1024).toFixed(0), 'KB');
} else {
  const { i, N } = workerData, out = [];
  for (let y = i; y < H; y += N) {
    const q = { y, ro: new Uint16Array(W), rc: new Uint16Array(W), al: [0, 1, 2, 3, 4].map(() => new Uint8Array(W)) };
    for (let x = 0; x < W; x++) {
      const [O, d] = raggioDi(x, y), forma = y < TESTA ? testa : collo, a = raggio(O, d, 0, forma), vic = Math.abs(d[0]) < 0.75 && d[2] > 0.3 && Math.abs(d[1]) < 0.4, b = vic && y < TESTA ? raggio(O, d, 1, forma) : a;
      q.ro[x] = a / MAX * 65535; q.rc[x] = b / MAX * 65535;
      const p = O.map((o, k) => o + d[k] * a), X = p[0], Y = p[1], Z = p[2], e = 0.03;
      const n = [0, 1, 2].map((k) => { const s = [0, 0, 0]; s[k] = e; return forma(X + s[0], Y + s[1], Z + s[2]) - forma(X - s[0], Y - s[1], Z - s[2]); }), l = Math.hypot(...n) || 1;
      let ao = 0, pe = 1, so = 0; for (const h of [0.12, 0.35, 0.8, 1.6, 3]) { ao += pe * Math.max(0, h - distanza(X + n[0] / l * h, Y + n[1] / l * h, Z + n[2] / l * h)) / h; so += pe; pe *= 0.8; }
      q.al[0][x] = 255 * lim(1 - ao / so * 1.35);
      /* labbra */
      const fr = ss(-2.5, -1.5, Z), s = labSu(X), g = labGiu(X), lb = ss(-0.07, 0.07, s - Y) * ss(-0.09, 0.09, Y - g) * (1 - ss(2.35, 2.6, X)) * fr; q.al[1][x] = 255 * lb;
      /* sopracciglia: un arco che si assottiglia verso la tempia */
      const t = lim((X - 1.35) / 4.0), cy = 1.62 + 0.95 * Math.sin(Math.min(1, t * 1.25) * 1.75) - 0.75 * t * t, sp = 0.40 * (1 - 0.72 * t) * ss(-0.02, 0.12, t);
      q.al[2][x] = 255 * ss(1.0, 0.25, Math.abs(Y - cy) / Math.max(0.05, sp)) * ss(1.1, 1.5, X) * ss(5.55, 4.9, X) * ss(-6, -4, Z);
      /* capelli: attaccatura rotonda, basette, nuca */
      const lato = ss(4.2, 6.6, X), attacc = 7.4 - 0.55 * (X / 5) ** 2 - 1.1 * Math.exp(-((X - 4.4) ** 2) / 2) * 0.3; let ca = Math.max(ss(-1.3, 1.0, Y - attacc), ss(-4.9, -6.2, Z) * ss(-2.9 , -1.8, Y) * lato, ss(-9.8, -11.3, Z) * ss(-8, -6.2, Y));
      const ox = Math.hypot((Y + 1.5) / 3.1, (Z + 9.6) / 2.0); if (X > 6) ca *= ss(0.8, 1.05, ox); q.al[3][x] = 255 * ca;
      /* occhio scoperto: 255 sul bulbo, valori medi sul bordo delle ciglia */
      const ex = X - OCCHIO.x, ey = Y - OCCHIO.y, ez = Z - OCCHIO.z, bul = Math.hypot(ex, ey, ez) - OCCHIO.r; let oc = 0;
      if (Math.abs(ex) < 2 && Math.abs(ey) < 1.6 && ez > 0) { const in_ = Math.min(palpSu(ex) - ey, ey - palpGiu(ex)); const cig = 120 * Math.max(Math.exp(-(((ey - palpSu(ex) - 0.06) / 0.075) ** 2)), 0.45 * Math.exp(-(((ey - palpGiu(ex) + 0.05) / 0.05) ** 2))) * ss(-1.75, -1.3, ex) * ss(2.0, 1.6, ex); oc = Math.max(cig, bul < 0.02 ? 255 * ss(-0.12, 0.01, in_) : 0); }
      q.al[4][x] = oc;
    }
    out.push(q);
  }
  parentPort.postMessage(out);
}

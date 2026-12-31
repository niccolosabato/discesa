/*
  Il nucleo: un motore granulare che vive nel thread dell'audio, così la grafica non può farlo saltare.
  - materie: campioni sintetizzati da materia.js
  - nubi: sciami continui di grani presi da una materia; con `cade` scendono (o, se negativo, salgono) per sempre senza arrivare
  - colpi: una materia suonata una volta sola, con la sua curva
  - spazio: riverbero a otto linee la cui grandezza si può muovere: mentre cambia, le code si piegano
  - velocità: piega verso il basso tutto ciò che sta già suonando, allunga i grani e allarga lo spazio
  I valori arrivano come messaggi { t, ... }: senza t valgono subito, con t aspettano quel momento.
*/
const LINEE = [0.0297, 0.0371, 0.0411, 0.0437, 0.0533, 0.0617, 0.0719, 0.0797], LUNGA = 32768, VOCI = 150, RISERVA = 24;   // posti che i grani lasciano liberi ai colpi
const NUBE = { g: 0, tono: 1, dura: 0.2, fitto: 12, pos: 0.5, sparso: 0.5, avanza: 0, trema: 0, pan: 0, largo: 0.8, riv: 0.4, taglio: 12000, cade: 0, indietro: 0 };
const TUTTO = { porta: 1, nubi: 1, vel: 0, riv: 1, coda: 3, spazio: 1, scuro: 0.4, spinta: 1, sub: 0, subHz: 36.7 };
const TEMPI = { porta: 0.012, nubi: 0.05, vel: 0.1, riv: 0.3, coda: 0.4, spazio: 0.7, scuro: 0.4, spinta: 0.3, sub: 0.25, subHz: 0.3 };

class Nucleo extends AudioWorkletProcessor {
  constructor() {
    super();
    this.materie = {}; this.nubi = new Map(); this.attesa = []; this.fine = false;
    this.v = { ...TUTTO }; this.m = { ...TUTTO };
    this.voci = Array.from({ length: VOCI }, () => ({ viva: false, b: null, x: 0, r: 1, k: 1, kn: 0, n: 0, l: 0, a: 1, z: 1, L: 0, R: 0, riv: 0, c: 1, y: 0, nube: null, vicino: false, ritardo: 0 }));
    this.linee = LINEE.map(() => new Float32Array(LUNGA)); this.w = 0; this.sm = new Float32Array(8); this.let = new Float32Array(8);
    this.dif = [0.0051, 0.0077, 0.0113, 0.0067, 0.0089, 0.0127].map((s) => ({ b: new Float32Array(Math.round(s * sampleRate)), i: 0 }));
    this.hl = 0; this.hr = 0; this.f1 = 0; this.f2 = 0;
    this.S = Array.from({ length: 6 }, () => new Float32Array(128));   // nubi e colpi (s, d), vicino (s, d), mandata (s, d)
    this.port.onmessage = ({ data }) => { if (data.eco) return this.port.postMessage(data.eco); if (data.t > currentTime) { this.attesa.push(data); this.attesa.sort((a, b) => a.t - b.t); } else this.fa(data); };
  }
  /* un numero non valido ammutolirebbe tutto per sempre: si scarta */
  sano(d) { for (const k in d) if (typeof d[k] === 'number' && !Number.isFinite(d[k])) delete d[k]; return d; }
  fa(d) {
    for (const k of ['tutto', 'a', 'colpo']) if (d[k]) this.sano(d[k]);
    if (d.materie) Object.assign(this.materie, d.materie);
    if (d.tutto) Object.assign(this.m, d.tutto);
    if (d.nube) {
      let n = this.nubi.get(d.nube);
      if (!n && (!d.mat || !d.a)) return;                             // messaggio in ritardo per una nube già andata
      if (!n) { n = { v: { ...NUBE, ...d.a, g: 0 }, m: { ...NUBE }, tempo: 0.2, conta: 0, giro: 0, fase: Math.random(), g0: 0, scelte: null, mat: d.mat, via: false, viva: 0 }; this.nubi.set(d.nube, n); }
      if (d.mat) n.mat = d.mat; if (d.a) Object.assign(n.m, d.a); if (d.tempo) n.tempo = d.tempo; if (d.scelte) n.scelte = d.scelte;
      if (d.via) { n.via = true; n.m.g = 0; n.tempo = d.via; }
    }
    if (d.colpo) this.colpo(d.colpo, Math.max(0, Math.round(((d.t ?? 0) - currentTime) * sampleRate)));
    if (d.zitti) for (const v of this.voci) if (v.viva && !v.nube && !v.vicino && v.l - v.n > d.zitti * sampleRate) { v.z = d.zitti * sampleRate; v.l = v.n + v.z; }
    if (d.fine) this.fine = true;
  }
  libera() { for (const v of this.voci) if (!v.viva) return v; return null; }
  colpo(d, ritardo) {
    const b = this.materie[d.mat], v = this.libera(); if (!b || !v) return;
    const a = d.att ?? 0.005, z = d.ril ?? 0.3, r = d.tono ?? 1, p = ((d.pan ?? 0) + 1) * Math.PI / 4, g = d.g ?? 0.5;
    v.viva = true; v.b = b; v.nube = null; v.vicino = !!d.vicino; v.ritardo = Math.min(ritardo, 127); v.y = 0; v.n = 0;
    v.r = d.indietro ? -r : r; v.x = (d.pos ?? (d.indietro ? 0.999 : 0)) * b.length;
    v.kn = d.verso ? (d.in ?? 1) * sampleRate : 0; v.k = d.verso ? (d.verso / r) ** (1 / v.kn) : 1;
    v.a = Math.max(1, a * sampleRate); v.z = Math.max(1, z * sampleRate); v.l = Math.round(Math.max(a + z, d.dura ?? 1) * sampleRate);
    v.L = Math.cos(p) * g * 1.41; v.R = Math.sin(p) * g * 1.41; v.riv = d.riv ?? 0.4; v.c = 1 - Math.exp(-6.283 * (d.taglio ?? 14000) / sampleRate);
  }
  grano(n, vel) {
    if (this.piene > VOCI - RISERVA) return; const b = this.materie[n.mat], v = this.libera(); if (!b || !v) return; this.piene++;
    const q = n.v, len = Math.max(0.012, q.dura * (0.7 + Math.random() * 0.6) * (1 + 1.4 * vel));
    let r = q.tono, g = 1;
    if (n.scelte) r *= n.scelte[(Math.random() * n.scelte.length) | 0];
    if (q.trema) r *= 2 ** ((Math.random() * 2 - 1) * q.trema / 12);
    if (q.cade) { const u = (((Math.random() * 4) | 0) + n.fase) / 4; r *= 2 ** (2 - 4 * u); g = 1.5 * Math.sin(Math.PI * u) ** 2; }
    const p = (Math.max(-1, Math.min(1, q.pan + (Math.random() * 2 - 1) * q.largo)) + 1) * Math.PI / 4;
    v.viva = true; v.b = b; v.nube = n; v.vicino = false; v.ritardo = (Math.random() * 128) | 0; v.y = 0; v.n = 0;
    v.r = Math.random() < q.indietro ? -r : r; v.x = (((q.pos + n.giro + (Math.random() - 0.5) * q.sparso) % 1) + 1) % 1 * b.length;
    v.l = Math.round(len * sampleRate); v.a = v.z = v.l / 2; v.kn = q.cade ? v.l : 0; v.k = q.cade ? 2 ** (-q.cade * (1 + 3 * vel) / sampleRate) : 1;
    v.L = Math.cos(p) * g * 1.41; v.R = Math.sin(p) * g * 1.41; v.riv = q.riv; v.c = 1 - Math.exp(-6.283 * Math.min(14000, q.taglio) / sampleRate); n.viva++;
  }
  process(_, [out]) {
    if (this.fine) return false;
    const N = out[0].length, T = N / sampleRate, V = this.v, M = this.m, [L, R, VL, VR, SL, SR] = this.S;
    while (this.attesa.length && this.attesa[0].t <= currentTime + T) this.fa(this.attesa.shift());
    const porta0 = V.porta, nubi0 = V.nubi, spazio0 = V.spazio * (1 + 0.9 * V.vel), riv0 = V.riv, spinta0 = V.spinta, sub0 = V.sub;
    for (const k in M) V[k] += (M[k] - V[k]) * (1 - Math.exp(-T / TEMPI[k]));
    const vel = V.vel, piega = 2 ** (-1.15 * vel);
    for (const s of this.S) s.fill(0); this.piene = 0; for (const v of this.voci) if (v.viva) this.piene++;

    for (const [id, n] of this.nubi) {
      const q = n.v, k = 1 - Math.exp(-T / n.tempo); n.g0 = q.g; for (const x in q) q[x] += (n.m[x] - q[x]) * k;
      n.giro = (n.giro + q.avanza * T * (1 - 0.8 * vel)) % 1; n.fase = (n.fase + q.cade * (1 + 3 * vel) * T + 1) % 1;
      if (n.via && q.g < 1e-4) { if (!n.viva) this.nubi.delete(id); continue; }
      if (q.g < 1e-4) continue;
      n.conta += q.fitto * (1 + 0.7 * vel) * T; while (n.conta >= 1) { n.conta -= 0.55 + Math.random() * 0.9; this.grano(n, vel); }
    }

    for (const v of this.voci) {
      if (!v.viva) continue;
      const b = v.b, W = b.length, dl = v.vicino ? VL : L, dr = v.vicino ? VR : R, n = v.nube, pg = v.vicino ? 1 : piega;
      let g = n ? n.g0 * nubi0 : 1; const dg = n ? (n.v.g * V.nubi - g) / N : 0;
      for (let i = v.ritardo; i < N; i++) {
        if (v.n >= v.l) { v.viva = false; if (n) n.viva--; break; }
        let e = 1; if (v.n < v.a) e = 0.5 - 0.5 * Math.cos(Math.PI * v.n / v.a);
        const resta = v.l - v.n; if (resta < v.z) e *= 0.5 - 0.5 * Math.cos(Math.PI * resta / v.z);
        const j = v.x | 0, f = v.x - j, x = b[j] + (b[j + 1 < W ? j + 1 : 0] - b[j]) * f; v.y += v.c * (x - v.y);
        const y = v.y * e * (g + dg * i), l = y * v.L, r = y * v.R;
        dl[i] += l; dr[i] += r; SL[i] += l * v.riv; SR[i] += r * v.riv;
        v.x += v.r * pg; if (v.x >= W) v.x -= W; else if (v.x < 0) v.x += W; if (!(v.x >= 0 && v.x < W)) v.x = 0;
        if (v.kn > 0) { v.r *= v.k; v.kn--; } v.n++;
      }
      v.ritardo = 0;
    }

    /* spazio */
    const chiusa = V.porta < 0.02 ? 0.97 : 1, damp = 1 - 0.93 * V.scuro, spazio1 = V.spazio * (1 + 0.9 * vel), let8 = this.let, sm = this.sm;
    const gi = this.gi ??= new Float32Array(8), l0 = this.l0 ??= new Float32Array(8), l1 = this.l1 ??= new Float32Array(8);
    for (let k = 0; k < 8; k++) { const o = 1 + 0.0025 * Math.sin(currentTime * (0.31 + k * 0.083) + k); l0[k] = this.p0?.[k] ?? LINEE[k] * spazio0 * sampleRate; l1[k] = Math.min(LUNGA - 4, LINEE[k] * spazio1 * o * sampleRate); gi[k] = 10 ** (-3 * LINEE[k] * spazio1 / V.coda) * chiusa; }
    this.p0 ??= new Float32Array(8); this.p0.set(l1);
    const diff = (d, x) => { const y = d.b[d.i], z = x - 0.62 * y; d.b[d.i] = z; if (++d.i >= d.b.length) d.i = 0; return y + 0.62 * z; };
    const dp = (V.porta - porta0) / N, drv = (V.riv - riv0) / N, ds = (V.spinta - spinta0) / N, dsub = (V.sub - sub0) / N;
    const hz = V.subHz * 2 ** (-0.35 * vel) * 6.28318 / sampleRate, D = this.dif;
    for (let i = 0; i < N; i++) {
      const q = i / N, pt = porta0 + dp * i; let a = SL[i], c = SR[i];
      this.hl += 0.012 * (a - this.hl); this.hr += 0.012 * (c - this.hr); a -= this.hl; c -= this.hr;
      a = diff(D[2], diff(D[1], diff(D[0], a))); c = diff(D[5], diff(D[4], diff(D[3], c)));
      let somma = 0;
      for (let k = 0; k < 8; k++) { let x = this.w - (l0[k] + (l1[k] - l0[k]) * q); if (x < 0) x += LUNGA; const j = x | 0, f = x - j, B = this.linee[k], y = B[j] + (B[(j + 1) & (LUNGA - 1)] - B[j]) * f; sm[k] += damp * (y - sm[k]); let8[k] = sm[k]; somma += sm[k]; }
      somma *= 0.25;
      for (let k = 0; k < 8; k++) { const z = (let8[k] - somma) * gi[k] + (k & 1 ? c : a) * 0.5; this.linee[k][this.w] = z > 4 ? 4 : z < -4 ? -4 : z; }
      this.w = (this.w + 1) & (LUNGA - 1);
      const rv = riv0 + drv * i, wl = (let8[0] - let8[2] + let8[4] - let8[6]) * 0.6 * rv, wr = (let8[1] - let8[3] + let8[5] - let8[7]) * 0.6 * rv;
      /* pressione: due seni quasi uguali, sporcati perché si sentano anche dove i bassi non arrivano */
      this.f1 += hz; if (this.f1 > 6.28318) this.f1 -= 6.28318; this.f2 += hz * 1.017; if (this.f2 > 6.28318) this.f2 -= 6.28318;
      const s1 = Math.sin(this.f1), s2 = Math.sin(this.f2), sb = Math.tanh((s1 + s2 * 0.8) * 1.5) * (sub0 + dsub * i), sp = spinta0 + ds * i, no = 1 / sp ** 0.62;
      out[0][i] = Math.tanh((L[i] + wl + sb) * sp) * no * pt + VL[i];
      if (out[1]) out[1][i] = Math.tanh((R[i] + wr + sb) * sp) * no * pt + VR[i];
    }
    return true;
  }
}
registerProcessor('nucleo', Nucleo);

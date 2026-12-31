/*
  Le materie: campioni calcolati una volta sola, in un worker, prima di cadere.
  Sono grezzi apposta: il nucleo li sgrana, li stira e li piega.
*/
export const SR = 32000;
const TAU = Math.PI * 2, caso = (a, b) => a + Math.random() * (b - a), lim = (v, a, b) => Math.min(b, Math.max(a, v));
const VOCALI = [[700, 1150, 2600, 3500], [450, 800, 2500, 3400], [330, 700, 2300, 3300], [530, 1750, 2450, 3500], [300, 2100, 2800, 3600]];
const vuoto = (s) => new Float32Array(Math.round(s * SR));

/* filtro passa banda che si può muovere mentre suona */
class Banda {
  constructor(f, q) { this.a = this.b = this.c = this.d = 0; this.a2 = 0; this.metti(f, q); }
  metti(f, q) { const w = TAU * Math.min(f, SR * 0.46) / SR, al = Math.sin(w) / (2 * q), n = 1 / (1 + al); this.g = al * n; this.a1 = -2 * Math.cos(w) * n; this.a2 = (1 - al) * n; }
  passa(x) { const y = this.g * (x - this.b) - this.a1 * this.c - this.a2 * this.d; this.b = this.a; this.a = x; this.d = this.c; this.c = y; return y; }
}
/* cammino a caso, morbido: un valore nuovo ogni `passo` secondi */
function deriva(passo, a, b) { let da = caso(a, b), v = caso(a, b), k = 0, n = 1; return () => { if (k >= n) { da = v; v = caso(a, b); n = passo * caso(0.5, 1.5) * SR; k = 0; } const u = k++ / n; return da + (v - da) * u * u * (3 - 2 * u); }; }
/* volume pieno, senza continua e senza scatto dove il giro si chiude */
function chiudi(x, giunta = 0.4, rms = 0.16) {
  const g = Math.round(giunta * SR), N = x.length - g, y = x.slice(0, N);
  for (let i = 0; i < g; i++) { const u = i / g; y[i] = x[i] * Math.sqrt(u) + x[N + i] * Math.sqrt(1 - u); }
  return livella(y, rms);
}
function livella(y, rms) {
  let m = 0, e = 0; for (const v of y) m += v; m /= y.length; for (const v of y) e += (v - m) ** 2; const k = rms / Math.sqrt(e / y.length || 1);
  for (let i = 0; i < y.length; i++) { const v = (y[i] - m) * k; y[i] = Math.abs(v) < 0.6 ? v : Math.sign(v) * (0.6 + 0.38 * Math.tanh((Math.abs(v) - 0.6) / 0.38)); }
  return y;
}
/* una gola: sorgente a denti di sega e fiato, quattro risonanze mobili */
function gola(x, { hz, g = 1, fiato = 0.08, morbido = 0.9, trilla = 0.012 }) {
  const f = [0, 1, 2, 3].map((k) => new Banda(500, 7 + k * 2)), forza = [1, 0.7, 0.35, 0.2]; let va = VOCALI[(Math.random() * 5) | 0], vb = va, k = 0, n = 1, fase = Math.random(), y = 0;
  const vib = caso(4.4, 6), deve = deriva(0.7, 0.985, 1.015), amp = deriva(1.1, 0.35, 1);
  for (let i = 0; i < x.length; i++) {
    if (k >= n) { va = vb; vb = VOCALI[(Math.random() * 5) | 0]; n = caso(0.6, 2) * SR; k = 0; }
    if ((i & 63) === 0) { const u = k / n; for (let j = 0; j < 4; j++) f[j].metti(va[j] + (vb[j] - va[j]) * u, 7 + j * 2); } k++;
    fase += hz * deve() * (1 + trilla * Math.sin(TAU * vib * i / SR)) / SR; if (fase >= 1) fase -= 1;
    y += (1 - morbido) * 4 * ((fase * 2 - 1) + (Math.random() * 2 - 1) * fiato - y); const a = amp() * g; let s = 0;
    for (let j = 0; j < 4; j++) s += f[j].passa(y) * forza[j]; x[i] += s * a;
  }
}
/* chi parla senza dire niente: sillabe, intonazione, pause */
function parla(x, { hz, g = 1, pausa = 0.3 }) {
  const f = [0, 1, 2].map(() => new Banda(500, 8)), soffio = new Banda(3000, 1.2); let i = Math.round(caso(0, 0.6) * SR), fase = 0; const da = [500, 1200, 2500];
  while (i < x.length) {
    const n = 3 + (Math.random() * 9) | 0, giu = caso(0.72, 0.9), su = caso(1, 1.35);
    for (let s = 0; s < n && i < x.length; s++) {
      const v = VOCALI[(Math.random() * 5) | 0], cons = Math.random() < 0.6 ? caso(0.02, 0.09) : 0, d = caso(0.07, 0.19), N = Math.round((cons + d) * SR), nc = Math.round(cons * SR), p = hz * (su + (giu - su) * s / n) * caso(0.94, 1.08);
      soffio.metti(caso(1800, 6500), 1.5);
      for (let k = 0; k < N && i < x.length; k++, i++) {
        const u = (k - nc) / (N - nc); if ((k & 31) === 0) for (let j = 0; j < 3; j++) { da[j] += (v[j] - da[j]) * 0.12; f[j].metti(da[j], 8 + j * 2); }
        fase += p * (1 - 0.06 * Math.max(0, u)) / SR; if (fase >= 1) fase -= 1;
        const voce = u > 0 ? Math.sin(Math.PI * u) ** 0.6 : 0, r = Math.random() * 2 - 1, sorg = (fase * 2 - 1) * voce + r * 0.05 * voce;
        x[i] += (f[0].passa(sorg) + f[1].passa(sorg) * 0.8 + f[2].passa(sorg) * 0.45 + soffio.passa(k < nc ? r * Math.sin(Math.PI * k / nc) : 0) * 0.35) * g;
      }
    }
    i += Math.round(caso(0.05, pausa * 2) * SR);
  }
}

const MATERIE = {
  /* membrane, bolle, saliva: da stirare finché diventano enormi */
  carne() {
    const x = vuoto(6.4); let t = 0;
    while (t < 6.2) {
      const n = 2 + (Math.random() * 14) | 0; let q = t;
      for (let k = 0; k < n; k++) {
        q += caso(0.004, 0.05); const f0 = 160 * 2 ** caso(0, 3.4), su = caso(0.3, 2.6), dec = caso(0.006, 0.05), g = caso(0.2, 1) * (500 / f0) ** 0.3; let fase = 0; const i0 = Math.round(q * SR), N = Math.round(dec * 6 * SR);
        for (let i = 0; i < N && i0 + i < x.length; i++) { const s = i / SR; fase += f0 * (1 + su * s / dec * 0.25) / SR; x[i0 + i] += Math.sin(TAU * fase) * Math.exp(-s / dec) * Math.min(1, i / 24) * g; }
      }
      const b = new Banda(600, 3), N = Math.round(caso(0.05, 0.22) * SR), i0 = Math.round(t * SR), fa = caso(250, 900), fb = caso(700, 3200);
      for (let i = 0; i < N && i0 + i < x.length; i++) { const u = i / N; if ((i & 31) === 0) b.metti(fa * (fb / fa) ** u, 3.5); x[i0 + i] += b.passa((Math.random() * 2 - 1) * (Math.random() < 0.12 ? 5 : 0.5)) * Math.sin(Math.PI * u) * 1.6; }
      t += caso(0.06, 0.32);
    }
    return chiudi(x, 0.4, 0.13);
  },
  /* un respiro solo, con la gola che raschia: 0-2,3 s dentro, 2,6-6 s fuori */
  fiato() {
    const x = vuoto(6), f = [new Banda(600, 2.5), new Banda(1300, 4), new Banda(2700, 4)], raschia = deriva(0.05, 18, 46); let r = 0;
    for (let i = 0; i < x.length; i++) {
      const t = i / SR, dentro = t < 2.3 ? Math.sin(Math.PI * (t / 2.3) ** 1.5) ** 0.8 : 0, u = lim((t - 2.6) / 3.4, 0, 1), fuori = u > 0 ? Math.min(1, u * 9) * (1 - u) ** 1.7 : 0;
      if ((i & 63) === 0) { const k = dentro ? t / 2.3 : 1 - u; f[0].metti(380 + 520 * k, 2.5); f[1].metti(950 + 1100 * k, 4); f[2].metti(2300 + 900 * k, 4); }
      r += raschia() / SR; const g = 1 - 0.75 * fuori * (r % 1) ** 0.5, w = Math.random() * 2 - 1;
      x[i] = (f[0].passa(w) + f[1].passa(w) * 0.8 + f[2].passa(w) * 0.5 + w * 0.02) * (dentro * 0.8 + fuori) * g;
    }
    return livella(x, 0.12);
  },
  /* massa di gole attorno al re, con qualche quarto di tono che la fa marcire */
  coro() {
    const x = vuoto(8.6), re = 146.83;
    for (const [r, g] of [[1, 1], [1.004, 1], [0.994, 1], [1.011, 0.8], [0.988, 0.8], [0.5, 1.1], [0.503, 1], [2, 0.5], [1.993, 0.5], [1.5, 0.45], [1.029, 0.35], [0.972, 0.35], [3.01, 0.2]]) gola(x, { hz: re * r, g });
    return chiudi(x, 0.6, 0.17);
  },
  /* una gola sola, vicina, su un re tenuto */
  solo() { const x = vuoto(8.6); gola(x, { hz: 146.83, fiato: 0.22, trilla: 0.016 }); return chiudi(x, 0.6, 0.15); },
  /* organo a canne: ogni parziale è una coppia appena scordata, così l'aria si muove */
  organo() {
    const x = vuoto(8.6), forza = { 1: 1, 2: 0.9, 3: 0.5, 4: 0.7, 5: 0.22, 6: 0.42, 7: 0.12, 8: 0.45, 10: 0.2, 12: 0.24, 16: 0.2, 20: 0.09, 24: 0.09, 32: 0.05 };
    for (const [n, g] of Object.entries(forza)) for (const d of [0.9982, 1.0021]) { const w = TAU * 146.83 * n * (d + caso(-0.0006, 0.0006)) / SR, f = caso(0, TAU), onda = deriva(1.2, 0.7, 1); if (w > 2.8) continue; for (let i = 0; i < x.length; i++) x[i] += Math.sin(w * i + f) * g * onda(); }
    const b = new Banda(2400, 1.2); for (let i = 0; i < x.length; i++) x[i] += b.passa(Math.random() - 0.5) * 0.35;
    return chiudi(x, 0.6, 0.16);
  },
  /* gole bassissime che tengono un re sotto il rigo, con la nota doppia che raschia */
  mantra() {
    const x = vuoto(8.6); for (const [r, g] of [[1, 1], [1.006, 1], [0.993, 1], [0.5, 1.3], [0.503, 1.1], [1.5, 0.35]]) gola(x, { hz: 73.42 * r, g, fiato: 0.3, morbido: 0.72, trilla: 0.005 });
    return chiudi(x, 0.6, 0.18);
  },
  /* campana di bronzo, grande come una casa */
  bronzo() {
    const x = vuoto(7), modi = [[0.5, 3.2, 1], [1, 2.4, 0.9], [1.19, 1.9, 0.6], [1.5, 1.4, 0.45], [2, 1.5, 0.7], [2.52, 0.9, 0.35], [3.01, 0.8, 0.35], [4.1, 0.5, 0.3], [5.43, 0.32, 0.25], [6.8, 0.2, 0.2], [8.2, 0.12, 0.2]];
    for (const [r, d, g] of modi) for (const e of [1, 1.0035]) { const w = TAU * 146.83 * r * e / SR, f = caso(0, TAU); for (let i = 0; i < x.length; i++) x[i] += Math.sin(w * i + f) * Math.exp(-i / SR / d) * g; }
    for (let i = 0; i < x.length; i++) x[i] *= Math.min(1, i / 60) * Math.min(1, (x.length - i) / 9000); return livella(x, 0.13);
  },
  /* una ninna nanna da carillon, dieci secondi giusti: il nucleo la rilegge sempre peggio */
  ninna() {
    const T = 0.42, x = vuoto(24 * T + 0.5), giro = [[57, 62, 66, 64, 57], [54, 59, 62, 61, 54], [62, 67, 71, 69, 62], [64, 69, 73, 71, 64]], acc = [[38, 57, 62, 66], [35, 54, 59, 62], [43, 55, 59, 62], [45, 57, 61, 64]], quando = [0, 1.5, 2, 3, 4];
    const lamina = (t, m, g, d) => { const f = 440 * 2 ** ((m - 69) / 12) * caso(0.996, 1.004), i0 = Math.round(t * SR); for (let i = 0; i < d * 6 * SR; i++) { const s = i / SR; x[(i0 + i) % x.length] += (Math.sin(TAU * f * s) * Math.exp(-s / d) + 0.25 * Math.sin(TAU * f * 2.004 * s) * Math.exp(-s / d * 2) + 0.12 * Math.sin(TAU * f * 6.27 * s) * Math.exp(-s / 0.05)) * g * Math.min(1, i / 40); } };
    giro.forEach((frase, k) => { const da = k * 6 * T; frase.forEach((m, i) => lamina(da + quando[i] * T, m + 12, 0.8, 0.7)); [0, 1, 2, 3, 4, 5].forEach((q) => lamina(da + q * T, acc[k][q % 3 === 0 ? 0 : q % 3 + 1] + (q % 3 ? 0 : 12), q % 3 ? 0.28 : 0.5, 0.9)); });
    return chiudi(x, 0.5, 0.13);
  },
  /* lastra enorme sfregata: modi storti che si accendono da soli */
  metallo() {
    const x = vuoto(8.6);
    for (let k = 0; k < 46; k++) { const f = 73.4 * (1 + k * 0.61 + 0.021 * k * k) * caso(0.985, 1.015); if (f > 9000) break; const b = new Banda(f, f / caso(0.5, 2.2)), a = deriva(1.4, 0, 1), g = 1 / (1 + k * 0.07); for (let i = 0; i < x.length; i++) x[i] += b.passa(Math.random() * 2 - 1) * a() ** 2 * g * 6; }
    return chiudi(x, 0.6, 0.15);
  },
  /* attrito che grida */
  ferro() {
    const x = vuoto(6.4), corpo = [410, 733, 1190, 1870, 2610, 3900].map((f) => new Banda(f, 14)), alto = deriva(0.35, 0, 1), sforzo = deriva(0.6, 0.1, 1); let fase = 0, prima = 0;
    for (let i = 0; i < x.length; i++) {
      const u = alto(), s = sforzo(); fase += 190 * 2 ** (u * 2.6) * (1 + 0.05 * prima + 0.03 * (Math.random() - 0.5)) / SR; if (fase >= 1) fase -= 1 + Math.random() * 0.04 * s;
      const e = Math.tanh(((fase * 2 - 1) + (Math.random() - 0.5) * 0.5 * s) * (1 + 3 * s)) * s; let y = e * 0.12; for (const b of corpo) y += b.passa(e); prima = Math.tanh(y * 2); x[i] = prima;
    }
    return chiudi(x, 0.4, 0.14);
  },
  /* sottosuolo: frana lenta */
  terra() {
    const x = vuoto(7), bassi = [38, 55, 71, 96].map((f) => new Banda(f, 5)), sasso = [180, 320, 540].map((f) => new Banda(f, 6)), onda = deriva(0.5, 0.3, 1); let br = 0;
    for (let i = 0; i < x.length; i++) { const w = Math.random() * 2 - 1; br = br * 0.997 + w * 0.06; let y = br * 0.5; for (const b of bassi) y += b.passa(w) * 7; const c = Math.random() < 0.0009 ? caso(-1, 1) * 26 : 0; for (const b of sasso) y += b.passa(c); x[i] = Math.tanh(y * onda() * 1.5); }
    return chiudi(x, 0.5, 0.2);
  },
  /* scariche: come suona un nervo quando gli si attacca un altoparlante */
  nervo() {
    const x = vuoto(6.4);
    for (let c = 0; c < 9; c++) {
      let t = caso(0, 0.5); const largo = caso(0.0003, 0.0011), g = caso(0.3, 1), b = new Banda(caso(900, 5200), 3), y = new Float32Array(x.length);
      while (t < 6.4) { const n = 1 + (Math.random() ** 2 * 60) | 0, passo = caso(0.003, 0.03); for (let k = 0; k < n; k++) { t += passo * caso(0.8, 1.25) * (1 + k / n); const i0 = (t * SR) | 0, N = (largo * 5 * SR) | 0; for (let i = 0; i < N && i0 + i < y.length; i++) { const u = (i / SR - largo) / largo; y[i0 + i] += -u * Math.exp(-u * u) * g * 2; } } t += caso(0.02, 0.5); }
      for (let i = 0; i < x.length; i++) x[i] += y[i] + b.passa(y[i]) * 1.4;
    }
    for (let i = 0; i < x.length; i++) x[i] += (Math.random() - 0.5) * 0.012;
    return chiudi(x, 0.2, 0.09);
  },
  folla() { const x = vuoto(9.5); for (const hz of [92, 104, 118, 131, 149, 171, 188, 206, 224, 247, 262]) parla(x, { hz, pausa: 0.25 }); return chiudi(x, 0.5, 0.16); },
  voce() { const x = vuoto(7); parla(x, { hz: 138, pausa: 0.08 }); return chiudi(x, 0.1, 0.16); },
  /* il richiamo: le cinque note del motivo in un fiato solo, con il ringhio sotto */
  balena() {
    const x = vuoto(9), note = [110, 146.83, 196, 164.81, 110, 82.4], raschia = deriva(0.3, 0, 1), f = [new Banda(260, 2), new Banda(720, 3)]; let hz = 88, fase = 0;
    for (let i = 0; i < x.length; i++) {
      const u = i / x.length, k = Math.min(5, (u * 6) | 0); hz += (note[k] * (1 + 0.012 * Math.sin(TAU * 4.3 * i / SR)) - hz) * 0.00011; fase += hz / SR; const p = TAU * fase, r = raschia();
      const y = Math.sin(p) + 0.6 * Math.sin(2 * p + 0.4) + 0.42 * Math.sin(3 * p) + 0.2 * Math.sin(4 * p) + 0.17 * Math.sin(5 * p) + 0.09 * Math.sin(7 * p), ringhio = 1 - r * 0.5 * (0.5 + 0.5 * Math.sin(p / 2)) - r * 0.25 * (0.5 + 0.5 * Math.sin(p / 3));
      x[i] = (y * 0.45 + f[0].passa(y) + f[1].passa(y) * 1.5 + f[1].passa((Math.random() - 0.5) * r) * 0.4) * ringhio * Math.min(1, u * 7) * Math.min(1, (1 - u) * 5) * (0.75 + 0.25 * Math.sin(u * 19));
    }
    return livella(x, 0.18);
  },
  /* lo schianto: caduta del basso, crepa, lastra che resta */
  urto() {
    const x = vuoto(4), modi = Array.from({ length: 26 }, (_, k) => [61 * (1 + k * 0.83 + 0.05 * k * k) * caso(0.98, 1.02), caso(0.15, 1.3) / (1 + k * 0.06), caso(0.3, 1) / (1 + k * 0.13), Math.random()]); let fase = 0, lp = 0;
    for (let i = 0; i < x.length; i++) {
      const t = i / SR; fase += (31 + 105 * Math.exp(-t / 0.09)) / SR; lp += (0.05 + 0.6 * Math.exp(-t / 0.03)) * (Math.random() * 2 - 1 - lp);
      let y = Math.tanh(Math.sin(TAU * fase) * 2.6) * Math.exp(-t / 0.85) * 1.3 + lp * Math.exp(-t / 0.16) * 1.9;
      for (const [f, d, g, q] of modi) if (t < d * 7) y += Math.sin(TAU * (f * t + q)) * Math.exp(-t / d) * g * 0.2; x[i] = Math.tanh(y * 1.2) * Math.min(1, i / 20) * Math.min(1, (4 - t) * 4);
    }
    return x;
  },
};

export function impasta() { return Object.fromEntries(Object.entries(MATERIE).map(([k, f]) => [k, f()])); }

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) { const m = impasta(); self.postMessage(m, Object.values(m).map((x) => x.buffer)); self.close(); }

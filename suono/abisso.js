/*
  Paesaggi ed effetti scritti per il nucleo. Il motivo (la re sol mi la) c'è sempre, ma è l'altezza a cui la materia
  viene schiacciata: si riconosce solo alla fine del viaggio.
*/
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const dolce = (a, b, x) => { const k = lim((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const fra = (p, a, b, s = 0.02) => dolce(a - s, a + s, p) * (1 - dolce(b - s, b + s, p));
const caso = (a, b) => a + Math.random() * (b - a);
const MOTIVO = [-5, 0, 5, 2, -5].map((s) => 2 ** (s / 12));      // rispetto al re delle materie

/* un gruppo di nubi che nasce e muore con il suo mondo; si mandano solo i valori cambiati */
export class Nubi {
  constructor(su, id) { this.su = su; this.id = id; this.ultimi = {}; this.ultimoTutto = {}; }
  diverso(prima, a) { let n = null; for (const k in a) if (prima[k] === undefined || Math.abs(a[k] - prima[k]) > Math.abs(prima[k]) * 0.004 + 1e-5) { (n ??= {})[k] = a[k]; prima[k] = a[k]; } return n; }
  nube(nome, mat, a, tempo) { const n = this.diverso(this.ultimi[nome] ??= {}, a); if (n) this.su.manda({ nube: this.id + nome, mat, a: n, tempo }); }
  scelte(nome, scelte, t) { if (this.ultimi[nome]) this.su.manda({ t, nube: this.id + nome, scelte }); }
  tutto(a) { const n = this.diverso(this.ultimoTutto, a); if (n) this.su.manda({ tutto: n }); }
  via(tc) { for (const n in this.ultimi) this.su.manda({ nube: this.id + n, via: tc }); }
}

/* quanto si sta premendo, da 0 a 1 */
const corsa = (s) => lim((s.vel - 0.22) / 0.78);

export const ABISSI = {
  /* dentro un corpo: vicino e umido, poi il pavimento sparisce */
  occhio(m, su) {
    const N = m.nubi = new Nubi(su, 'occhio' + su.giro++ + '-');
    m.pista(0.3, (t, n) => {
      if (m.p > 0.5) return 0.5;
      su.colpo(t, { mat: 'fiato', g: 0.62, tono: 0.62, dura: 9, ril: 1.5, att: 0.3, riv: 0.25, taglio: 2600, pan: n % 2 ? 0.25 : -0.25 }); return 8.2;
    });
    m.pista(1, (t, n) => { const r = MOTIVO[n % 5]; N.scelte('coro', [r * 0.5, r * 0.5, r, r * 0.25]); N.scelte('metallo', [r, r * 1.5, r * 2.02]); return [4.5, 1.5, 3, 3, 6][n % 5] * (1 - 0.4 * m.p); });
    return (p, s) => {
      const vola = fra(p, 0.12, 0.5, 0.05), buco = dolce(0.527, 0.54, p), retina = dolce(0.56, 0.68, p), piove = dolce(0.84, 0.99, p), x = s.mouse.x, k = s.mossa;
      N.nube('carne', 'carne', { g: (0.2 + 0.4 * k) * (1 - 0.85 * buco), tono: 0.42 + 0.25 * k, dura: 0.16, fitto: 13 + 20 * k, sparso: 1, trema: 5, pan: x * 0.5, largo: 0.9, riv: 0.18, taglio: 3200 }, 0.12);
      N.nube('coro', 'coro', { g: 0.05 + 0.1 * vola + 0.1 * buco + 0.4 * piove, dura: 0.5, fitto: 15, avanza: 0.03, sparso: 0.3, trema: 0.18, largo: 0.4 + 0.6 * buco, riv: 0.3 + 0.6 * buco, taglio: 380 + 1500 * vola + 900 * buco + 3500 * piove, indietro: 0.5 * buco }, 0.5);
      N.nube('metallo', 'metallo', { g: vola * (0.12 + 0.5 * k) + 0.15 * piove, tono: 1, dura: 0.33, fitto: 16, avanza: 0.05, sparso: 0.7, trema: 0.3, pan: -x * 0.7, largo: 0.6, riv: 0.7, taglio: 6000 }, 0.2);
      N.nube('terra', 'terra', { g: 0.1 * dolce(0.05, 0.4, p) + 0.22 * buco + 0.3 * piove, tono: 0.8, dura: 0.45, fitto: 10, sparso: 1, largo: 0.9, riv: 0.2, taglio: 900 + 1800 * piove }, 0.3);
      N.nube('nervo', 'nervo', { g: retina * (0.3 + 0.5 * piove), tono: 0.7 + 0.6 * piove, dura: 0.07, fitto: 9 + 34 * dolce(0.64, 0.95, p), sparso: 1, trema: 9, largo: 1, riv: 0.5, taglio: 9000 }, 0.3);
      N.nube('cade', 'coro', { g: 0.16 * buco + 0.4 * piove, tono: 1, dura: 0.42, fitto: 18, avanza: 0.02, sparso: 0.8, cade: 0.045 + 0.16 * piove, largo: 1, riv: 0.8, taglio: 4200 }, 0.6);
      const orlo = p > 0.512 && p < 0.53 ? 0 : 1;                                    // mezzo secondo di niente sull'orlo della pupilla
      N.tutto({ porta: orlo, spazio: 0.3 + 0.25 * vola + 2.6 * buco, coda: 0.7 + 1.5 * vola + 7 * buco, scuro: 0.55 - 0.2 * vola, riv: 0.8, spinta: 1.1 + 0.5 * piove + 1.1 * corsa(s), sub: 0.02 + 0.07 * buco + 0.1 * piove + 0.14 * corsa(s), subHz: 36.7 });
      m.vento = 0.15 + 0.25 * buco;
    };
  },

  /* tutto insieme, sempre più addosso. Poi qualcuno chiude la porta. Chi conta i lampi non deve sospettare della balena: fino alla domanda non canta */
  rumore(m, su) {
    const N = m.nubi = new Nubi(su, 'rumore' + su.giro++ + '-');
    const folle = () => dolce(0, 0.66, m.p) * (m.p < 0.69 ? 1 : 0);
    /* pistone: il cuore di una macchina in ansia, che ogni tanto inciampa */
    m.pista(0.4, (t, n) => {
      if ((m.p > 0.685 && m.p < 0.9) || m.p > 0.95) return 0.2;
      const u = m.p < 0.7 ? folle() : 1, b = 60 / (92 + 88 * u) / 2, k = n % 16;
      if (k % 4 === 0 || (u > 0.45 && [3, 6, 11, 14].includes(k))) su.colpo(t, { mat: 'urto', g: 0.2 + 0.45 * u, tono: k % 8 ? 1.5 : 1.12, dura: 0.2, ril: 0.15, riv: 0.1, taglio: 1200 + 3800 * u });
      if (u > 0.2 && Math.random() < 0.3 + 0.5 * u) su.colpo(t, { mat: 'ferro', g: 0.2 + 0.3 * u, tono: caso(1.4, 3), pos: Math.random(), dura: caso(0.02, 0.07), att: 0.002, ril: 0.02, pan: caso(-1, 1), riv: 0.2 });
      return Math.random() < 0.05 ? b * 1.5 : b;
    });
    /* buchi: per un attimo sparisce tutto, e il ritorno fa più male */
    m.pista(9, (t) => {
      const u = folle(); if (u < 0.2 || m.p > 0.66) return 0.5;
      const n = u > 0.6 && Math.random() < 0.4 ? 3 : 1, d = n > 1 ? 0.07 : caso(0.14, 0.34);
      for (let i = 0; i < n; i++) { su.manda({ t: t + i * d * 2, tutto: { porta: 0 } }); su.manda({ t: t + i * d * 2 + d, tutto: { porta: 1 } }); }
      return caso(4, 9) * (1.2 - 0.6 * u);
    });
    /* una sillaba che s'incanta, sempre da un'altra parte */
    m.pista(1.4, (t) => {
      const u = folle(); if (!u) return 0.3;
      const pos = Math.random(), n = 3 + (Math.random() * 11) | 0, passo = caso(0.045, 0.13), pan = caso(-1, 1), tono = 2 ** (caso(-9, 7) / 12), giu = caso(0.93, 1.05);
      for (let i = 0; i < n; i++) su.colpo(t + i * passo, { mat: 'voce', g: 0.5 + 0.35 * u, tono: tono * giu ** i, pos, dura: passo * 0.95, att: 0.004, ril: 0.012, pan: pan * (i % 2 ? 1 : 0.6), riv: 0.12, taglio: 7000 });
      return n * passo + caso(0.2, 2.4) * (1 - 0.85 * u);
    });
    /* il canto */
    m.pista(0.1, (t) => {
      if (m.p < 0.703 || m.p > 0.93) { m.canti = 0; return 0.15; }
      const n = m.canti++, tono = [0.5, 0.75, 0.375, 1][n % 4];
      su.colpo(t, { mat: 'balena', g: 0.95, tono, dura: Math.min(12, 8.5 / tono), att: 0.5, ril: 2, riv: 0.8, pan: n % 2 ? 0.4 : -0.3, taglio: 2600 });
      su.colpo(t + 1.7, { mat: 'balena', g: 0.3, tono: tono * 2.01, dura: 4, att: 0.8, ril: 1.5, riv: 1.4, pan: n % 2 ? -0.8 : 0.8, taglio: 5000 }); return 5.4;
    });
    return (p, s) => {
      const u = dolce(0, 0.66, p), giu = dolce(0.685, 0.697, p), sfonda = dolce(0.895, 0.95, p), su1 = 1 - giu, tardi = Math.max(su1, sfonda), k = s.mossa, x = s.mouse.x;
      N.nube('folla', 'folla', { g: (0.16 + 0.45 * u) * su1 + 0.06 * giu + 0.8 * sfonda, tono: 1 - 0.55 * giu * (1 - sfonda), dura: 0.3 - 0.21 * u * su1 + 0.3 * giu, fitto: 14 + 24 * u, avanza: 0.1, sparso: 0.25 + 0.7 * u, trema: 0.4 + 5 * u * su1, pan: x * 0.4, largo: 1, riv: 0.12 + 0.8 * giu, taglio: 260 + 8500 * tardi, indietro: 0.45 * u + 0.5 * sfonda }, 0.06);
      N.nube('ferro', 'ferro', { g: (0.55 * dolce(0.1, 0.66, p) ** 1.5 + 0.25 * k * u) * su1 + 0.65 * sfonda, tono: 0.5 + 0.35 * u + 0.8 * sfonda, dura: 0.13, fitto: 7 + 14 * u, sparso: 1, trema: 4, pan: -x * 0.6, largo: 0.9, riv: 0.2, taglio: 12000 }, 0.06);
      N.nube('nervo', 'nervo', { g: (0.25 + 0.95 * u) * su1 + 0.9 * sfonda, tono: 1.5, dura: 0.05, fitto: 10 + 26 * u, sparso: 1, trema: 12, largo: 1, riv: 0.1, taglio: 14000 }, 0.06);
      N.nube('cade', 'coro', { g: 0.4 * u * su1 + 0.05 * giu + 0.8 * sfonda, tono: 1.05, dura: 0.3, fitto: 18, avanza: 0.04, sparso: 1, trema: 0.8, cade: 0.05 + 0.1 * u * su1 + 0.5 * sfonda, largo: 1, riv: 0.4 + 0.5 * giu, taglio: 500 + 5500 * tardi }, 0.1);
      N.nube('terra', 'terra', { g: (0.1 + 0.25 * u) * su1 + 0.12 * giu + 0.3 * sfonda, tono: 0.9 - 0.35 * giu, dura: 0.5, fitto: 9, sparso: 1, largo: 0.8, riv: 0.2, taglio: 1500 - 1200 * giu }, 0.1);
      const spento = p >= 0.956 && p < 0.985;                                       // la luce si spegne: non resta niente, neanche l'eco
      N.tutto({ porta: spento ? 0 : 1, nubi: p >= 0.956 ? 0.12 : 1, spazio: 0.22 + 3.4 * giu * (1 - 0.6 * sfonda), coda: 0.35 + 10 * giu * (1 - 0.7 * sfonda), scuro: 0.25 + 0.3 * giu, riv: 0.7 + 0.3 * giu, spinta: 1.15 + 1.3 * u * su1 + 1.6 * sfonda + 0.9 * corsa(s) * tardi, sub: 0.03 + 0.1 * u * su1 + 0.035 * giu + 0.15 * sfonda + 0.14 * corsa(s), subHz: 36.7 + 4 * u * su1 });
      m.vento = p >= 0.956 ? 0 : 0.2 * tardi;
    };
  },

  /* un carillon registrato male, riascoltato finché resta solo la ruggine */
  memoria(m, su) {
    const N = m.nubi = new Nubi(su, 'memoria' + su.giro++ + '-');
    /* una parola che affiora: fiato di voce al contrario e una lamina */
    m.effetti.apparizione = (su, t, k) => {
      if (k > 0.5) return IMPATTI.apparizione(su, t, k);
      const pan = caso(-0.8, 0.8), pos = Math.random();
      su.colpo(t, { mat: 'voce', g: 0.55, tono: 0.7, indietro: true, pos, dura: 0.75, att: 0.5, ril: 0.08, pan, riv: 1.1, taglio: 2400 });
      su.colpo(t + 0.1, { mat: 'solo', g: 0.2, tono: MOTIVO[(Math.random() * 5) | 0] * 2, pos, dura: 2.4, att: 0.3, ril: 1.8, pan: -pan, riv: 1.2, taglio: 1800 });
    };
    /* il nastro che scivola e riprende */
    m.pista(6, (t) => { const d = caso(0.25, 0.7), giu = 1 - (0.12 + 0.3 * m.p); if (m.p < 0.86) { N.scelte('ninna', [giu], t); N.scelte('ninna', [1], t + d); } return caso(3, 8) * (1.2 - 0.7 * m.p); });
    /* passi al piano di sopra */
    m.pista(4, (t, n) => { if (m.p > 0.84) return 1; const pan = -0.6 + 0.15 * (n % 8); su.colpo(t, { mat: 'urto', g: 0.1 + 0.12 * m.p, tono: caso(1.7, 2), dura: 0.16, ril: 0.12, pan, riv: 1, taglio: 420 }); return n % 8 === 7 ? caso(5, 9) : 0.72; });
    return (p, s) => {
      const usura = dolce(0.15, 0.85, p), mare = fra(p, 0.62, 0.86, 0.04), gorgo = dolce(0.855, 0.9, p), k = s.mossa, x = s.mouse.x;
      N.nube('ninna', 'ninna', { g: (0.62 - 0.2 * usura) * (1 - 0.6 * gorgo), tono: 1 - 0.16 * usura - 0.45 * gorgo, dura: 0.17 + 0.3 * usura, fitto: 26 - 10 * usura, avanza: 0.0992 * (1 - 0.55 * usura), sparso: 0.004 + 0.22 * usura ** 2, trema: 0.12 + 0.55 * usura, pan: x * 0.4, largo: 0.12 + 0.6 * usura, riv: 0.35 + 0.6 * usura, taglio: 4200 - 2300 * usura, indietro: 0.6 * usura ** 2 }, 0.3);
      N.nube('fruscio', 'nervo', { g: 0.13 + 0.12 * usura + 0.3 * k, tono: 0.55, dura: 0.05, fitto: 9 + 10 * usura, sparso: 1, trema: 12, largo: 0.8, riv: 0.1, taglio: 5000 }, 0.2);
      N.nube('stanza', 'coro', { g: 0.05 + 0.16 * usura + 0.25 * gorgo, tono: 0.5, dura: 0.6, fitto: 11, avanza: 0.02, sparso: 0.5, trema: 0.15, largo: 0.9, riv: 1, taglio: 420 + 900 * usura, indietro: 0.5 }, 0.6);
      N.nube('mare', 'fiato', { g: 0.45 * mare * (0.6 + 0.4 * Math.sin(s.t * 0.8)), tono: 0.35, dura: 0.6, fitto: 9, sparso: 0.5, pos: 0.65, largo: 1, riv: 0.6, taglio: 3000 }, 0.5);
      N.nube('gorgo', 'ninna', { g: 0.7 * gorgo, tono: 0.7, dura: 0.3, fitto: 20, sparso: 1, trema: 0.3, cade: 0.1 + 0.5 * dolce(0.88, 1, p), largo: 1, riv: 0.7, taglio: 5000 }, 0.3);
      N.nube('terra', 'terra', { g: 0.05 * usura + 0.4 * gorgo, tono: 0.7, dura: 0.5, fitto: 9, sparso: 1, largo: 0.8, riv: 0.2, taglio: 700 + 1500 * gorgo }, 0.3);
      N.tutto({ porta: p > 0.85 && p < 0.86 ? 0 : 1, nubi: 1, spazio: 0.7 + 0.8 * usura + 1.4 * gorgo, coda: 1.6 + 3.5 * usura, scuro: 0.55, riv: 0.9, spinta: 1.2 + 0.5 * usura + 0.8 * gorgo + 0.9 * corsa(s), sub: 0.015 + 0.1 * gorgo + 0.12 * corsa(s), subHz: 36.7 });
      m.vento = 0.15 + 0.4 * gorgo;
    };
  },

  /* quattro corpi. Il battito lo dà il mondo: qui stringe e lascia tutto il resto */
  emozioni(m, su) {
    const N = m.nubi = new Nubi(su, 'emozioni' + su.giro++ + '-'), dove = () => (m.p < 0.25 ? 0 : m.p < 0.497 ? 1 : m.p < 0.72 ? 2 : 3);
    m.effetti.battito = (su, t, k) => {
      const q = dove(); IMPATTI.battito(su, t, k * [0.6, 0.34, 1.25, 0.6][q]);
      /* la rabbia si contrae a ogni colpo: uno strappo, poi il vuoto, poi di nuovo addosso */
      if (q === 2) { su.manda({ t, tutto: { nubi: 1.25 } }); su.manda({ t: t + 0.26, tutto: { nubi: 0.12 } }); su.manda({ t: t + 0.44, tutto: { nubi: 1 } }); su.colpo(t, { mat: 'ferro', g: 0.75, tono: caso(0.35, 0.6), pos: Math.random(), dura: 0.3, att: 0.003, ril: 0.12, pan: caso(-0.8, 0.8), riv: 0.15 }); }
    };
    /* gioia: spruzzi che salgono e scoppiano */
    m.pista(0.5, (t) => {
      if (dove() !== 0) return 0.3;
      const pan = caso(-1, 1), r = [1, 1.26, 1.5, 2][(Math.random() * 4) | 0];
      for (let i = 0; i < 6; i++) su.colpo(t + i * 0.06, { mat: 'solo', g: 0.16, tono: r * 2 ** (i * 7 / 12 / 2), pos: Math.random(), dura: 0.16, att: 0.01, ril: 0.12, pan: pan * (1 - i / 4), riv: 0.9 });
      return caso(0.25, 1.1);
    });
    /* paura: qualcosa di vicino che si sposta, e ogni tanto niente */
    m.pista(0.8, (t) => {
      if (dove() !== 1) return 0.3;
      const lato = Math.random() < 0.5 ? -1 : 1, u = dolce(0.25, 0.47, m.p), n = 4 + (Math.random() * 9) | 0;
      if (Math.random() < 0.55) for (let i = 0; i < n; i++) su.colpo(t + i * caso(0.03, 0.06), { mat: 'carne', g: 0.55, tono: caso(1.5, 2.4), pos: Math.random(), dura: 0.045, att: 0.002, ril: 0.03, pan: lato * (1 - i / n * 1.4), riv: 0.12 });
      else su.colpo(t, { mat: 'fiato', g: 0.5 + 0.4 * u, tono: 1.5, pos: 0.43, dura: 1.1, att: 0.25, ril: 0.6, pan: lato, riv: 0.05 });
      if (Math.random() < 0.3 * u + 0.1) { su.manda({ t: t + 1.2, tutto: { porta: 0 } }); su.manda({ t: t + 1.75, tutto: { porta: 1 } }); su.colpo(t + 1.75, { mat: 'ferro', g: 0.5 + 0.4 * u, tono: 2.6, verso: 1.1, in: 0.7, pos: Math.random(), dura: 0.8, att: 0.004, ril: 0.6, pan: -lato, riv: 1 }); }
      return caso(1.9, 3.6) * (1.2 - 0.4 * u);
    });
    return (p, s) => {
      const gioia = 1 - dolce(0.215, 0.285, p), paura = fra(p, 0.25, 0.497, 0.03), rabbia = fra(p, 0.497, 0.72, 0.025), amore = dolce(0.69, 0.755, p), u = dolce(0.25, 0.48, p), ira = dolce(0.5, 0.69, p), unite = dolce(0.79, 0.895, p), apre = dolce(0.885, 0.975, p), k = s.mossa, x = s.mouse.x, l = 1 - unite;
      N.nube('sale', 'metallo', { g: 0.3 * gioia, tono: 2, dura: 0.16, fitto: 34, avanza: 0.1, sparso: 1, trema: 0.1, cade: -0.16, pan: x * 0.4, largo: 1, riv: 0.8, taglio: 12000 }, 0.3);
      N.nube('riso', 'coro', { g: 0.22 * gioia + 0.4 * apre, tono: 1, dura: 0.24, fitto: 24, avanza: 0.1, sparso: 0.8, trema: 0.1, cade: -0.11, largo: 1, riv: 0.6, taglio: 7000 }, 0.3);
      N.nube('filo', 'ferro', { g: paura * (0.02 + 0.09 * u ** 2), tono: 2.4 + 0.5 * u, dura: 0.4, fitto: 9, sparso: 0.06, pos: 0.3 + 0.1 * x, trema: 0.5, largo: 0.25, riv: 0.9, taglio: 9000 }, 0.2);
      N.nube('buio', 'terra', { g: 0.05 * paura + 1.1 * rabbia, tono: 0.6 + 0.6 * rabbia, dura: 0.3, fitto: 12, sparso: 1, trema: 2 * rabbia, largo: 0.8, riv: 0.15, taglio: 500 + 4500 * rabbia }, 0.12);
      N.nube('denti', 'ferro', { g: rabbia * (0.7 + 0.6 * ira + 0.5 * k), tono: 0.3 + 0.2 * ira, dura: 0.12, fitto: 22, sparso: 1, trema: 3, pan: x * 0.6, largo: 1, riv: 0.12, taglio: 9000 }, 0.08);
      N.nube('urlo', 'coro', { g: 0.8 * rabbia * (0.4 + 0.6 * ira), tono: 0.75, dura: 0.09, fitto: 34, sparso: 1, trema: 3, largo: 0.8, riv: 0.15, taglio: 5000 }, 0.1);
      /* due voci scordate, una per orecchio, che si cercano fino a coincidere */
      N.nube('lei', 'solo', { g: (0.24 + 0.3 * unite) * amore, tono: 1.5 * (1 + 0.045 * l), dura: 0.55, fitto: 13, avanza: 0.04, sparso: 0.2, trema: 0.06, pan: -0.95 * l, largo: 0.05 + 0.9 * apre, riv: 0.6, taglio: 1600 + 5000 * apre }, 0.4);
      N.nube('altra', 'solo', { g: (0.24 + 0.3 * unite) * amore, tono: 1 + 0.5 * unite - 0.035 * l, dura: 0.55, fitto: 13, avanza: 0.035, sparso: 0.2, trema: 0.06, pan: 0.95 * l, largo: 0.05 + 0.9 * apre, riv: 0.6, taglio: 1600 + 5000 * apre }, 0.4);
      N.nube('letto', 'coro', { g: 0.05 * amore + 0.42 * unite, tono: 0.5, dura: 0.6, fitto: 13, avanza: 0.02, sparso: 0.5, trema: 0.06, largo: 0.9, riv: 0.8, taglio: 500 + 4000 * apre }, 0.5);
      const stretto = Math.max(paura, rabbia);
      N.tutto({ spazio: 1.4 * gioia + 0.35 * paura + 0.3 * rabbia + 2.4 * amore, coda: 3 * gioia + 0.9 * paura + 0.5 * rabbia + 6 * amore, scuro: 0.15 + 0.25 * amore, riv: 0.8, spinta: 1.2 + 0.4 * gioia + 2.2 * rabbia + 0.7 * apre + 0.9 * corsa(s), sub: 0.02 + 0.02 * paura + 0.14 * rabbia + 0.05 * unite + 0.12 * corsa(s), subHz: 36.7 + 2.2 * paura });
      if (dove() !== 2 && m.era === 2) su.manda({ tutto: { nubi: 1 } }); m.era = dove();
      m.vento = 0.35 * (1 - stretto) + 0.05;
    };
  },

  /* si scende per sempre. Nella città di notte (p 0.70) resta quasi solo il silenzio, e il battito che dà il mondo */
  sogno(m, su) {
    const N = m.nubi = new Nubi(su, 'sogno' + su.giro++ + '-'), zitto = () => m.p > 0.66 && m.p < 0.881;
    /* a respirare è la luna */
    m.effetti.respiro = (su, t, k) => su.colpo(t, { mat: 'fiato', g: 0.9 * k, tono: 0.95, verso: 0.75, in: 5, dura: 6.4, att: 0.3, ril: 1, riv: 1.1, taglio: 3500 });
    /* la figura: un tonfo quando ha cambiato posto, il fiato di qualcuno accanto a un orecchio, e poi addosso */
    m.effetti.passo = (su, t, k) => su.colpo(t, { mat: 'urto', g: 0.7 * k, tono: 0.55, dura: 1.6, att: 0.004, ril: 1.3, riv: 0.9, taglio: 320 });
    m.effetti.alito = (su, t, k) => { const q = Math.random() < 0.5 ? -1 : 1; su.colpo(t, { mat: 'fiato', g: 0.75 * k, tono: 0.72, dura: 3.6, att: 0.25, ril: 0.5, pan: q * 0.95, riv: 0, vicino: true }); };
    m.effetti.urlo = (su, t, k) => {
      su.colpo(t, { mat: 'urto', g: 1.2 * k, tono: 0.8, dura: 3, att: 0.001, ril: 2, riv: 0.4 });
      for (const q of [-1, 1]) {
        su.colpo(t, { mat: 'ferro', g: 0.75 * k, tono: 2.3 + 0.17 * q, verso: 1.5, in: 1.1, pos: q > 0 ? 0.1 : 0.55, dura: 1.24, att: 0.003, ril: 0.05, pan: q * 0.8, riv: 0.35 });
        su.colpo(t, { mat: 'solo', g: 0.95 * k, tono: 4.6 + 0.25 * q, verso: 3.1, in: 1.1, pos: q > 0 ? 0.2 : 0.6, dura: 1.24, att: 0.004, ril: 0.05, pan: q * 0.5, riv: 0.35 });
        su.colpo(t, { mat: 'coro', g: 0.8 * k, tono: 3.1 + 0.2 * q, verso: 2.2, in: 1.1, pos: q > 0 ? 0.3 : 0.7, dura: 1.24, att: 0.004, ril: 0.05, pan: q, riv: 0.35 });
      }
    };
    /* accordi che nascono dalla propria eco */
    m.pista(0.6, (t, n) => {
      if (zitto()) return 0.4;
      const A = [[0.5, 0.75, 1, 1.26, 1.68], [0.561, 0.841, 1.122, 1.414, 1.682], [0.42, 0.63, 0.944, 1.26, 1.498], [0.667, 1, 1.26, 1.682, 1.888]][n % 4], f = dolce(0.5, 0.65, m.p);
      A.forEach((r, i) => su.colpo(t + i * 0.22, { mat: 'coro', g: 0.21, tono: r * (1 + 0.02 * f * (Math.random() - 0.5)), verso: r * (1 - 0.06 * f), in: 6, indietro: n % 2 === 1, pos: caso(0.1, 0.9), dura: 7, att: 2.6, ril: 3, pan: (i - 2) * 0.45, riv: 1, taglio: 2600 + 3000 * f })); return 5.6;
    });
    /* la città: ogni suono e il suo riflesso */
    m.pista(0.4, (t, n) => {
      if (m.p < 0.25 || m.p > 0.462) return 0.3;
      const u = dolce(0.25, 0.45, m.p), pos = Math.random(), pan = caso(0.3, 1), r = MOTIVO[n % 5] * [0.5, 1, 2][n % 3], b = 0.62 - 0.36 * u;
      su.colpo(t, { mat: 'metallo', g: 0.6, tono: r, pos, dura: 0.5, att: 0.003, ril: 0.45, pan, riv: 0.6 }); su.colpo(t + b * 0.5, { mat: 'metallo', g: 0.6, tono: r, indietro: true, pos, dura: 0.5, att: 0.45, ril: 0.01, pan: -pan, riv: 0.6 });
      if (n % 4 === 0) su.colpo(t, { mat: 'urto', g: 0.4 + 0.2 * u, tono: 0.95, dura: 0.7, ril: 0.5, riv: 0.6, taglio: 900 }); return b;
    });
    return (p, s) => {
      const luna = 1 - dolce(0.2, 0.26, p), bocca = dolce(0.158, 0.215, p) * luna, citta = fra(p, 0.25, 0.465, 0.015), fiore = fra(p, 0.475, 0.665, 0.015), febbre = dolce(0.5, 0.65, p) * fiore, fermo = fra(p, 0.67, 0.882, 0.008), desta = dolce(0.883, 0.91, p), tuffo = dolce(0.92, 1, p), vivo = 1 - fermo, x = s.mouse.x, k = s.mossa, giro = Math.sin(s.t * (0.5 + 2.2 * febbre));
      N.nube('cade', 'coro', { g: vivo * (0.2 + 0.12 * fiore + 0.4 * tuffo), tono: 1, dura: 0.4, fitto: 20, avanza: 0.03, sparso: 0.8, trema: 0.1, cade: 0.05 + 0.03 * citta + 0.09 * febbre + 0.3 * tuffo, largo: 1, riv: 0.9, taglio: 3000 + 3000 * tuffo }, 0.35);
      N.nube('vapore', 'fiato', { g: 0.1 * luna + 0.5 * bocca, tono: 0.4, dura: 0.5, fitto: 10, sparso: 0.4, pos: 0.2, largo: 1, riv: 0.8, taglio: 2400 }, 0.4);
      N.nube('pesci', 'nervo', { g: 0.25 * luna * (1 - bocca) + 0.3 * k * luna, tono: 0.4, dura: 0.09, fitto: 8, sparso: 1, trema: 7, pan: x * 0.7, largo: 0.6, riv: 1.3, taglio: 6000 }, 0.3);
      N.nube('petali', 'solo', { g: 0.42 * fiore, tono: 1, dura: 0.2 - 0.09 * febbre, fitto: 26 + 18 * febbre, avanza: 0.1, sparso: 0.5, trema: 0.05 + 1.2 * febbre, pan: giro * 0.9, largo: 0.35, riv: 0.9, taglio: 9000, indietro: 0.5 }, 0.08);
      N.nube('specchi', 'metallo', { g: 0.45 * fiore * (0.4 + 0.6 * febbre), tono: 2, dura: 0.13, fitto: 24, avanza: 0.08, sparso: 0.3, trema: 0.1, pan: -giro * 0.9, largo: 0.35, cade: 0.12 + 0.3 * febbre, riv: 0.8, taglio: 13000 }, 0.08);
      N.nube('abisso', 'terra', { g: 0.08 + 0.3 * tuffo * vivo, tono: 0.6, dura: 0.6, fitto: 8, sparso: 1, largo: 0.9, riv: 0.4, taglio: 400 + 1500 * tuffo }, 0.4);
      N.nube('fermo', 'coro', { g: 0.09 * fermo, tono: 0.5, dura: 0.8, fitto: 14, avanza: 0.01, sparso: 0.6, trema: 0.03, largo: 0.8, riv: 0.8, taglio: 420 }, 0.6);
      N.nube('desta', 'balena', { g: 0.4 * desta, tono: 0.5, dura: 0.7, fitto: 10, avanza: 0.03, sparso: 0.4, trema: 0.2, largo: 0.8, riv: 1, taglio: 1800 + 2500 * tuffo }, 0.5);
      if (fermo > 0.5 !== !!m.muto) { m.muto = fermo > 0.5; if (m.muto) su.manda({ zitti: 0.8 }); }
      N.tutto({ porta: 1, nubi: 1, spazio: 3.2 - 1.4 * citta - 0.8 * febbre, coda: 8 - 4.5 * citta - 3 * febbre, scuro: 0.3 + 0.3 * fermo, riv: 1, spinta: 1.1 + 1.1 * febbre + 1.1 * tuffo + 0.9 * corsa(s), sub: 0.03 * vivo + 0.06 * bocca + 0.12 * tuffo + 0.12 * corsa(s), subHz: 36.7 });
      m.vento = vivo * (0.15 + 0.3 * bocca);
    };
  },

  /* un volto grande come una montagna esce dall'acqua, si gira, apre gli occhi. Poi una voce, e qualcuno che la ripete in ritardo, come fa il volto con lo sguardo. Mentre il volto perde i pezzi (p 0.56) resta un filo fermo */
  io(m, su) {
    const N = m.nubi = new Nubi(su, 'io' + su.giro++ + '-'), RIT = [0, 0.55, 0.98, 1.31, 1.72, 2.2], PAN = [0, -0.75, 0.75, -0.35, 1, -1], TONO = [1, 1, 1, 0.5, 1, 0.5];
    const quante = (p) => (p < 0.215 ? 0 : p < 0.285 ? 2 : p < 0.545 ? 3 + Math.floor(dolce(0.29, 0.43, p) * 3.01) : p < 0.79 ? 0 : p < 0.9 ? 6 : 1);
    /* prima degli occhi: re minore, si bemolle, sol minore, la sospeso. Dopo: re maggiore, si bemolle, do, re, e lì resta */
    const nota = (n) => 2 ** ((n - 50) / 12), SCURI = [[26, 38, 45, 50, 53], [22, 34, 41, 50, 53], [19, 31, 43, 50, 58], [21, 33, 45, 50, 57]], CHIARI = [[22, 34, 50, 58, 62, 65], [24, 36, 48, 55, 64, 67], [26, 38, 50, 57, 62, 66, 74]];
    const accordo = (t, A, d, f, colpo) => {
      const att = colpo ? 0.03 : 1.2, lato = (i) => (i % 2 ? 1 : -1) * i * 0.16;
      A.forEach((a, i) => {
        su.colpo(t, { mat: 'organo', g: (i < 2 ? 0.5 : 0.2) * f, tono: nota(a), pos: caso(0, 0.9), dura: d + 1.2, att: att * 0.8, ril: 1.6, pan: lato(i) * 0.7, riv: 0.5, taglio: i < 2 ? 900 + 1500 * f : 1500 + 8000 * f * f });
        if (i) su.colpo(t + (colpo ? 0 : i * 0.08), { mat: 'coro', g: 0.3 * f, tono: nota(a) * (colpo ? 1 : 0.94), verso: nota(a), in: 1, pos: caso(0, 0.9), dura: d + 1.6, att, ril: 2, pan: -lato(i), riv: 1, taglio: 1200 + 9000 * f * f });
      });
      /* la voce che sta sotto a tutte */
      for (const q of [-1, 1]) su.colpo(t, { mat: 'mantra', g: 0.5 * f, tono: nota(A[1]) * 2 * (1 + q * 0.004), pos: caso(0, 0.9), dura: d + 1, att: att + 0.2, ril: 1.6, pan: q * 0.7, riv: 0.5, taglio: 1200 + 3500 * f });
    };
    const rintocco = (t, g, r) => { su.colpo(t, { mat: 'bronzo', g, tono: r, dura: 6.5, att: 0.002, ril: 3, riv: 0.9 }); su.colpo(t, { mat: 'urto', g: g * 0.6, tono: 0.8, dura: 1.6, ril: 1.2, riv: 0.5, taglio: 2500 }); };
    m.pista(2.6, (t, n) => {
      if (m.p > 0.145) return 0.4;
      const u = dolce(0, 0.13, m.p); accordo(t, SCURI[n % 4], 3.9, 0.3 + 0.55 * u); rintocco(t, 0.25 + 0.4 * u, 0.25); if (u > 0.5) rintocco(t + 1.95, 0.4 * u, 0.375); return 3.9;
    });
    /* il corale: comincia dagli occhi e finisce su un re maggiore che non se ne va */
    m.pista(0.2, (t) => {
      if (m.p < 0.17 || m.p > 0.29 || m.corale === undefined) return 0.1;
      if (t < m.corale) return m.corale - t;
      const n = m.passo++; if (n > 2) return 0.5; accordo(t, CHIARI[n], n === 2 ? 5.5 : 2.5, 1, true); rintocco(t, 0.75, [0.397, 0.445, 0.5][n]); return 2.5;
    });
    /* gli occhi si aprono */
    m.effetti.apparizione = (su, t, k) => {
      if (m.p > 0.3) return IMPATTI.apparizione(su, t, k);
      m.corale = t + 3.2; m.passo = 0;
      su.colpo(t, { mat: 'urto', g: 1.1, tono: 0.6, dura: 4, ril: 3, riv: 0.7 }); rintocco(t, 1, 0.25); rintocco(t + 0.02, 0.6, 1);
      accordo(t, [26, 38, 50, 57, 62, 66, 69, 74], 3.1, 1.15, true);
      for (const q of [-1, 1]) su.colpo(t, { mat: 'metallo', g: 0.6, tono: q > 0 ? 2 : 1, pos: Math.random(), dura: 5, att: 0.004, ril: 4.6, pan: q * 0.9, riv: 1.2 });
    };
    m.effetti.sub = (su, t, k) => IMPATTI.sub(su, t, k * (m.p < 0.1 ? 0.3 : 1));
    m.pista(1.4, (t, n) => {
      const q = quante(m.p); if (!q) return 0.3;
      const i = n % 5, insieme = m.p > 0.79, dura = [2.1, 0.8, 1.4, 1.4, 2.9][i], r = MOTIVO[i], pos = Math.random(), falso = dolce(0.3, 0.54, m.p) * (insieme ? 0 : 1);
      for (let k = 0; k < q; k++) {
        const storto = k ? 2 ** (falso * caso(-0.9, 0.9) / 12) : 1;
        su.colpo(t + (insieme ? caso(0, 0.03) : RIT[k]), { mat: 'solo', g: (k ? 0.4 : 0.55) * (q > 3 ? 0.75 : 1), tono: r * TONO[k] * storto, verso: r * TONO[k] * storto * (i === 4 ? 0.94 : 1.004), in: dura, pos: (pos + k * 0.03) % 1, dura: dura + 0.5, att: 0.12, ril: 0.5, pan: PAN[k], riv: k ? 0.35 + 0.5 * falso : 0.08, taglio: k ? 5000 : 8000 });
      }
      return dura * (1 - 0.35 * falso);
    });
    return (p, s) => {
      const acqua = 1 - dolce(0.28, 0.32, p), corr = fra(p, 0.3, 0.45, 0.03), maschere = fra(p, 0.46, 0.553, 0.006), vuoto = fra(p, 0.555, 0.568, 0.002), fili = fra(p, 0.575, 0.8, 0.02), figura = dolce(0.79, 0.83, p), tuffo = dolce(0.925, 1, p), k = s.mossa, x = s.mouse.x;
      const emerge = dolce(0, 0.13, p) * (1 - dolce(0.27, 0.31, p)), gira = fra(p, 0.085, 0.175, 0.02), volto = 1 - dolce(0.27, 0.32, p);
      N.nube('scroscio', 'fiato', { g: 0.6 * emerge * (1 - dolce(0.12, 0.25, p)) + 0.12 * volto, tono: 0.45, dura: 0.3, fitto: 20, sparso: 0.4, pos: 0.7, trema: 5, largo: 1, riv: 0.6, taglio: 9000 }, 0.3);
      /* luce che sale sopra la testa, solo a occhi aperti */
      N.nube('gloria', 'organo', { g: 0.3 * fra(p, 0.18, 0.285, 0.01), tono: 2, dura: 0.35, fitto: 20, avanza: 0.03, sparso: 1, cade: -0.09, largo: 1, riv: 1.3, taglio: 12000 }, 0.3);
      N.nube('pedale', 'mantra', { g: 0.22 * emerge, tono: 0.5, dura: 0.6, fitto: 12, avanza: 0.03, sparso: 0.4, trema: 0.03, largo: 0.6, riv: 0.3, taglio: 1600 }, 0.4);
      /* il collo: pietra che ruota, e lo sguardo di chi visita la forza */
      N.nube('collo', 'ferro', { g: gira * 0.42 + 0.25 * k * volto, tono: 0.16 + 0.06 * k, dura: 0.35, fitto: 16, avanza: 0.05, sparso: 0.3, trema: 1.5, pan: 0.9 - 1.8 * dolce(0.085, 0.185, p) + 0.5 * x, largo: 0.4, riv: 0.8, taglio: 5000 }, 0.15);
      N.nube('massa', 'terra', { g: 0.16 * emerge, tono: 0.8, dura: 0.5, fitto: 11, sparso: 1, largo: 1, riv: 0.4, taglio: 1800 }, 0.3);
      N.nube('acqua', 'carne', { g: acqua * (0.07 + 0.35 * k), tono: 0.3, dura: 0.3, fitto: 9, sparso: 1, trema: 3, largo: 1, riv: 0.9, taglio: 1600 }, 0.25);
      N.nube('corridoio', 'solo', { g: 0.4 * corr + 0.25 * maschere, tono: 0.5, dura: 0.1 + 0.2 * corr, fitto: 28, avanza: 0.1, sparso: 0.12, trema: 0.4 + 2 * maschere, cade: 0.1 + 0.3 * maschere, largo: 1, riv: 0.6, taglio: 6000 }, 0.12);
      N.nube('pelle', 'carne', { g: 0.35 * maschere, tono: 0.8, dura: 0.12, fitto: 22, sparso: 1, trema: 4, largo: 0.8, riv: 0.2, taglio: 7000 }, 0.1);
      N.nube('filo', 'metallo', { g: 0.05 * vuoto, tono: 0.5, dura: 0.9, fitto: 13, avanza: 0.005, sparso: 0.05, pos: 0.4, trema: 0.01, largo: 0.3, riv: 0.8, taglio: 700 }, 0.8);
      /* ogni gesto fatto fin qui, che torna tutto insieme */
      N.nube('gesti', 'fiato', { g: fili * (0.35 + 0.7 * k), tono: 1.3 + 0.6 * k, dura: 0.2, fitto: 26, sparso: 1, trema: 6, pan: x, largo: 0.8, riv: 0.5, taglio: 9000 }, 0.12);
      N.nube('scie', 'solo', { g: 0.45 * fili, tono: 1.5, dura: 0.09, fitto: 34, sparso: 1, trema: 7 * (1 - dolce(0.67, 0.8, p)), largo: 1, riv: 0.6, taglio: 6000, indietro: 0.5 }, 0.12);
      N.nube('corpo', 'coro', { g: 0.04 * acqua + 0.2 * figura + 0.5 * tuffo, tono: 0.5, dura: 0.5, fitto: 14, avanza: 0.03, sparso: 0.5, trema: 0.1, largo: 0.8, riv: 0.6, taglio: 400 + 900 * figura + 4500 * tuffo }, 0.4);
      N.nube('giu', 'solo', { g: 0.6 * tuffo, tono: 1, dura: 0.3, fitto: 22, sparso: 1, cade: 0.4, largo: 1, riv: 0.7, taglio: 7000 }, 0.2);
      if (vuoto > 0.5 !== !!m.muto) { m.muto = vuoto > 0.5; if (m.muto) su.manda({ zitti: 0.5 }); }
      N.tutto({ porta: (p > 0.548 && p < 0.556) || (p > 0.158 && p < 0.1735) ? 0 : 1, nubi: 1, spazio: 0.35 + 3.3 * volto + 1.5 * corr + 0.5 * maschere + 1.2 * fili + 1.6 * figura, coda: 0.6 + 10 * volto + 2.6 * corr + 1.5 * vuoto + 2 * fili + 4 * figura, scuro: 0.35, riv: 0.8, spinta: 1.1 + 0.3 * emerge + 1.2 * maschere + 0.8 * fili + tuffo + 0.9 * corsa(s), sub: 0.02 * (1 - vuoto) + 0.02 * emerge + 0.05 * maschere + 0.05 * figura + 0.1 * tuffo + 0.12 * corsa(s), subHz: 36.7 });
      m.vento = 0.2 * (1 - vuoto);
    };
  },

  /* quasi niente, lo scoppio, tutti i mondi al contrario. In fondo una voce, poi tutte: e il motivo finalmente intero */
  ritorno(m, su) {
    const N = m.nubi = new Nubi(su, 'ritorno' + su.giro++ + '-'), midi = (n) => 2 ** ((n - 50) / 12), LUNGO = [1.5, 0.5, 1, 1, 2];
    const FINALE = [{ mel: [45, 50, 54, 52, 45], acc: [38, 45, 50, 54, 57] }, { mel: [50, 55, 59, 57, 50], acc: [43, 50, 55, 59, 62] }, { mel: [47, 52, 55, 54, 52], acc: [40, 47, 55, 59, 64] }, { mel: [57, 62, 66, 64, 62], acc: [45, 50, 57, 62, 66] }];
    m.pista(0.3, (t) => {
      if (m.p < 0.735) { m.nota = 0; return 0.25; }
      const n = m.nota++, i = n % 5, giro = (n / 5) | 0, F = FINALE[giro % 4], T = 0.92, dura = LUNGO[i] * T, una = m.p < 0.8, tante = dolce(0.8, 0.9, m.p);
      su.colpo(t, { mat: 'solo', g: 0.5, tono: midi(F.mel[i]), pos: Math.random(), dura: dura + 0.6, att: 0.13, ril: 0.6, riv: una ? 0.35 : 0.8, taglio: 6500 });
      if (!una) {
        su.colpo(t + 0.03, { mat: 'coro', g: 0.3 + 0.3 * tante, tono: midi(F.mel[i]), pos: Math.random(), dura: dura + 0.9, att: 0.22, ril: 0.9, pan: -0.4, riv: 0.9, taglio: 5000 }); su.colpo(t + 0.05, { mat: 'coro', g: 0.16 * tante, tono: midi(F.mel[i] + 12), pos: Math.random(), dura: dura + 0.9, att: 0.3, ril: 0.9, pan: 0.5, riv: 1, taglio: 8000 });
        if (i === 0) F.acc.forEach((a, j) => su.colpo(t + j * 0.05, { mat: 'coro', g: (j ? 0.17 : 0.4) * (0.5 + 0.5 * tante), tono: midi(a), pos: caso(0, 0.9), dura: 6.6 * T, att: 0.8, ril: 1.6, pan: (j - 2) * 0.45, riv: 0.8, taglio: j ? 3500 : 900 }));
      }
      return dura;
    });
    return (p, s) => {
      const buio = 1 - dolce(0.225, 0.235, p), strizza = dolce(0.17, 0.221, p) * buio, scoppio = dolce(0.232, 0.235, p) * (1 - dolce(0.27, 0.33, p)), tun = fra(p, 0.3, 0.612, 0.004), S = (p - 0.3) / 0.32 * 6, cresce = dolce(0.3, 0.6, p), sez = (i) => tun * lim(1.4 - Math.abs(S - i - 0.6) * 1.1), dentro = fra(p, 0.63, 0.735, 0.01), tante = dolce(0.8, 0.95, p), k = s.mossa, x = s.mouse.x;
      N.nube('fondo', 'coro', { g: 0.05 * buio + 0.3 * strizza, tono: 0.25 + 0.75 * strizza, dura: 0.7, fitto: 12, avanza: 0.01, sparso: 0.4, trema: 0.05, largo: 0.8 * (1 - strizza), riv: 0.7, taglio: 300 + 4000 * strizza }, 0.3);
      N.nube('polvere', 'nervo', { g: 0.12 * buio + 0.3 * k * buio, tono: 0.35, dura: 0.08, fitto: 5 + 30 * strizza, sparso: 1, trema: 8, pan: x * 0.6, largo: 0.8 * (1 - strizza), riv: 1.5, taglio: 6000 }, 0.2);
      N.nube('fuoco', 'terra', { g: 1.1 * scoppio + 0.35 * tun, tono: 1, dura: 0.3, fitto: 14, sparso: 1, largo: 1, riv: 0.4, taglio: 2500 + 6000 * scoppio }, 0.06);
      N.nube('schegge', 'metallo', { g: 0.8 * scoppio + 0.2 * tun, tono: 1.5, dura: 0.2, fitto: 24, sparso: 1, trema: 6, cade: 0.3 - 0.6 * tun, largo: 1, riv: 0.8, taglio: 13000 }, 0.06);
      N.nube('sale', 'coro', { g: tun * (0.25 + 0.4 * cresce), tono: 1, dura: 0.3, fitto: 22, sparso: 1, trema: 0.1, cade: -0.12 - 0.35 * cresce, largo: 1, riv: 0.6, taglio: 3500 + 6000 * cresce }, 0.08);
      N.nube('io', 'solo', { g: 0.7 * sez(0), tono: 1, dura: 0.14, fitto: 24, sparso: 0.8, trema: 2, largo: 1, riv: 0.5, indietro: 1, taglio: 8000 }, 0.12);
      N.nube('sogno', 'metallo', { g: 0.7 * sez(1), tono: 0.75, dura: 0.4, fitto: 12, sparso: 1, trema: 0.4, largo: 1, riv: 1.2, indietro: 1 }, 0.12);
      N.nube('ira', 'ferro', { g: 0.6 * sez(2), tono: 0.45, dura: 0.13, fitto: 20, sparso: 1, trema: 3, largo: 1, riv: 0.2, indietro: 1 }, 0.12);
      N.nube('ninna', 'ninna', { g: 0.9 * sez(3), tono: 1.3, dura: 0.2, fitto: 22, avanza: -0.16, sparso: 0.02, trema: 0.2, largo: 0.6, riv: 0.6, indietro: 1 }, 0.12);
      N.nube('folla', 'folla', { g: 0.8 * sez(4) + 0.05 * tante, tono: 1.1, dura: 0.12, fitto: 26, sparso: 1, trema: 3, largo: 1, riv: 0.3 + 1.2 * tante, indietro: 1, taglio: 9000 - 6500 * tante }, 0.12);
      N.nube('carne', 'carne', { g: 0.8 * sez(5) + 0.15 * dentro, tono: 0.5, dura: 0.16, fitto: 18, sparso: 1, trema: 5, largo: 0.9, riv: 0.15, taglio: 5000 }, 0.12);
      /* otto miliardi: gole senza numero, ognuna alla sua altezza, tutte dentro lo stesso accordo */
      N.nube('menti', 'solo', { g: 0.4 * tante, tono: 1, dura: 0.45, fitto: 22 + 14 * tante, sparso: 1, trema: 0.12, pan: x * 0.3, largo: 1, riv: 1.2, taglio: 5000 }, 0.6);
      if (tante > 0 && !m.accordo) { m.accordo = true; N.scelte('menti', [0.5, 0.75, 1, 1.5, 2, 2.25, 3]); }
      const orlo = p > 0.2225 && p < 0.2315, cima = p > 0.613 && p < 0.624;      // il vuoto prima dello scoppio, e quello in cima alla risalita
      N.tutto({ porta: orlo || cima ? 0 : 1, nubi: 1, spazio: 2.2 * buio * (1 - 0.8 * strizza) + 2.4 * scoppio + 0.9 * tun + 0.4 * dentro + 1.2 * dolce(0.735, 0.8, p) + 1.8 * tante, coda: 0.8 + 6 * buio + 5 * scoppio + 1.4 * tun + 1.5 * dolce(0.735, 0.8, p) + 5 * tante, scuro: 0.35, riv: 0.9, spinta: 1.1 + 1.5 * scoppio + tun * (0.6 + 1.6 * cresce) + 0.8 * corsa(s) * (1 - tante), sub: 0.05 * buio + 0.1 * scoppio + 0.1 * tun + 0.03 * tante + 0.1 * corsa(s) * (1 - tante), subHz: 36.7 });
      m.vento = p < 0.225 ? 0.12 : 0.3 * tun + 0.1;
    };
  },
};

/* risalendo, ogni mondo riattraversato è una porta sbattuta alle spalle */
function varco(su, t, k) {
  su.colpo(t, { mat: 'metallo', g: 0.9 * k, tono: 0.5, verso: 2.2, in: 0.8, pos: Math.random(), dura: 1.6, att: 0.3, ril: 1, riv: 0.8 });
  su.colpo(t, { mat: 'urto', g: 1.1 * k, tono: 1.05, dura: 1.6, ril: 1, riv: 0.5 });
  for (const q of [-1, 1]) su.colpo(t, { mat: 'fiato', g: 0.9 * k, tono: 1.2, verso: 0.4, in: 1, pos: 0.12, dura: 1.1, att: 0.02, ril: 0.9, pan: q, riv: 0.3 });
}

export const IMPATTI = {
  tocco(su, t, k) { su.colpo(t, { mat: 'carne', g: 0.5 * k, tono: 0.9, pos: Math.random(), dura: 0.09, ril: 0.07, riv: 0.6 }); su.colpo(t, { mat: 'urto', g: 0.22 * k, tono: 2.4, dura: 0.12, ril: 0.1, riv: 0.3, taglio: 1500 }); },
  /* due secondi e mezzo di risucchio, un taglio netto, lo schianto */
  passaggio(su, t, k) {
    if (su.attuale.id === 'ritorno' && su.attuale.p > 0.2) return varco(su, t, k);
    /* lo schianto cade quando il mondo nuovo tocca gli angoli dello schermo, tolto il ritardo con cui il suono esce */
    const botto = t + 2.7 - su.ritardo, giu = botto - 0.38, corsa = giu - t;
    su.manda({ t, tutto: { nubi: 0.35 } }); su.manda({ t: t + 0.05, tutto: { spazio: 3.4, coda: 7, riv: 1, scuro: 0.3, spinta: 2 } });
    su.colpo(t, { mat: 'fiato', g: 1.1 * k, tono: 0.5, verso: 1.5, in: corsa, pos: 0, dura: corsa + 0.03, att: corsa * 0.85, ril: 0.03, riv: 0.4, pan: 0 });
    for (const q of [-1, 1]) {
      su.colpo(t, { mat: 'ferro', g: 0.42 * k, tono: 1.9, verso: 0.16, in: corsa, pos: q > 0 ? 0.1 : 0.55, dura: corsa + 0.03, att: corsa * 0.88, ril: 0.03, pan: q * 0.9, riv: 0.6 });
      su.colpo(t, { mat: 'coro', g: 0.8 * k, tono: 2.05, verso: 0.24, in: corsa, indietro: true, pos: q > 0 ? 0.9 : 0.5, dura: corsa + 0.03, att: corsa * 0.75, ril: 0.03, pan: q * 0.6, riv: 0.7 });
    }
    su.manda({ t: giu, zitti: 0.04, tutto: { porta: 0 } }); su.manda({ t: botto, tutto: { porta: 1, nubi: 1 } });
    su.colpo(botto, { mat: 'urto', g: 1.15 * k, tono: 0.8, dura: 4, ril: 1.5, riv: 0.5 });
    su.colpo(botto, { mat: 'terra', g: 0.8 * k, tono: 0.7, dura: 3, att: 0.01, ril: 2.7, riv: 0.4 });
    su.colpo(botto + 0.02, { mat: 'metallo', g: 0.5 * k, tono: 0.5, dura: 4, att: 0.02, ril: 3.8, riv: 1.2 });
    const g = su.tuffo.gain; g.cancelScheduledValues(t); g.setTargetAtTime(0.45, t + 0.2, 0.7); g.setTargetAtTime(0, giu, 0.012); g.setTargetAtTime(1, botto, 0.25);
  },
  colpo(su, t, k) { su.colpo(t, { mat: 'urto', g: 0.95 * k, tono: 1, dura: 1.6, ril: 1, riv: 0.4 }); },
  /* la massa si volta a guardare: nasce all'indietro e si apre */
  apparizione(su, t, k) {
    [0.5, 0.75, 1, 1.498, 2.245].forEach((r, i) => su.colpo(t + i * 0.07, { mat: 'coro', g: 0.34 * k, tono: r, indietro: true, pos: 0.15 + i * 0.17, dura: 4.6, att: 1.5, ril: 2.6, pan: (i % 2 ? 1 : -1) * i * 0.22, riv: 1, taglio: 5000 }));
    su.colpo(t, { mat: 'metallo', g: 0.4 * k, tono: 2, dura: 4, att: 1.6, ril: 2.2, riv: 1.2 });
  },
  battito(su, t, k) {
    for (const [q, r, g] of [[0, 1.25, 0.85], [0.25, 1.6, 0.55]]) su.colpo(t + q, { mat: 'urto', g: g * k, tono: r, dura: 0.24, att: 0.006, ril: 0.2, riv: 0.25, taglio: 260 });
  },
  /* il tuo, non quello del mondo: passa anche quando tutto è chiuso */
  respiro(su, t, k) { su.colpo(t, { mat: 'fiato', g: 0.6 * k, tono: 1.15, dura: 5.2, att: 0.1, ril: 0.4, vicino: true, riv: 0 }); },
  vetro(su, t, k) { for (let i = 0; i < 9; i++) su.colpo(t + i * caso(0.004, 0.05), { mat: 'metallo', g: 0.4 * k, tono: caso(2.5, 5), pos: Math.random(), dura: caso(0.2, 0.9), att: 0.002, ril: 0.2, pan: caso(-1, 1), riv: 0.8 }); },
  sub(su, t, k) { su.colpo(t, { mat: 'urto', g: 1.05 * k, tono: 0.62, dura: 5, ril: 3, riv: 0.5, taglio: 1800 }); su.colpo(t, { mat: 'terra', g: 0.6 * k, tono: 0.9, verso: 0.35, in: 3, dura: 4, att: 0.02, ril: 3.5, riv: 0.4 }); },
  /* mentre si accelera: uno strappo; quando si lascia: l'aria che torna */
  presa(su, t, k) { su.colpo(t, { mat: 'urto', g: 0.5 * k, tono: 0.9, dura: 0.9, ril: 0.7, riv: 0.3, taglio: 500 }); su.colpo(t, { mat: 'metallo', g: 0.5 * k, tono: 1.6, verso: 0.35, in: 1.2, pos: Math.random(), dura: 1.4, att: 0.02, ril: 1, riv: 0.7 }); },
  rilascio(su, t, k) { su.colpo(t, { mat: 'coro', g: 0.35 * k, tono: 0.5, verso: 1, in: 1.3, indietro: true, pos: Math.random(), dura: 1.8, att: 0.7, ril: 0.9, riv: 1 }); },
};

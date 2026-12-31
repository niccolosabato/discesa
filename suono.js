/*
  La colonna sonora della discesa, tutta sintetizzata: nessun file, nessuna richiesta di rete.
  Qui c'è solo il telaio (contesto, volume, vento, orologio delle piste). Il resto sta in suono/:
  materia.js prepara i campioni, nucleo.js li sgrana nel thread dell'audio, abisso.js dice cosa succede in ogni mondo.

  Catena: nucleo (con riverbero) + vento -> tetto a -3,3 dB -> volume. Nessun compressore: i salti di volume devono restare salti.
*/
import { ABISSI, IMPATTI } from './suono/abisso.js';

/* le materie si preparano una volta sola, in disparte */
let impasto = null;
export function prepara() {
  return impasto ??= new Promise((si, no) => {
    const w = new Worker(new URL('./suono/materia.js', import.meta.url), { type: 'module' });
    w.onmessage = (e) => si(e.data); w.onerror = () => no(new Error('materie non preparate'));
  }).catch(async () => (await import('./suono/materia.js')).impasta());
}

const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const dolce = (a, b, x) => { const k = lim((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const LIVELLO = 0.8, ANTICIPO = 0.4;       // secondi programmati in avanti: copre anche un blocco lungo della pagina

/* parametro che si muove solo quando serve */
class Manopola {
  constructor(c, param, v) { this.c = c; this.param = param; this.v = v; param.value = v; }
  a(v, tc = 0.12) {
    if (v === this.v || (Math.abs(v - this.v) < Math.abs(this.v) * 0.005 && v !== 0)) return;
    this.v = v; this.param.setTargetAtTime(v, this.c.currentTime, tc);
  }
}

/* il paesaggio di un mondo: le sue nubi, le sue piste, i suoi effetti */
class Strato {
  constructor(su, id) { this.su = su; this.id = id; this.p = 0; this.piste = []; this.vento = 0.2; this.effetti = {}; this.muovi = ABISSI[id](this, su); }
  /* fa(quando, numero) restituisce i secondi fino al passo dopo */
  pista(ritardo, fa) { this.piste.push({ t: this.su.c.currentTime + ritardo, n: 0, fa }); }
  suona(ora) {
    for (const x of this.piste) {
      if (x.t < ora - 0.02) x.t = ora + 0.03;                        // in ritardo: si riparte da qui, senza raffiche
      for (let k = 0; k < 12 && x.t < ora + ANTICIPO; k++) x.t += Math.max(0.03, x.fa(x.t, x.n++));
    }
  }
}

export class Suono {
  constructor({ contesto = null } = {}) { this.c = contesto; this.prova = !!contesto; this.muto = false; this.attuale = null; this.ultimi = {}; this.ultimoGiro = -1; this.aspettaP = 0; this.giro = 0; this.premeva = false; this.corre = 0; }

  async avvia() {
    if (this.pronto) return;
    /* la riserva è un compromesso: con 0.2 il suono usciva quasi mezzo secondo dopo l'immagine, con troppo poca salta. ?latenza=0.1 per provarne un'altra */
    const riserva = this.prova ? 0 : +(new URLSearchParams(location.search).get('latenza') ?? 0.05);
    this.c ??= new (window.AudioContext ?? window.webkitAudioContext)({ latencyHint: riserva, sampleRate: 32000 });
    if (!this.prova) this.c.resume().catch(() => {});                       // subito, finché vale il tocco
    const [materie] = await Promise.all([prepara(), this.c.audioWorklet.addModule(new URL('./suono/nucleo.js', import.meta.url))]);
    this.costruisci(); this.manda({ materie }); this.pronto = true;
    if (this.prova) return;
    this.vigila = () => {
      const ferma = document.hidden || this.muto;
      if (ferma && this.c.state === 'running') this.c.suspend().catch(() => {});
      if (!ferma && this.c.state !== 'running') this.c.resume().catch(() => {});
    };
    document.addEventListener('visibilitychange', this.vigila);
    if (new URLSearchParams(location.search).has('diario')) this.diario();
    /* su alcuni telefoni l'audio parte solo quando il dito si alza */
    for (const e of ['pointerup', 'touchend', 'keydown', 'click']) addEventListener(e, () => { if (this.c.state !== 'running') this.vigila(); }, { passive: true });
    await Promise.race([this.c.resume().catch(() => {}), new Promise((r) => setTimeout(r, 400))]);
  }

  /* con ?diario nell'indirizzo la console racconta ogni interruzione vera del suono */
  diario() {
    const dice = (...x) => console.warn('[suono]', new Date().toLocaleTimeString(), this.attuale?.id, 'p', this.attuale?.p.toFixed(2), ...x);
    this.c.addEventListener('statechange', () => dice('stato', this.c.state));
    let persi = 0, prima = performance.now();
    setInterval(() => {
      const s = this.c.playbackStats, d = s?.underrunDuration ?? 0, ora = performance.now();
      if (d > persi) dice('audio in ritardo, persi', Math.round((d - persi) * 1000), 'ms'); persi = d;
      if (ora - prima > 700) dice('pagina bloccata', Math.round(ora - prima), 'ms'); prima = ora;
    }, 250);
    setTimeout(() => dice('ritardo del suono', Math.round(this.ritardo * 1000), 'ms'), 2000);
    dice('diario attivo', this.c.playbackStats ? '' : '(senza misura dei ritardi)');
  }

  silenzia(si) {
    this.muto = !!si; if (!this.pronto) return;
    clearTimeout(this.attesa); const ora = this.c.currentTime;
    if (!si && !this.prova) this.vigila();
    this.volume.gain.cancelScheduledValues(ora); this.volume.gain.setTargetAtTime(si ? 0 : 1, ora, si ? 0.12 : 0.35);
    if (si && !this.prova) this.attesa = setTimeout(this.vigila, 900);
  }

  /* secondi fra quando si chiede un suono e quando esce */
  get ritardo() { return this.prova ? 0 : lim(this.c.outputLatency || this.c.baseLatency || 0, 0, 0.5); }
  /* messaggi al nucleo; un colpo è una materia suonata una volta */
  manda(d) { this.nucleo.port.postMessage(d); }
  colpo(t, d) { this.manda({ t, colpo: d }); }

  mondo(id) {
    if (!this.pronto || !ABISSI[id] || this.attuale?.id === id) return;
    this.attuale?.nubi.via(0.75); this.manda({ zitti: 1.6 });
    this.attuale = new Strato(this, id); this.aspettaP = this.c.currentTime + 5; this.ultimoGiro = -1;
  }

  aggiorna(s) {
    if (!this.pronto || (!this.prova && this.c.state !== 'running')) return;
    const ora = this.c.currentTime;
    if (ora - this.ultimoGiro < 0.045 && ora >= this.ultimoGiro) return;     // venti volte al secondo bastano: a lisciare pensa il nucleo
    this.ultimoGiro = ora;
    if (s.mondo && s.mondo !== this.attuale?.id) this.mondo(s.mondo);
    const m = this.attuale; if (!m) return;
    /* durante il passaggio il motore manda ancora il p (cioè 1) del mondo che se ne va */
    let p = s.p;
    if (this.aspettaP) { if (p >= 0.999 && ora < this.aspettaP) p = 0; else this.aspettaP = 0; }
    m.p = p; m.muovi(p, s, ora); m.suona(ora);

    /* premere piega tutto ciò che sta suonando */
    const v = lim(s.vel), corre = lim((v - 0.22) / 0.78), cade = m.id === 'ritorno' ? 0 : dolce(0.92, 1, p);
    if (Math.abs(corre - this.corre) > 0.004) { this.corre = corre; this.manda({ tutto: { vel: corre } }); }
    if (!this.premeva && corre > 0.15) { this.premeva = true; this.effetto('presa'); } else if (this.premeva && corre < 0.6 && !s.premuto) { this.premeva = false; this.effetto('rilascio', corre * 1.5); }
    this.gVento.a((0.012 + 0.2 * v ** 1.5 + 0.1 * cade) * m.vento, 0.2); this.fVento.a(230 + 900 * v + 500 * cade, 0.25);
    this.pVento.a(-0.32 * lim(s.mouse.x, -1, 1), 0.15);
  }

  effetto(nome, forza = 1) {
    const fa = this.attuale?.effetti[nome] ?? IMPATTI[nome];
    if (!this.pronto || !fa || this.muto || (!this.prova && this.c.state !== 'running')) return;
    const ora = this.c.currentTime, minimo = nome === 'tocco' ? 0.04 : nome === 'passaggio' ? 1 : 0.12;
    if (ora - (this.ultimi[nome] ?? -9) < minimo) return;
    this.ultimi[nome] = ora; fa(this, ora + 0.006, lim(forza, 0, 1.4));
  }

  costruisci() {
    const c = this.c, G = (v, d) => { const g = c.createGain(); g.gain.value = v; if (d) g.connect(d); return g; };
    const F = (tipo, f, q, d) => { const b = c.createBiquadFilter(); b.type = tipo; b.frequency.value = f; b.Q.value = q; b.connect(d); return b; };
    this.volume = G(0, c.destination); this.volume.gain.setValueAtTime(0, c.currentTime); this.volume.gain.setTargetAtTime(this.muto ? 0 : 1, c.currentTime, 0.5);
    /* tetto invalicabile: dritto fino a 0,45, poi si piega e non supera mai 0,68 (-3,3 dB) */
    const tetto = c.createWaveShaper(), n = 2049, curva = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = (i / (n - 1) * 2 - 1) * 3, a = Math.abs(x); curva[i] = Math.sign(x) * (a < 0.45 ? a : 0.45 + 0.23 * Math.tanh((a - 0.45) / 0.23)); }
    tetto.curve = curva; tetto.connect(this.volume);
    const pre = G(1 / 3, tetto), aria = F('highshelf', 1900, 0.7, F('highpass', 24, 0.6, G(LIVELLO, pre))); aria.gain.value = 9;
    this.nucleo = new AudioWorkletNode(c, 'nucleo', { numberOfInputs: 0, outputChannelCount: [2] }); this.nucleo.connect(aria);

    /* vento della caduta; il tuffo lo spegne con tutto il resto durante il passaggio */
    this.tuffo = G(1, pre); const pan = c.createStereoPanner(), gv = G(0, pan), fv = F('bandpass', 300, 0.7, gv); pan.connect(this.tuffo);
    const sr = c.sampleRate, rosa = c.createBuffer(2, sr * 5, sr);
    for (let k = 0; k < 2; k++) {
      const d = rosa.getChannelData(k), code = sr >> 2, N = d.length, testa = new Float32Array(code); let a = 0, b = 0, e = 0;
      for (let i = 0; i < N + code; i++) { const w = Math.random() * 2 - 1; a = 0.99765 * a + w * 0.099; b = 0.963 * b + w * 0.2965; e = 0.57 * e + w * 1.0527; const v = (a + b + e + w * 0.1848) * 0.16; if (i < N) d[i] = v; else testa[i - N] = v; }
      for (let i = 0; i < code; i++) { const x = i / code; d[i] = d[i] * Math.sqrt(x) + testa[i] * Math.sqrt(1 - x); }   // giunta senza scatto
    }
    const v = c.createBufferSource(); v.buffer = rosa; v.loop = true; v.connect(fv); v.start();
    const raffica = c.createOscillator(), gr = G(500); raffica.frequency.value = 0.13; raffica.connect(gr); gr.connect(fv.detune); raffica.start();
    this.gVento = new Manopola(c, gv.gain, 0); this.fVento = new Manopola(c, fv.frequency, 300); this.pVento = new Manopola(c, pan.pan, 0);
  }
}

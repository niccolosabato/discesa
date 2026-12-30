/*
  La colonna sonora della discesa, tutta sintetizzata sul momento con nodi WebAudio nativi.
  Tonalità comune: re. Un motivo di cinque note (la re fa# mi la) torna trasformato in ogni mondo.

  Catena: strati (uno per mondo) -> panorama e apertura -> somma -> compressore -> limitatore -> tetto a -3,3 dB.
  Riverbero ed eco sono in comune; gli effetti hanno un canale proprio, che i mondi non spengono.
*/

const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const dolce = (a, b, x) => { const k = lim((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const fra = (p, a, b, s = 0.02) => dolce(a - s, a + s, p) * (1 - dolce(b - s, b + s, p));
const caso = (a, b) => a + Math.random() * (b - a);
const scelta = (e) => e[(Math.random() * e.length) | 0];

/* il motivo, in semitoni sopra il la di partenza, e il suo ritmo in tempi (sei in tutto) */
const MAGGIORE = [0, 5, 9, 7, 0], SOSPESO = [0, 5, 10, 7, 0], PAURA = [0, 5, 6, 5, -1];
const QUANDO = [0, 1.5, 2, 3, 4], QUANTO = [1.5, 0.5, 1, 1, 2];
const ATTACCO = new Map(QUANDO.map((q, i) => [q * 2, i]));           // mezzo tempo -> indice della nota
/* il motivo portato sugli accordi di re, si minore, sol, la */
const GIRO = [[57, 62, 66, 64, 57], [54, 59, 62, 61, 54], [62, 67, 71, 69, 62], [64, 69, 73, 71, 64]];
const ACCORDI = [[38, 57, 62, 66], [35, 54, 59, 62], [43, 55, 59, 62], [45, 57, 61, 64]];

const VOCALI = { a: [700, 1150, 2600], o: [450, 800, 2500], u: [330, 700, 2300], e: [530, 1750, 2450], i: [300, 2100, 2800] };
/* ottava da aggiungere a una frase intera, così il suo profilo resta intatto */
const alza = (frase) => (frase[2] > 68 ? 0 : 12);
const ANTICIPO = 0.6;       // secondi programmati in avanti: copre anche un blocco lungo della pagina
const BATTIMENTI = { occhio: 8, rumore: 13, memoria: 7, emozioni: 6, sogno: 4, io: 3, ritorno: 7 };

/* parametro che si muove solo quando serve */
class Manopola {
  constructor(c, param, v) { this.c = c; this.param = param; this.v = v ?? param.value; param.value = this.v; }
  a(v, tc = 0.12) {
    if (v === this.v || (Math.abs(v - this.v) < Math.abs(this.v) * 0.005 && v !== 0)) return;
    this.v = v; this.param.setTargetAtTime(v, this.c.currentTime, tc);
  }
}

/* ---- uno strato: il paesaggio di un mondo, con i suoi nodi e le sue piste ---- */

class Strato {
  constructor(su, id) {
    this.su = su; this.c = su.c; this.id = id; this.p = 0; this.piste = []; this.nodi = []; this.sorgenti = new Set(); this.finisce = 0;
    this.vento = 1; this.coda = 1;
    this.uscite = [su.panorama, su.mandaRiv, su.mandaEco].map((d) => { const g = this.nodo(this.c.createGain()); g.gain.value = 0; g.connect(d); return g; });
    [this.secco, this.riv, this.eco] = this.uscite;
    const ora = this.c.currentTime;
    for (const g of this.uscite) { g.gain.setValueAtTime(0, ora); g.gain.setTargetAtTime(LIVELLI[id], ora + 0.25, 0.8); }
    this.muovi = MONDI[id](this, su);
  }
  nodo(n) { this.nodi.push(n); return n; }
  gain(v, dest) { const g = this.nodo(this.c.createGain()); g.gain.value = v; if (dest) g.connect(dest); return g; }
  filtro(tipo, f, q, dest) { const b = this.nodo(this.c.createBiquadFilter()); b.type = tipo; b.frequency.value = f; b.Q.value = q; if (dest) b.connect(dest); return b; }
  pan(v, dest) { const n = this.nodo(this.c.createStereoPanner()); n.pan.value = v; if (dest) n.connect(dest); return n; }
  osc(onda, f, dest, det = 0) {
    const o = this.nodo(this.c.createOscillator()); this.su.onda(o, onda); o.frequency.value = f; o.detune.value = det;
    if (dest) o.connect(dest); o.start(); this.sorgenti.add(o); return o;
  }
  fruscio(buffer, dest, ritmo = 1) {
    const s = this.nodo(this.c.createBufferSource()); s.buffer = buffer; s.loop = true; s.playbackRate.value = ritmo;
    s.connect(dest); s.start(0, Math.random() * 3); this.sorgenti.add(s); return s;
  }
  manopola(param, v) { return new Manopola(this.c, param, v); }
  /* un canale con le sue mandate; .liv ne regola il volume */
  canale({ g = 1, riv = 0.3, eco = 0 } = {}) {
    const i = this.gain(g, this.secco);
    if (riv) i.connect(this.gain(riv, this.riv)); if (eco) i.connect(this.gain(eco, this.eco));
    i.liv = this.manopola(i.gain, g); i.strato = this; return i;
  }
  /* risonanze della bocca: chi entra qui canta */
  bocca(dest, vocale, q = 6, corpo = 0.25) {
    const i = this.gain(1), f = VOCALI[vocale], g = [1, 0.7, 0.15];
    const bande = f.map((x, k) => { const b = this.filtro('bandpass', x, q + k * 2, this.gain(g[k] * 2.2, dest)); i.connect(b); return this.manopola(b.frequency, x); });
    i.connect(this.filtro('lowpass', 420, 0.5, this.gain(corpo, dest)));
    i.dice = (v, tc) => { const n = VOCALI[v]; for (let k = 0; k < 3; k++) bande[k].a(n[k], tc); };
    i.strato = this; return i;
  }
  /* pista del sequenziatore: fa(quando, numero) restituisce i secondi fino al passo dopo */
  pista(ritardo, fa) { this.piste.push({ t: this.c.currentTime + ritardo, n: 0, fa }); }
  suona(ora) {
    for (const x of this.piste) {
      if (x.t < ora - 0.02) x.t = ora + 0.03;                        // in ritardo: si riparte da qui, senza raffiche
      for (let k = 0; k < 12 && x.t < ora + ANTICIPO; k++) x.t += Math.max(0.03, x.fa(x.t, x.n++));
    }
  }
  spegni(ora, tc = 0.75) {
    this.finisce = ora + tc * 6.5;
    for (const g of this.uscite) { g.gain.cancelScheduledValues(ora); g.gain.setTargetAtTime(0, ora, tc); }
  }
  libera() {
    for (const s of this.sorgenti) { try { s.stop(); } catch { /* già ferma */ } }
    this.sorgenti.clear(); for (const n of this.nodi) n.disconnect(); this.nodi.length = 0; this.piste.length = 0;
  }
}

/* ---- la classe usata dal motore ---- */

export class Suono {
  constructor({ contesto = null } = {}) { this.c = contesto; this.prova = !!contesto; this.muto = false; this.vive = 0; this.attuale = null; this.morenti = []; this.ultimi = {}; this.ultimoGiro = -1; this.cuore = { t: -9, passo: 0 }; this.aspettaP = 0; this.passo = 0; }

  async avvia() {
    if (this.pronto) return;
    /* due decimi di riserva e 32 kHz (qui non c'è quasi nulla sopra i 6): così il suono regge quando grafica e calore rallentano tutto */
    this.c ??= new (window.AudioContext ?? window.webkitAudioContext)({ latencyHint: 0.2, sampleRate: 32000 });
    this.costruisci(); this.pronto = true;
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
    dice('diario attivo', this.c.playbackStats ? '' : '(senza misura dei ritardi)');
  }

  silenzia(si) {
    this.muto = !!si; if (!this.pronto) return;
    clearTimeout(this.attesa); const ora = this.c.currentTime;
    if (!si && !this.prova) this.vigila();
    this.volume.gain.cancelScheduledValues(ora); this.volume.gain.setTargetAtTime(si ? 0 : 1, ora, si ? 0.12 : 0.35);
    if (si && !this.prova) this.attesa = setTimeout(this.vigila, 900);
  }

  mondo(id) {
    if (!this.pronto || !MONDI[id] || this.attuale?.id === id) return;
    const ora = this.c.currentTime;
    if (this.attuale) { this.attuale.spegni(ora); this.morenti.push(this.attuale); }
    while (this.morenti.length > 2) this.morenti.shift().libera();
    this.attuale = new Strato(this, id);
    this.aspettaP = ora + 5; this.ultimoGiro = -1; this.cuore.passo = 0;
    this.battimento.a(73.416 + BATTIMENTI[id], 1);
  }

  aggiorna(s) {
    if (!this.pronto || (!this.prova && this.c.state !== 'running')) return;
    const ora = this.c.currentTime;
    if (ora - this.ultimoGiro < 0.045 && ora >= this.ultimoGiro) return;     // venti volte al secondo bastano
    this.ultimoGiro = ora;
    if (s.mondo && s.mondo !== this.attuale?.id) this.mondo(s.mondo);
    const m = this.attuale; if (!m) return;
    /* durante il passaggio il motore manda ancora il p (cioè 1) del mondo che se ne va */
    let p = s.p;
    if (this.aspettaP) { if (p >= 0.999 && ora < this.aspettaP) p = 0; else this.aspettaP = 0; }
    m.salto = Math.abs(p - m.p) > 0.05; m.prima = m.p; m.p = p;
    m.muovi(p, s, ora); m.suona(ora);
    for (let i = this.morenti.length - 1; i >= 0; i--) if (ora > this.morenti[i].finisce) this.morenti.splice(i, 1)[0].libera();

    const v = lim(s.vel), cade = m.id === 'ritorno' ? 0 : dolce(0.92, 1, p);
    this.gVento.a((0.012 + 0.2 * v ** 1.5 + 0.1 * cade) * m.vento, 0.25);
    this.fVento.a(230 + 900 * v + 500 * cade, 0.3);
    this.apertura.a(3200 * 5 ** (0.3 + 0.7 * v), 0.25);
    this.pPan.a(-0.32 * lim(s.mouse.x, -1, 1), 0.15);
    this.gRiv.a(1.5 * m.coda, m.coda < 0.5 ? 0.05 : 0.3); this.gEco.a(0.75 * m.coda, m.coda < 0.5 ? 0.03 : 0.3);
  }

  effetto(nome, forza = 1) {
    if (!this.pronto || !EFFETTI[nome] || this.muto || (!this.prova && this.c.state !== 'running')) return;
    const ora = this.c.currentTime, minimo = nome === 'tocco' ? 0.04 : nome === 'passaggio' ? 1 : 0.12;
    if (ora - (this.ultimi[nome] ?? -9) < minimo) return;
    this.ultimi[nome] = ora;
    EFFETTI[nome](this, ora + 0.006, lim(forza, 0, 1.4), this.fx);
  }

  /* ---- costruzione della parte comune ---- */

  costruisci() {
    const c = this.c, G = (v, d) => { const g = c.createGain(); g.gain.value = v; if (d) g.connect(d); return g; };
    const F = (tipo, f, q, d) => { const b = c.createBiquadFilter(); b.type = tipo; b.frequency.value = f; b.Q.value = q; if (d) b.connect(d); return b; };
    this.volume = G(0, c.destination); this.volume.gain.setValueAtTime(0, c.currentTime); this.volume.gain.setTargetAtTime(this.muto ? 0 : 1, c.currentTime, 0.5);
    /* tetto invalicabile: dritto fino a 0,45, poi si piega e non supera mai 0,68 (-3,3 dB) */
    const tetto = c.createWaveShaper(), n = 2049, curva = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = (i / (n - 1) * 2 - 1) * 3, a = Math.abs(x); curva[i] = Math.sign(x) * (a < 0.45 ? a : 0.45 + 0.23 * Math.tanh((a - 0.45) / 0.23)); }
    tetto.curve = curva; tetto.connect(this.volume);
    const pre = G(1 / 3, tetto);
    const comp = (soglia, ginocchio, rapporto, att, ril) => { const k = c.createDynamicsCompressor(); k.threshold.value = soglia; k.knee.value = ginocchio; k.ratio.value = rapporto; k.attack.value = att; k.release.value = ril; return k; };
    const limite = comp(-8, 4, 20, 0.002, 0.16); limite.connect(G(0.6, pre));
    const colla = comp(-16, 12, 2, 0.03, 0.35); colla.connect(G(0.8, limite));
    this.somma = F('highpass', 27, 0.6, colla);

    this.tuffo = G(1, this.somma);                                       // la musica si abbassa mentre il passaggio risucchia
    const ap = F('lowpass', 5000, 0.4, this.tuffo); this.apertura = new Manopola(c, ap.frequency, 5000);
    this.panorama = c.createStereoPanner(); this.panorama.connect(ap); this.pPan = new Manopola(c, this.panorama.pan, 0);

    /* rumori di base: bianco a un canale, rosa a due canali scorrelati */
    const sr = c.sampleRate;
    this.bianco = c.createBuffer(1, sr * 3, sr); { const d = this.bianco.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    this.rosa = c.createBuffer(2, sr * 5, sr);
    for (let k = 0; k < 2; k++) {
      const d = this.rosa.getChannelData(k), code = sr >> 2, N = d.length; let a = 0, b = 0, e = 0; const testa = new Float32Array(code);
      for (let i = 0; i < N + code; i++) {
        const w = Math.random() * 2 - 1; a = 0.99765 * a + w * 0.099; b = 0.963 * b + w * 0.2965; e = 0.57 * e + w * 1.0527;
        const v = (a + b + e + w * 0.1848) * 0.16; if (i < N) d[i] = v; else testa[i - N] = v;
      }
      for (let i = 0; i < code; i++) { const x = i / code; d[i] = d[i] * Math.sqrt(x) + testa[i] * Math.sqrt(1 - x); }   // giunta senza scatto
    }

    /* riverbero: code di rumore che si scuriscono mentre si spengono. È la parte più pesante
       dell'audio e costa in proporzione alla durata: più lungo di così, su un portatile caldo la musica salta */
    const dura = matchMedia('(pointer: coarse)').matches ? 1.8 : 2.4, ir = c.createBuffer(2, (sr * dura) | 0, sr);
    for (let k = 0; k < 2; k++) {
      const d = ir.getChannelData(k), N = d.length; let y = 0, z = 0, amp = 1; const cala = Math.exp(-6.2 / N), sale = sr * 0.035;
      for (let i = 0; i < N; i++) { const a = 0.62 - 0.56 * Math.sqrt(i / N); y += a * (Math.random() * 2 - 1 - y); z += 0.75 * (y - z); amp *= cala; d[i] = z * amp * (i < sale ? i / sale : 1); }
    }
    const conv = c.createConvolver(); conv.buffer = ir;
    const ritorno = G(1.5, this.somma); conv.connect(ritorno); this.gRiv = new Manopola(c, ritorno.gain, 1.5);
    const prima = c.createDelay(0.1); prima.delayTime.value = 0.024; prima.connect(conv);
    this.mandaRiv = F('highpass', 130, 0.5, prima);

    /* eco che rimbalza fra le due orecchie */
    this.mandaEco = F('highpass', 220, 0.5);
    const unisci = c.createChannelMerger(2), rit = G(0.75, this.somma); unisci.connect(rit); this.gEco = new Manopola(c, rit.gain, 0.75); unisci.connect(G(0.25, this.mandaRiv));
    const dl = c.createDelay(1), dr = c.createDelay(1); dl.delayTime.value = 0.41; dr.delayTime.value = 0.41;
    const mono = c.createGain(); mono.channelCount = 1; mono.channelCountMode = 'explicit'; this.mandaEco.connect(mono);
    const scuro = F('lowpass', 2300, 0.4, dl), torna = G(0.42, scuro); mono.connect(dl);
    dl.connect(unisci, 0, 0); dl.connect(G(0.75, dr)); dr.connect(unisci, 0, 1); dr.connect(torna);

    /* vento della caduta */
    this.fissi = []; const accendi = (o) => { o.start(); this.fissi.push(o); return o; };
    const gv = G(0, this.somma), fv = F('bandpass', 300, 0.7, gv); gv.connect(G(0.15, this.mandaRiv));
    const v = c.createBufferSource(); v.buffer = this.rosa; v.loop = true; v.connect(fv); accendi(v);
    this.gVento = new Manopola(c, gv.gain, 0); this.fVento = new Manopola(c, fv.frequency, 300);
    const raffica = c.createOscillator(); raffica.frequency.value = 0.13; const gr = c.createGain(); gr.gain.value = 500; raffica.connect(gr).connect(fv.detune); accendi(raffica);

    /* battimenti binaurali: due seni quasi uguali, uno per orecchio, appena percettibili */
    const bi = c.createChannelMerger(2); bi.connect(G(0.018, this.somma));
    const bs = c.createOscillator(), bd = c.createOscillator(); bs.frequency.value = 73.416; bd.frequency.value = 80; bs.connect(bi, 0, 0); bd.connect(bi, 0, 1); accendi(bs); accendi(bd);
    this.battimento = new Manopola(c, bd.frequency, 80);

    /* vibrato in comune, in centesimi */
    const vib = c.createOscillator(); vib.frequency.value = 5.1; this.vibrato = c.createGain(); this.vibrato.gain.value = 7; vib.connect(this.vibrato); accendi(vib);

    /* timbri */
    const O = (a) => c.createPeriodicWave(new Float32Array(a.length), new Float32Array(a));
    this.onde = {
      morbida: O([0, 1, 0.32, 0.13, 0.05, 0.02]), corde: O([0, 1, 0.55, 0.42, 0.24, 0.2, 0.13, 0.1, 0.07, 0.05, 0.04, 0.03]),
      piano: O([0, 1, 0.62, 0.3, 0.26, 0.12, 0.1, 0.03, 0.05, 0.03, 0.02]), ottoni: O([0, 0.8, 1, 0.9, 0.7, 0.5, 0.36, 0.25, 0.17, 0.12, 0.08, 0.05]),
      balena: O([0, 1, 0.45, 0.28, 0.06, 0.08]),
    };

    /* canale degli effetti */
    this.fx = G(0.9, this.somma); this.fx.connect(G(0.4, this.mandaRiv)); this.fxEco = G(1, this.fx); this.fxEco.connect(G(0.4, this.mandaEco));
    this.fxVicino = G(0.9, this.somma);
    this.fxCoro = G(1); [700, 1150, 2600].forEach((f, k) => this.fxCoro.connect(F('bandpass', f, 5 + k * 2, G([2, 1.1, 0.25][k], this.fx)))); this.fxCoro.connect(F('lowpass', 420, 0.5, G(0.3, this.fx)));
  }

  onda(o, nome) { if (this.onde[nome]) o.setPeriodicWave(this.onde[nome]); else o.type = nome; }

  /* ---- strumenti: ogni nota si smonta da sola quando finisce ---- */

  chiudi(sorgenti, nodi, dest, collegati) {
    this.vive++; let n = sorgenti.length;
    const fine = () => { if (--n) return; this.vive--; for (const x of nodi) x.disconnect(); for (const x of sorgenti) { x.disconnect(); if (collegati) this.vibrato.disconnect(x.detune); dest.strato?.sorgenti.delete(x); } };
    for (const s of sorgenti) { s.onended = fine; }
  }
  /* nota generica. Con dec si smorza (corda, campana); senza, tiene per dur e rilascia in ril */
  nota(dest, t, f, g, { onda = 'sine', att = 0.008, dec = 0, dur = 0.5, ril = 0.3, det = 0, pan = 0, voci = 1, largo = 6, taglio = 0, taglio2 = 0, tt = 0.2, q = 0.5, vibra = false, scivola = 0, ts = 0.3, rovescia = false } = {}) {
    if (this.vive > 130 || !(g > 0)) return;
    const c = this.c, amp = c.createGain(), nodi = [amp], sorg = [], A = amp.gain;
    let fine;
    A.setValueAtTime(0, t);
    if (rovescia) { A.setValueAtTime(g * 0.004, t); A.exponentialRampToValueAtTime(g, t + dur); A.setTargetAtTime(0, t + dur, 0.02); fine = t + dur + 0.16; }
    else if (dec) { A.linearRampToValueAtTime(g, t + att); A.setTargetAtTime(0, t + att, dec); fine = t + att + dec * 6; }
    else { A.linearRampToValueAtTime(g, t + att); A.setValueAtTime(g, t + Math.max(att, dur)); A.setTargetAtTime(0, t + Math.max(att, dur), ril / 3); fine = t + Math.max(att, dur) + ril * 2.4; }
    let testa = amp;
    if (taglio) { const b = c.createBiquadFilter(); b.type = 'lowpass'; b.Q.value = q; b.frequency.setValueAtTime(taglio, t); if (taglio2) b.frequency.setTargetAtTime(taglio2, t + att * 0.5, tt); b.connect(amp); nodi.push(b); testa = b; }
    if (pan) { const s = c.createStereoPanner(); s.pan.value = lim(pan, -1, 1); amp.connect(s).connect(dest); nodi.push(s); } else amp.connect(dest);
    for (let k = 0; k < voci; k++) {
      const o = c.createOscillator(); this.onda(o, onda); o.detune.value = det + (voci > 1 ? (k / (voci - 1) * 2 - 1) * largo : 0);
      o.frequency.setValueAtTime(f, t); if (scivola) o.frequency.exponentialRampToValueAtTime(scivola, t + ts);
      if (vibra) this.vibrato.connect(o.detune);
      o.connect(testa); o.start(t); o.stop(fine); sorg.push(o);
    }
    this.chiudi(sorg, nodi, dest, vibra);
  }
  /* soffio di rumore filtrato, con frequenza che può scivolare */
  soffio(dest, t, g, { tipo = 'bandpass', f = 1000, f2 = 0, ts = 0.3, q = 0.8, att = 0.003, dec = 0, dur = 0.2, ril = 0.1, pan = 0, pan2 = null } = {}) {
    if (this.vive > 130 || !(g > 0)) return;
    const c = this.c, s = c.createBufferSource(), b = c.createBiquadFilter(), a = c.createGain(), nodi = [b, a]; s.buffer = this.bianco; s.loop = true;
    b.type = tipo; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + ts);
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + att);
    let fine; if (dec) { a.gain.setTargetAtTime(0, t + att, dec); fine = t + att + dec * 7; } else { a.gain.setValueAtTime(g, t + Math.max(att, dur)); a.gain.setTargetAtTime(0, t + Math.max(att, dur), ril / 3); fine = t + Math.max(att, dur) + ril * 2.4; }
    s.connect(b).connect(a);
    if (pan || pan2 !== null) { const n = c.createStereoPanner(); n.pan.setValueAtTime(pan, t); if (pan2 !== null) n.pan.linearRampToValueAtTime(pan2, fine); a.connect(n).connect(dest); nodi.push(n); } else a.connect(dest);
    s.start(t, Math.random() * 2.5); s.stop(fine); this.chiudi([s], nodi, dest);
  }
  carillon(d, t, m, g, pan = 0, det = 0) {
    const f = hz(m); this.nota(d, t, f, g, { dec: 0.75, pan, det }); this.nota(d, t, f * 2.003, g * 0.2, { dec: 0.35, pan, det });
    if (f * 6.27 < 5600) this.nota(d, t, f * 6.27, g * 0.05, { dec: 0.05, pan, det, att: 0.002 });
  }
  campana(d, t, m, g, pan = 0, dec = 1.3) { const f = hz(m); this.nota(d, t, f, g, { dec, pan }); this.nota(d, t, f * 2.76, g * 0.16, { dec: dec * 0.35, pan }); }
  piano(d, t, m, g, pan = 0, scordato = 0, dec = 1.1) {
    const f = hz(m); this.nota(d, t, f, g, { onda: 'piano', dec: dec * lim(1.5 - (m - 40) / 60, 0.5, 1.5), voci: 2, largo: 1 + scordato, det: scordato ? (((m * 37) % 11) - 5) * scordato * 0.16 : 0, pan, att: 0.006, taglio: Math.min(5200, f * 9), taglio2: f * 3, tt: 0.35 });
    this.soffio(d, t, g * 0.1, { f: 900, q: 0.7, dec: 0.018, pan });
  }
  pizzico(d, t, m, g, pan = 0, dec = 0.32) { const f = hz(m); this.nota(d, t, f, g, { onda: 'corde', dec, pan, att: 0.004, taglio: Math.min(6000, f * 9), taglio2: f * 1.8, tt: 0.09, q: 1 }); }
  archi(d, t, m, dur, g, { att = 0.7, ril = 1.4, pan = 0, taglio = 1500, voci = 2 } = {}) { this.nota(d, t, hz(m), g, { onda: 'corde', att, dur, ril, pan, voci, largo: 9, taglio, vibra: true }); }
  ottoni(d, t, m, dur, g, pan = 0) { const f = hz(m); this.nota(d, t, f, g, { onda: 'ottoni', att: 0.07, dur, ril: 0.45, pan, voci: 2, largo: 6, taglio: f * 1.6, taglio2: Math.min(3800, f * 5.5), tt: 0.12 }); }
  canto(d, t, m, dur, g, { att = 0.5, ril = 1.2, pan = 0, rovescia = false } = {}) { this.nota(d, t, hz(m), g, { onda: 'sawtooth', att, dur, ril, pan, voci: 2, largo: 8, vibra: true, rovescia }); }
  tamburo(d, t, f, g, dec = 0.18, pan = 0, pelle = 0.25) { this.nota(d, t, f * 1.9, g, { scivola: f, ts: 0.07, dec, pan, att: 0.003 }); if (pelle) this.soffio(d, t, g * pelle, { tipo: 'lowpass', f: 1400, dec: 0.03, pan }); }
  respira(d, t, g, dur = 4) {
    this.soffio(d, t, g * 0.6, { f: 750, f2: 1350, ts: dur * 0.36, q: 0.9, att: dur * 0.27, dur: dur * 0.3, ril: dur * 0.14 });
    this.soffio(d, t + dur * 0.44, g, { f: 1000, f2: 420, ts: dur * 0.5, q: 0.75, att: dur * 0.1, dur: dur * 0.13, ril: dur * 0.62 });
  }
  /* scala Shepard: seni che attraversano sei ottave, forti al centro e muti ai bordi */
  shepard(m, dest, verso, ottava, fino) {
    const c = this.c, OTT = 6, BASSO = 34, tutto = ottava * OTT;
    const una = (t, u0) => {
      const o = c.createOscillator(), a = c.createGain(), resta = tutto * (1 - u0), f = (u) => BASSO * 2 ** (OTT * (verso < 0 ? 1 - u : u));
      this.onda(o, 'morbida'); const curva = new Float32Array(48); for (let i = 0; i < 48; i++) curva[i] = Math.sin(Math.PI * (u0 + (1 - u0) * i / 47)) ** 2; curva[47] = 0;
      o.frequency.setValueAtTime(f(u0), t); o.frequency.exponentialRampToValueAtTime(f(1), t + resta); a.gain.value = 0; a.gain.setValueCurveAtTime(curva, t, resta);
      o.connect(a).connect(dest); o.start(t); o.stop(t + resta + 0.05); m.sorgenti.add(o); this.chiudi([o], [a], { strato: m });
    };
    const ora = c.currentTime + 0.01;
    for (let k = 0; k < OTT; k++) { una(ora, (k + 0.001) / OTT); una(ora, (k + 0.585) / OTT); }     // ottave e quinte
    m.pista(ottava * 0.415, (t, n) => { if (!fino || fino(m.p)) una(t, 0); return ottava * (n % 2 ? 0.415 : 0.585); });
  }
}

/* ---- effetti ---- */

const EFFETTI = {
  tocco(su, t, k) {
    const m = [69, 74, 76, 81, 74][su.passo++ % 5];
    su.nota(su.fxEco, t, hz(m), 0.18 * k, { dec: 0.22, onda: 'morbida' }); su.nota(su.fxEco, t, hz(m - 12), 0.09 * k, { dec: 0.16 }); su.soffio(su.fx, t, 0.05 * k, { f: 1500, dec: 0.012 });
  },
  passaggio(su, t, k) {
    /* tre secondi di risucchio, poi il botto morbido */
    su.tuffo.gain.setTargetAtTime(0.42, t + 0.3, 0.7); su.tuffo.gain.setTargetAtTime(1, t + 2.85, 0.6);
    su.soffio(su.fx, t, 0.95 * k, { f: 3800, f2: 70, ts: 2.8, q: 1.3, att: 2.3, dur: 2.6, ril: 0.25, pan: -0.6, pan2: 0.4 });
    su.soffio(su.fx, t, 0.8 * k, { f: 2200, f2: 60, ts: 2.8, q: 1.6, att: 2.4, dur: 2.65, ril: 0.25, pan: 0.6, pan2: -0.4 });
    [0, 7, 12, 19, 24].forEach((s, i) => su.nota(su.fx, t, hz(69 + s), 0.075 * k, { onda: 'morbida', scivola: hz(21 + s), ts: 2.8, att: 1.9, dur: 2.65, ril: 0.2, pan: (i - 2) * 0.3, voci: 2, largo: 12 }));
    su.nota(su.fxVicino, t + 2.75, 78, 0.62 * k, { scivola: 36.7, ts: 0.5, att: 0.018, dec: 0.62 });
    su.nota(su.fxVicino, t + 2.75, 147, 0.12 * k, { scivola: 73.4, ts: 0.35, att: 0.012, dec: 0.3 });
    su.soffio(su.fx, t + 2.74, 0.35 * k, { tipo: 'lowpass', f: 420, f2: 70, ts: 1.2, att: 0.02, dec: 0.4 });
  },
  colpo(su, t, k) {
    su.nota(su.fxVicino, t, 150, 0.8 * k, { scivola: 40, ts: 0.16, att: 0.003, dec: 0.28 }); su.nota(su.fx, t, 220, 0.24 * k, { scivola: 73.4, ts: 0.1, dec: 0.16, onda: 'morbida' });
    su.soffio(su.fx, t, 0.7 * k, { tipo: 'lowpass', f: 2600, f2: 180, ts: 0.35, att: 0.002, dec: 0.1 });
  },
  apparizione(su, t, k) {
    /* re, la, re, mi, la: né maggiore né minore, sta bene in ogni mondo */
    [50, 57, 62, 64, 69, 74].forEach((m, i) => su.canto(su.fxCoro, t + i * 0.13, m, 2.6 - i * 0.1, 0.13 * k, { att: 1.3, ril: 2.4, pan: (i % 2 ? 1 : -1) * i * 0.15 }));
    [81, 86, 88].forEach((m, i) => su.nota(su.fxEco, t + 0.9 + i * 0.16, hz(m), 0.045 * k, { att: 0.05, dec: 0.8, pan: i * 0.5 - 0.5 }));
  },
  battito(su, t, k) {
    const c = su.cuore, d = t - c.t; if (d > 0.28 && d < 2.2) c.passo = c.passo ? c.passo + (d - c.passo) * 0.4 : d; c.t = t;
    const s = c.passo ? Math.min(0.27, c.passo * 0.32) : 0.25;           // il secondo tono segue la velocità del cuore
    const b = (q, f, g) => { su.nota(su.fxVicino, q, f * 1.6, g, { scivola: f, ts: 0.06, att: 0.006, dec: 0.085 }); su.nota(su.fxVicino, q, f * 2.6, g * 0.45, { scivola: f * 1.9, ts: 0.05, att: 0.005, dec: 0.045 }); su.soffio(su.fxVicino, q, g * 0.16, { tipo: 'lowpass', f: 320, dec: 0.03 }); };
    b(t, 50, 0.6 * k); b(t + s, 60, 0.39 * k);
  },
  respiro(su, t, k) { su.respira(su.fxVicino, t, 0.55 * k, 3.6); su.ultimoRespiro = t; },
  vetro(su, t, k) {
    su.soffio(su.fx, t, 0.3 * k, { f: 3000, q: 0.7, att: 0.001, dec: 0.045 });
    [74, 81, 86, 88, 93, 98].forEach((m, i) => su.nota(su.fxEco, t + i * caso(0.008, 0.05), hz(m) * caso(0.995, 1.005), 0.14 * k / (1 + i * 0.25), { att: 0.001, dec: caso(0.15, 0.5), pan: caso(-0.8, 0.8) }));
    for (let i = 0; i < 6; i++) su.nota(su.fxEco, t + caso(0.08, 0.55), caso(1500, 3300), 0.032 * k, { att: 0.001, dec: caso(0.04, 0.12), pan: caso(-0.9, 0.9) });
  },
  sub(su, t, k) { su.nota(su.fxVicino, t, 73.4, 0.75 * k, { scivola: 36.7, ts: 1.6, att: 0.05, dec: 0.85 }); su.nota(su.fxVicino, t, 146.8, 0.16 * k, { scivola: 73.4, ts: 1.6, att: 0.05, dec: 0.6 }); },
};

/* ---- i paesaggi. Ognuno costruisce i suoi nodi e restituisce muovi(p, s, ora) ---- */

const LIVELLI = { occhio: 0.76, rumore: 0.98, memoria: 0.55, emozioni: 0.56, sogno: 0.57, io: 0.62, ritorno: 0.56 };

/* bordone di onde ricche dentro un filtro che ondeggia */
function bordone(m, note, { g = 0.12, taglio = 380, q = 2, riv = 0.25, giro = 0.07, ampio = 700 } = {}) {
  const can = m.canale({ g: 1, riv }), f = m.filtro('lowpass', taglio, q, can), l = m.osc('sine', giro, null), lg = m.gain(ampio); l.connect(lg).connect(f.detune);
  note.forEach((n, i) => { for (const k of [-1, 1]) m.osc('corde', hz(n), m.pan(k * 0.55, m.gain(g / (1 + i * 0.35), f)), k * (3 + i)); });
  can.taglio = m.manopola(f.frequency, taglio); return can;
}

const MONDI = {
  /* respiro vicino, bordone umido, il motivo sospeso che non risolve */
  occhio(m, su) {
    const fondo = bordone(m, [38, 45, 50], { g: 0.1, taglio: 330, q: 5, giro: 0.11, ampio: 900 }), vicino = m.canale({ g: 1, riv: 0.12 }), note = m.canale({ g: 1, riv: 0.9, eco: 0.5 });
    m.pista(0.5, (t) => { const d = 4.4 - m.p * 0.8; if (t - (su.ultimoRespiro ?? -9) > 6) su.respira(vicino, t, 0.24, d); return d + 0.3; });
    m.pista(1.6, (t, n) => {
      const i = n % 5, k = 57 + 12 + SOSPESO[i], d = QUANTO[i] * 1.5 + 1;
      su.nota(note, t, hz(k), 0.085, { onda: 'morbida', att: 0.35, dec: 1.5, pan: Math.sin(n * 2.4) * 0.6 });
      if (i !== 1) su.nota(note, t + 0.3, hz(k - 12), 0.06, { att: 0.6, dec: 1.6, pan: -Math.sin(n * 2.4) * 0.6 });
      return d * (1 - m.p * 0.25);
    });
    m.pista(3, (t) => { const f = caso(420, 900); su.nota(note, t, f, 0.035, { scivola: f * 1.9, ts: 0.06, dec: 0.035, pan: caso(-0.8, 0.8) }); return caso(1.2, 4); });   // gocce
    return (p) => { vicino.liv.a(1 - 0.75 * dolce(0.45, 0.9, p)); fondo.taglio.a(300 + 420 * p); fondo.liv.a(1 + 0.25 * p); };
  },

  /* folla di voci finte, avvisi, traffico, tasti. Poi il canto della balena, poi solo un'eco lontana che porta alla memoria */
  rumore(m, su) {
    const tutto = m.canale({ g: 1, riv: 0.16, eco: 0 }), tappo = m.filtro('lowpass', 9000, 0.4, tutto), mt = m.manopola(tappo.frequency, 9000);
    const voci = m.gain(1, tappo), mv = m.manopola(voci.gain, 0.6), suoni = m.gain(1, tappo), profondo = m.canale({ g: 1, riv: 1.1, eco: 0.35 });
    const N = matchMedia('(pointer: coarse)').matches ? 4 : 6;
    for (let k = 0; k < N; k++) {
      const base = [98, 185, 123, 220, 147, 165][k], amp = m.gain(0, m.pan([-0.85, 0.7, -0.35, 0.3, 0.95, -0.6][k], voci));
      const b1 = m.filtro('bandpass', 600, 6, m.gain(1.5, amp)), b2 = m.filtro('bandpass', 1300, 9, m.gain(0.9, amp)), o = m.osc('sawtooth', base, b1); o.connect(b2);
      let frase = 0;
      m.pista(caso(0, 1.2), (t) => {
        if (frase <= 0) { frase = 3 + (Math.random() * 9) | 0; return caso(0.2, 1.6 - lim(m.p, 0, 0.7) * 1.8); }
        frase--; const d = caso(0.09, 0.2), v = VOCALI[scelta('aeiou')];
        b1.frequency.setTargetAtTime(v[0], t, 0.025); b2.frequency.setTargetAtTime(Math.min(2000, v[1]), t, 0.03);
        o.frequency.setTargetAtTime(base * caso(0.92, 1.2) * (frase ? 1 : 0.82), t, 0.04);
        amp.gain.setTargetAtTime(caso(0.16, 0.34), t, 0.014); amp.gain.setTargetAtTime(0.0001, t + d * 0.6, 0.025); return d;
      });
    }
    m.fruscio(su.rosa, m.filtro('lowpass', 210, 0.6, m.gain(0.55, suoni)));                                          // traffico lontano
    m.pista(2, (t) => { const v = Math.random() < 0.5 ? -1 : 1; su.soffio(suoni, t, 0.17, { f: 560, f2: 260, ts: 2.6, q: 0.9, att: 1.1, dur: 1.2, ril: 1.4, pan: -v * 0.9, pan2: v * 0.9 }); return caso(2.5, 6); });
    m.pista(4, (t) => { const pan = caso(-0.8, 0.8); for (const n of [57, 60]) su.nota(suoni, t, hz(n), 0.035, { onda: 'ottoni', att: 0.03, dur: caso(0.2, 0.5), ril: 0.15, pan, taglio: 1100 }); return caso(4, 9); });   // clacson
    /* avvisi: il motivo accelerato, come una suoneria */
    m.pista(0.8, (t) => { const n = 1 + (Math.random() * 5) | 0, da = 5 - n, pan = caso(-0.9, 0.9), su8 = scelta([12, 12, 24]); for (let i = 0; i < n; i++) su.campana(suoni, t + i * 0.1, 57 + su8 + [0, 5, 8, 7, 0][da + i], 0.075, pan, 0.22); return caso(0.5, 2.6 - 1.8 * lim(m.p / 0.65)); });
    m.pista(0.3, (t, n) => { su.soffio(suoni, t, caso(0.05, 0.12), { f: caso(1500, 2700), q: 1.4, att: 0.001, dec: 0.008, pan: 0.35 }); return Math.random() < 0.12 ? caso(0.3, 1) : caso(0.06, 0.17); });   // tasti
    m.pista(0.5, (t, n) => {                                                                                            // ritmo ansioso
      const b = 60 / (126 + 34 * lim(m.p / 0.7)) / 4, k = n % 16;
      if (k % 2 === 0) su.nota(suoni, t, hz([38, 38, 38, 39, 38, 38, 41, 39][k / 2]), 0.2, { onda: 'corde', dec: 0.075, taglio: 420 + 900 * m.p, q: 2 });
      su.soffio(suoni, t, k % 4 ? 0.022 : 0.045, { tipo: 'bandpass', f: 3600, q: 0.8, att: 0.001, dec: 0.014, pan: -0.3 }); return b;
    });
    m.pista(0.1, (t, n) => {                                                                                            // balena
      if (m.p < 0.7) return 0.25;
      const frasi = [[45, 50, 53, 52], [57, 53, 50, 45], [38, 45, 50, 45], [50, 57, 53, 41]], f = frasi[(m.canti = (m.canti ?? -1) + 1) % 4], d = 5.2;
      su.verso(profondo, t, f, d, 0.15, Math.sin(m.canti * 2) * 0.35); su.verso(profondo, t + 1.1, f.map((x) => x + 12), d * 0.8, 0.035, -Math.sin(m.canti * 2) * 0.6);
      return d * 0.8;
    });
    return (p) => {
      const giu = dolce(0.68, 0.74, p), resta = 1 - 0.45 * dolce(0.93, 0.97, p);
      mv.a(0.4 + 0.75 * dolce(0, 0.65, p)); mt.a(9000 * 0.022 ** giu); tutto.liv.a((0.72 + 0.28 * dolce(0, 0.6, p)) * (1 - 0.72 * giu) * resta, 0.15);
      profondo.liv.a(1, 0.15); m.vento = 1 - 0.5 * giu;
    };
  },

  /* ninna nanna in tre quarti su nastro consumato */
  memoria(m, su) {
    const uscita = m.canale({ g: 1, riv: 0.45, eco: 0.12 }), nastro = m.nodo(su.c.createDelay(0.2)); nastro.delayTime.value = 0.05;
    nastro.connect(m.filtro('lowpass', 4600, 0.5, m.filtro('highpass', 95, 0.5, uscita)));
    const lento = m.osc('sine', 0.55, null), gl = m.gain(0.0012, nastro.delayTime), svelto = m.osc('sine', 6.1, null), gs = m.gain(0.00005, nastro.delayTime); lento.connect(gl); svelto.connect(gs);
    const ondeggia = m.manopola(gl.gain, 0.0012), fr = m.gain(0.05, m.secco), soffio = m.manopola(fr.gain, 0.05);
    m.fruscio(su.rosa, m.filtro('highpass', 1300, 0.4, m.filtro('lowpass', 4800, 0.4, fr)));
    m.pista(0.4, (t) => { su.soffio(m.secco, t, caso(0.01, 0.05), { f: caso(900, 2600), q: 1.5, att: 0.001, dec: 0.004, pan: caso(-0.5, 0.5) }); return caso(0.05, 0.9); });
    const cuscino = m.gain(1, nastro);
    m.pista(0.7, (t, n) => {
      const p = m.p, b = 60 / (88 - 20 * p - 26 * dolce(0.85, 1, p)) / 2, passo = n % 12, frase = ((n / 12) | 0) % 4, tardi = () => t + caso(0, 0.012 + 0.03 * p);
      const i = ATTACCO.get(passo), dimentica = 0.45 * dolce(0.5, 0.95, p), acc = ACCORDI[frase];
      if (i !== undefined && (i === 0 || Math.random() > dimentica)) {
        const nota = GIRO[frase][i]; su.carillon(nastro, tardi(), nota + alza(GIRO[frase]) + 12, 0.15, 0.25);
        if (p > 0.35 && Math.random() > dimentica) su.piano(nastro, tardi() + b * 0.5 * dolce(0.5, 0.9, p), nota + alza(GIRO[frase]), 0.1 * dolce(0.35, 0.5, p), -0.35, 9);
      }
      if (passo % 6 === 0) su.piano(nastro, tardi(), acc[0] + (acc[0] < 40 ? 12 : 0), 0.21, -0.2, 7, 1.5);
      else if (passo % 2 === 0 && Math.random() > dimentica) { su.piano(nastro, tardi(), acc[passo % 6 === 2 ? 1 : 2], 0.1, -0.1, 9); su.piano(nastro, tardi(), acc[3], 0.085, 0.05, 9); }
      if (passo === 0) for (const k of [1, 2, 3]) su.archi(cuscino, t, acc[k], b * 11, 0.026, { att: 1.2, ril: 1.8, pan: (k - 2) * 0.7, taglio: 900 });
      return b;
    });
    return (p) => { ondeggia.a(0.0009 + 0.0016 * p, 0.5); soffio.a(0.045 + 0.05 * p, 0.4); m.vento = 0.8; };
  },

  /* quattro stanze sulla stessa pulsazione. Il battito lo dà il mondo: qui solo ciò che gli gira intorno */
  emozioni(m, su) {
    const gioia = m.canale({ g: 0, riv: 0.4, eco: 0.3 }), paura = m.canale({ g: 0, riv: 0.55, eco: 0.1 }), amore = m.canale({ g: 0, riv: 0.6, eco: 0.1 }), rabbia = m.canale({ g: 0, riv: 0.2 });
    /* rabbia: tutto passa da una distorsione, poi si toglie il tagliente */
    const morde = m.nodo(su.c.createWaveShaper()), cv = new Float32Array(1025); for (let i = 0; i < 1025; i++) cv[i] = Math.tanh((i / 512 - 1) * 5) * 0.5; morde.curve = cv; morde.oversample = '2x';
    morde.connect(m.filtro('lowpass', 1900, 0.6, m.filtro('highpass', 55, 0.6, m.gain(0.55, rabbia)))); morde.strato = m;
    /* paura: semitono e tritono, stretti al centro, che tremano */
    const trema = m.gain(0.5, m.filtro('lowpass', 1300, 1, paura)), lt = m.osc('sine', 6.5, null), mt = m.manopola(lt.frequency, 6.5); lt.connect(m.gain(0.35, trema.gain));
    [[50, 0.085], [51, 0.07], [56, 0.055], [74, 0.02], [75, 0.02]].forEach(([n, g], i) => m.osc('corde', hz(n), m.pan((i - 2) * 0.08, m.gain(g, trema)), i * 2 - 4));
    m.osc('corde', hz(38), m.filtro('lowpass', 200, 3, m.gain(0.16, paura)));
    const G = [[0, 38], [0, 45], [1, 35], [2, 43]];
    m.pista(0.3, (t, n) => {
      const p = m.p, sez = p < 0.25 ? 0 : p < 0.5 ? 1 : p < 0.72 ? 2 : 3, cuore = su.cuore, vivo = cuore.passo && t - cuore.t < 2.6;
      let b = vivo ? cuore.passo : 60 / [96, 118, 138, 66][sez]; while (b < 0.38) b *= 2; while (b > 1.05) b /= 2;
      let d = b / 2; const h = n % 16, giro = ((n / 16) | 0) % 4;
      if (vivo) { const fase = (t - cuore.t) / d, e = fase - Math.round(fase); d *= 1 - lim(e, -0.2, 0.2) * 0.8; }          // si riallinea piano al cuore
      const i = ATTACCO.get(h);
      if (sez === 0) {
        const acc = ACCORDI[giro], a = [...acc.slice(1), acc[1] + 12, acc[2] + 12, acc[3] + 12];
        su.pizzico(gioia, t, a[[0, 2, 4, 3, 5, 4, 2, 1][h % 8]] + 12, 0.12, Math.sin(h * 1.3) * 0.6);
        if (h % 8 === 0) su.pizzico(gioia, t, acc[0] < 40 ? acc[0] + 12 : acc[0], 0.26, 0, 0.5);
        if (h === 0) for (const k of [1, 2, 3]) su.archi(gioia, t, acc[k] + 12, d * 15, 0.04, { att: 0.25, ril: 0.9, pan: (k - 2) * 0.8, taglio: 2600 });
        if (i !== undefined) su.campana(gioia, t, GIRO[giro][i] + (giro > 1 ? 12 : 24), 0.1, 0.2, 0.9);
        su.soffio(gioia, t, h % 2 ? 0.035 : 0.018, { f: 4200, q: 0.7, att: 0.012, dec: 0.022, pan: 0.4 });
      } else if (sez === 1) {
        if (i !== undefined) { su.pizzico(paura, t, 45 + PAURA[i], 0.17, 0.06, 0.2); su.pizzico(paura, t + 0.05, 57 + PAURA[i], 0.06, -0.06, 0.15); }
        if (h === 12) su.nota(paura, t, hz(62), 0.05, { onda: 'corde', att: d * 3.5, dur: d * 3.6, ril: 0.08, scivola: hz(63), ts: d * 3.6, taglio: 1500, voci: 3, largo: 22 });
        if (h % 4 === 3) su.tamburo(paura, t, 62, 0.13, 0.08, 0, 0.1);
      } else if (sez === 2) {
        const r = [38, 38, 41, 39][giro];
        if ([0, 3, 6, 8, 10, 11, 14].includes(h)) for (const q of [-1, 1]) for (const z of [0, 7]) su.nota(morde, t, hz(r + z), 0.26, { onda: 'sawtooth', att: 0.005, dur: d * 0.7, ril: 0.12, det: q * 9, pan: q * 0.75, taglio: 900 });   // due chitarre, una per lato
        if (i !== undefined) su.nota(morde, t, hz(57 + [0, 5, 8, 7, 0][i]), 0.2, { onda: 'sawtooth', att: 0.01, dur: QUANTO[i] * d * 1.7, ril: 0.15, voci: 2, largo: 9, taglio: 1800, pan: 0.2 });
        if (h % 2) { su.tamburo(rabbia, t, h % 4 === 1 ? 88 : 110, 0.34, 0.13, h % 4 === 1 ? -0.5 : 0.5, 0.5); su.tamburo(rabbia, t + d / 2, 98, 0.2, 0.1, 0.1, 0.4); }
        if (h % 4 === 2) su.soffio(rabbia, t, 0.3, { f: 1500, q: 0.5, att: 0.002, dec: 0.07 });
      } else {
        const [q, basso] = G[[3, 0, 2, 1][giro]], acc = [[62, 66, 69, 73], [59, 62, 66, 69], [59, 62, 66, 69]][q];             // sol7+, re, si7, la sospeso
        const usa = basso === 45 ? [57, 62, 64, 69] : acc;
        if (h === 0) { su.archi(amore, t, basso, d * 15.5, 0.15, { att: 0.8, ril: 1.5, taglio: 500 }); usa.forEach((k, j) => su.archi(amore, t + j * 0.05, k, d * 15.5, 0.062, { att: 1, ril: 1.8, pan: (j - 1.5) * 0.62, taglio: 1700 })); }
        if (i !== undefined) { const k = 57 + MAGGIORE[i]; su.archi(amore, t, k + 12, QUANTO[i] * d * 2 + 0.1, 0.085, { att: 0.16, ril: 0.7, pan: 0.15, taglio: 2600 }); su.archi(amore, t, k, QUANTO[i] * d * 2 + 0.1, 0.09, { att: 0.2, ril: 0.7, pan: -0.2, taglio: 1300 }); }
        if (h % 4 === 2) su.piano(amore, t, usa[(h >> 2) % 4] + 12, 0.05, 0.35);
      }
      return d;
    });
    return (p) => {
      const s = 0.012; gioia.liv.a(1 - dolce(0.25 - s, 0.25 + s, p), 0.2); paura.liv.a(fra(p, 0.25, 0.5, s) * (0.8 + 0.6 * dolce(0.25, 0.5, p)), 0.25);
      rabbia.liv.a(fra(p, 0.5, 0.72, s), 0.12); amore.liv.a(dolce(0.72 - s, 0.72 + s, p), 0.5); mt.a(5 + 5 * dolce(0.25, 0.5, p)); m.vento = p > 0.25 && p < 0.5 ? 0.5 : 1;
    };
  },

  /* si scende per sempre senza arrivare mai */
  sogno(m, su) {
    const scala = m.canale({ g: 1, riv: 0.5 }), coro = m.canale({ g: 1, riv: 0.8, eco: 0.15 }), bocca = m.bocca(coro, 'u', 5), indietro = m.canale({ g: 1, riv: 0.8, eco: 0.5 }), quieto = bordone(m, [38, 45, 50, 57], { g: 0.075, taglio: 420, q: 1, giro: 0.05, ampio: 400, riv: 0.6 });
    su.shepard(m, m.filtro('lowpass', 1500, 0.4, m.gain(0.075, scala)), -1, 11);
    const zitto = () => m.p > 0.685 && m.p < 0.885;
    const A = [[50, 57, 61, 64, 66], [52, 56, 59, 62, 66], [47, 54, 57, 61, 64], [43, 55, 59, 61, 66]];                      // re lidio: fluttua, non chiede risposta
    m.pista(0.4, (t, n) => {
      if (zitto()) return 0.5;
      const d = 6.4; A[n % 4].forEach((k, i) => su.canto(bocca, t + i * 0.18, k, d - 1.2, 0.07, { att: 2, ril: 2.4, pan: (i - 2) * 0.4 }));
      bocca.dice(scelta('uoa'), 1.2); return d;
    });
    m.pista(1.2, (t, n) => {                                                                                                 // arpeggi al contrario: ogni nota nasce dalla coda
      if (zitto()) return 0.5;
      const a = A[((n / 14) | 0) % 4], k = a[4 - (n % 5)] + (n % 3 ? 12 : 24); su.nota(indietro, t, hz(k), 0.085, { onda: 'morbida', rovescia: true, dur: 0.62, pan: Math.sin(n * 1.7) * 0.8 }); return 0.46;
    });
    m.pista(3.5, (t, n) => { if (zitto()) return 0.5; const i = 4 - (n % 5); su.canto(bocca, t, 57 + MAGGIORE[i] + 12, 1.5, 0.055, { rovescia: true, pan: 0.3 }); return n % 5 === 4 ? 4.5 : 1.7; });   // motivo a ritroso
    return (p) => { const k = 1 - fra(p, 0.7, 0.88, 0.015), kk = p > 0.88 ? 1 + 0.25 * dolce(0.9, 1, p) : 0.8 + 0.2 * dolce(0, 0.5, p); scala.liv.a(k * kk, 0.35); coro.liv.a(k, 0.4); indietro.liv.a(k, 0.3); quieto.liv.a(0.5 + 0.35 * (1 - k), 0.5); m.vento = 0.15 + 0.75 * k; };
  },

  /* una voce sola che scopre di essere tante */
  io(m, su) {
    const FRASI = [[57, 62, 65, 64, 57], [62, 65, 69, 67, 62], [69, 72, 70, 69, 65], [64, 67, 65, 64, 62]];                   // si possono cantare tutte insieme
    const sala = m.canale({ g: 1, riv: 0.75, eco: 0.12 }), puro = m.canale({ g: 0, riv: 0.6 }), fondo = bordone(m, [38, 45], { g: 0.05, taglio: 260, q: 1, riv: 0.4 });
    const l = m.osc('sine', 0.09, null), gp = m.gain(0.5, puro); l.connect(m.gain(0.15, gp.gain)); m.osc('sine', 440, m.gain(1, gp)); m.osc('sine', 293.66, m.gain(0.35, gp));
    const T = 60 / 70, N = 6, voci = [];
    for (let k = 0; k < N; k++) {
      const amp = m.gain(0, m.pan([0, -0.6, 0.6, -0.3, 0.9, -0.9][k], sala)), b = m.bocca(amp, 'a', 3.4, 0.45), o = m.osc('sawtooth', 220, b, [0, 5, -6, 8, -4, 3][k]);
      const v = m.osc('sine', caso(4.6, 5.5), null), gv = m.gain(0, o.detune); v.connect(gv);
      const fiato = m.gain(0.03, b); m.fruscio(su.bianco, fiato); voci.push({ amp, b, o, gv, ott: [0, 0, -12, 0, -12, 0][k] });
    }
    const quante = (p) => p < 0.56 ? 1 + Math.floor(lim((p - 0.07) / 0.075 + 1, 0, 5)) : p < 0.79 ? 0 : p < 0.93 ? N : 1;
    m.pista(0.8, (t, n) => {
      const h = n % 16, i = ATTACCO.get(h), giro = (n / 16) | 0, q = quante(m.p);
      if (i === undefined) { if (h === 12) for (const v of voci) v.amp.gain.setTargetAtTime(0, t + T * 0.3, 0.16); return T / 2; }
      for (let k = 0; k < q; k++) {
        const v = voci[k], unite = m.p > 0.79, f = FRASI[unite ? 0 : (giro + 4 * N - k) % 4], q1 = t + (k ? caso(0, 0.05) : 0), dur = QUANTO[i] * T;
        v.o.frequency.setTargetAtTime(hz(f[i] + v.ott), q1, i ? 0.045 : 0.012); v.b.dice('auoea'[(i + k + giro) % 5], 0.12);
        const g = (k ? 0.2 : 0.3) * (q > 3 ? 0.82 : 1) * Math.min(1.1, (300 / hz(f[i] + v.ott)) ** 0.7) * [0.85, 0.8, 1, 0.9, 0.95][i]; v.amp.gain.setTargetAtTime(g, q1, 0.09);
        v.gv.gain.setTargetAtTime(2, q1, 0.05); v.gv.gain.setTargetAtTime(dur > 1 ? 24 : 9, q1 + dur * 0.3, 0.3);                // il vibrato arriva dopo
      }
      for (let k = q; k < N; k++) voci[k].amp.gain.setTargetAtTime(0, t, 0.2);
      return T / 2;
    });
    return (p) => { const vuoto = fra(p, 0.56, 0.8, 0.012); sala.liv.a(1 - vuoto, 0.35); puro.liv.a(0.07 * vuoto, 0.9); fondo.liv.a((0.6 + 0.6 * p) * (1 - 0.92 * vuoto), 0.5); m.vento = 1 - 0.92 * vuoto; };
  },

  /* quasi niente, poi tutto, poi la melodia intera */
  ritorno(m, su) {
    const buio = m.canale({ g: 1, riv: 0.9 }), pieno = m.canale({ g: 0, riv: 0.4, eco: 0.1 }), scala = m.canale({ g: 0, riv: 0.4 }), sereno = m.canale({ g: 0, riv: 0.6, eco: 0.14 });
    const coroP = m.bocca(pieno, 'a', 5), coroS = m.bocca(sereno, 'o', 4.5), botto = m.canale({ g: 1, riv: 0.6 });
    m.osc('sine', hz(38), m.gain(0.035, buio)); m.osc('sine', hz(45), m.gain(0.014, buio));
    m.pista(2, (t, n) => { if (m.p > 0.2) return 0.5; su.nota(buio, t, hz(69 + SOSPESO[n % 5]), 0.02, { att: 0.5, dec: 1.4, pan: Math.sin(n * 2) * 0.5 }); return 3.4; });
    let salita = false;
    /* tutti i temi insieme */
    m.pista(0.1, (t, n) => {
      const p = m.p; if (p < 0.22 || p > 0.63) { m.zero = n + 1; return 0.1; }
      const h0 = n - (m.zero ?? 0), h = h0 % 16, giro = ((h0 / 16) | 0) % 4, acc = ACCORDI[giro], d = 60 / 104 / 2, i = ATTACCO.get(h), cresce = 0.75 + 0.25 * dolce(0.22, 0.58, p);
      const a = [...acc.slice(1), acc[1] + 12, acc[2] + 12, acc[3] + 12];
      su.pizzico(pieno, t, a[[0, 2, 4, 3, 5, 4, 2, 1][h % 8]] + 12, 0.07 * cresce, Math.sin(h) * 0.7);                                     // gioia
      if (h % 2 === 0) su.pizzico(pieno, t, acc[0] < 40 ? acc[0] + 12 : acc[0], 0.15, -0.1, 0.2);
      if (h === 0) { su.archi(pieno, t, acc[0], d * 15.5, 0.13, { att: 0.15, ril: 0.7, taglio: 600 }); for (const k of [1, 2, 3]) { su.archi(pieno, t, acc[k], d * 15.5, 0.055, { att: 0.2, ril: 0.8, pan: (k - 2) * 0.8, taglio: 2200 }); su.canto(coroP, t, acc[k] + 12, d * 15, 0.05, { att: 0.3, ril: 0.8, pan: (2 - k) * 0.7 }); } }
      if (i !== undefined) { const k = GIRO[giro][i], dur = QUANTO[i] * d * 1.9; su.ottoni(pieno, t, k, dur, 0.085, -0.15); su.archi(pieno, t, k + 12, dur, 0.06, { att: 0.06, ril: 0.4, pan: 0.2, taglio: 3000 }); su.carillon(pieno, t + d * 0.5, k + alza(GIRO[giro]) + 12, 0.05, 0.5); }
      if (h % 8 === 0) su.tamburo(botto, t, 55, 0.36, 0.26, 0, 0.3); if (h === 6 || h >= 13) su.tamburo(botto, t, 82, 0.17, 0.16, h % 2 ? 0.4 : -0.4, 0.3);
      return d;
    });
    /* il motivo intero, in re maggiore, per sempre */
    const FINALE = [{ mel: GIRO[0], a: [38, 57, 62, 66], b: [47, 57, 62, 66] }, { mel: GIRO[2], a: [43, 59, 62, 66], b: [42, 57, 62, 69] }, { mel: [59, 64, 67, 66, 64], a: [40, 59, 62, 67], b: [45, 57, 62, 64] }, { mel: [69, 74, 78, 76, 74], a: [43, 59, 62, 69], b: [38, 57, 62, 66] }];
    m.pista(0.2, (t, n) => {
      if (m.p < 0.62) { m.inizio = n + 1; return 0.1; }
      const h0 = n - (m.inizio ?? 0), h = h0 % 16, tot = (h0 / 16) | 0, F = FINALE[tot % 4], d = 60 / 63 / 2, i = ATTACCO.get(h), veste = ((tot / 4) | 0) % 3, acc = h < 8 ? F.a : F.b;   // a ogni giro cambia veste
      if (h % 8 === 0) { su.archi(sereno, t, acc[0], d * 8, 0.14, { att: 0.5, ril: 1.4, taglio: 480 }); for (const k of [1, 2, 3]) { su.archi(sereno, t, acc[k], d * 7.8, 0.05, { att: 0.7, ril: 1.6, pan: (k - 2) * 0.85, taglio: 1600 }); su.canto(coroS, t, acc[k], d * 7.6, 0.045, { att: 0.9, ril: 1.6, pan: (2 - k) * 0.6 }); } }
      if (i !== undefined) {
        const k = F.mel[i], dur = QUANTO[i] * d * 2; su.piano(sereno, t, k + alza(F.mel), 0.13, 0.1, 0, 1.6);
        if (veste !== 1) su.archi(sereno, t, k, dur + 0.1, 0.09, { att: 0.14, ril: 0.8, pan: -0.15, taglio: 2000 }); if (veste !== 0) su.canto(coroS, t, k, dur + 0.1, 0.1, { att: 0.16, ril: 0.8, pan: 0.15 });
        if (veste === 2 || tot < 4) su.carillon(sereno, t + 0.02, k + alza(F.mel) + 12, 0.035, 0.45);
      } else if (h % 2 === 0 || h > 12) su.piano(sereno, t, acc[1 + ((h >> 1) % 3)] + 12, caso(0.035, 0.055), -0.4, 0, 1.3);
      return d;
    });
    const esplode = (t) => {
      su.nota(botto, t, 110, 0.62, { scivola: 36.7, ts: 0.6, att: 0.004, dec: 0.95 }); su.soffio(botto, t, 0.42, { tipo: 'lowpass', f: 5200, f2: 260, ts: 2.6, att: 0.004, dec: 0.7 }); su.soffio(botto, t, 0.12, { f: 3300, q: 0.5, att: 0.01, dec: 0.9, pan: 0.3 });
      [38, 45, 50, 57, 62, 66, 69, 74].forEach((k, i) => { su.ottoni(botto, t + i * 0.008, k, 1.6, 0.075, (i % 2 ? 1 : -1) * i * 0.11); if (i > 2) su.canto(coroP, t, k, 2.6, 0.075, { att: 0.12, ril: 1.8, pan: (i % 2 ? -1 : 1) * i * 0.1 }); });
      m.zero = 0;
    };
    return (p, s, ora) => {
      if (p >= 0.22 && m.prima < 0.22 && !m.salto) esplode(ora + 0.03);
      if (!salita && p > 0.2 && p < 0.62) { salita = true; su.shepard(m, m.filtro('lowpass', 1900, 0.4, m.gain(0.07, scala)), 1, 7, (x) => x < 0.63); }
      const su1 = fra(p, 0.22, 0.62, 0.006), poi = dolce(0.615, 0.635, p);
      buio.liv.a(p < 0.22 ? 0.9 + p * 2.5 : 0.25, 0.4); pieno.liv.a(su1 * 1.28, su1 > 0.5 ? 0.04 : 0.6); scala.liv.a(su1 * (0.7 + 0.6 * dolce(0.25, 0.6, p)), 0.5); sereno.liv.a(poi, 0.3); m.vento = p < 0.215 ? 0.12 : 1 - 0.55 * poi;
    };
  },
};

/* canto di balena: un solo respiro che scivola di nota in nota */
Suono.prototype.verso = function (dest, t, note, dur, g, pan) {
  const c = this.c, o = c.createOscillator(), a = c.createGain(), n = c.createStereoPanner(), b = c.createBiquadFilter(), passo = dur / note.length; this.onda(o, 'balena');
  b.type = 'lowpass'; b.frequency.setValueAtTime(260, t); b.frequency.linearRampToValueAtTime(1100, t + dur * 0.5); b.frequency.linearRampToValueAtTime(240, t + dur); n.pan.value = pan;
  o.frequency.setValueAtTime(hz(note[0]) * 0.94, t); note.forEach((k, i) => o.frequency.setTargetAtTime(hz(k), t + i * passo, passo * 0.24)); o.frequency.setTargetAtTime(hz(note[3]) * 0.9, t + dur * 0.93, 0.2);
  a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + dur * 0.25); a.gain.linearRampToValueAtTime(g * 0.75, t + dur * 0.7); a.gain.linearRampToValueAtTime(0, t + dur);
  this.vibrato.connect(o.detune); o.connect(b).connect(a).connect(n).connect(dest); o.start(t); o.stop(t + dur + 0.05); this.chiudi([o], [b, a, n], dest, true);
};

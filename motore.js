/*
  Il motore della discesa. Fa cadere chi visita da un mondo all'altro,
  registra lo sguardo, applica gli effetti e mostra scritte e domande.
  Il contratto con i mondi è descritto in CONTRATTO.md.
*/
import * as THREE from './lib/three.module.js';
import { Effetti } from './effetti.js';

export const ORDINE = ['occhio', 'rumore', 'memoria', 'emozioni', 'sogno', 'io', 'ritorno'];
const NOMI = { occhio: 'Lo sguardo', rumore: 'Il rumore', memoria: 'La memoria', emozioni: 'Le emozioni', sogno: 'Il sogno', io: 'Io', ritorno: 'Il fondo' };
const PASSAGGIO = 3.2;      // secondi di passaggio fra due mondi
const $ = (id) => document.getElementById(id);
const parametri = new URLSearchParams(location.search);
const PROVA = parametri.has('prova');
const attendi = (s) => new Promise((r) => setTimeout(r, s * 1000));
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

const renderer = new THREE.WebGLRenderer({ canvas: $('tela'), antialias: false, powerPreference: 'high-performance', stencil: false });
renderer.toneMapping = THREE.NoToneMapping;
renderer.autoClear = true;
const effetti = new Effetti(renderer);

const stato = {
  t: 0, dt: 0, tempo: 0, p: 0, vel: 0,
  mouse: { x: 0, y: 0 }, mouseVero: { x: 0, y: 0 }, mossa: 0,
  premuto: false, colpo: false, calma: matchMedia('(prefers-reduced-motion: reduce)').matches,
  w: 1, h: 1, rapporto: 1, telefono: matchMedia('(pointer: coarse)').matches,
  memoria: { sguardo: [], esiti: {} },
  post: {},
};

const caldo = effetti.bersaglio(32, 18, true);
const mondi = new Map();     // id -> istanza pronta
const caricamenti = new Map(), tentativi = new Map();
let attuale = null, prossimo = null, passaggio = 0, partito = false, fermo = 0, salto = 0, rotella = 0;
let scala = PROVA && parametri.has('scala') ? +parametri.get('scala') : stato.telefono ? 0.6 : 0.75;
/* i mondi si disegnano a `scala`, gli effetti a `piena`: la prima cambia senza ricreare niente */
let piena = scala, larghezza = -1;
let suono = null, fps = 60, ritmo = 60, primaDelPassaggio = 0;

/* ---- mondi ---- */

function carica(id) {
  if (!id) return null;
  if (!caricamenti.has(id)) caricamenti.set(id, (async () => {
    /* dopo un errore di rete l'indirizzo cambia: alcuni browser ricordano il fallimento */
    const volte = tentativi.get(id) ?? 0;
    const m = (await import(`./mondi/${id}.js${volte ? `?r=${volte}` : ''}`)).default;
    const i = await m.crea({ THREE, motore, stato });
    i.id = id; i.durata = m.durata; i.eventi ??= []; i.fatti = new Set();
    i.ridimensiona?.(stato.w, stato.h);
    /* si compila per il bersaglio vero (lineare), altrimenti il primo fotogramma scatta */
    const corrente = renderer.getRenderTarget(); renderer.setRenderTarget(effetti.A);
    const pronti = renderer.compileAsync(i.scena, i.camera); renderer.setRenderTarget(corrente);
    await pronti.catch(() => {});
    scalda(i);
    mondi.set(id, i);
    return i;
  })().catch((e) => { caricamenti.delete(id); tentativi.set(id, (tentativi.get(id) ?? 0) + 1); throw e; }));
  return caricamenti.get(id);
}

/* Disegna una volta tutto, anche ciò che è nascosto: così geometrie e texture
   sono già sulla scheda grafica e il primo ingresso non si blocca. */
function scalda(i) {
  const prima = [], corrente = renderer.getRenderTarget();
  i.scena.traverse((o) => { prima.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; });
  renderer.setRenderTarget(caldo); renderer.render(i.scena, i.camera); renderer.setRenderTarget(corrente);
  for (const [o, v, f] of prima) { o.visible = v; o.frustumCulled = f; }
}

function libera(id) {
  const i = mondi.get(id); if (!i) return;
  mondi.delete(id); caricamenti.delete(id); smonta(i);
}
function smonta(i) {
  i.distruggi?.();
  i.scena.traverse((o) => { o.geometry?.dispose(); [].concat(o.material ?? []).forEach((m) => { for (const k in m) m[k]?.isTexture && m[k].dispose(); m.dispose(); }); });
}

/* prepara un mondo in anticipo; se non riesce, il giro riprova quando serve */
const prepara = (id) => { if (id) carica(id).catch((e) => console.warn('mondo non caricato', id, e)); };

const dopo = (id) => ORDINE[ORDINE.indexOf(id) + 1] ?? null;

function entra(i, p = 0) {
  if (attuale && attuale !== i) { if (!attuale.uscito) attuale.esci?.(); const v = attuale.id; setTimeout(() => attuale?.id !== v && prossimo?.id !== v && libera(v), 400); }
  attuale = i; prossimo = null; passaggio = 0;
  if (i.t === undefined) i.t = 0;
  if (p > 0) { i.p = p; i.eventi.forEach((e, k) => { if (e.p < p) i.fatti.add(k); }); }
  document.querySelectorAll('#strati button').forEach((b) => b.setAttribute('aria-current', b.dataset.id === i.id));
  if (!PROVA || parametri.has('tutto')) prepara(dopo(i.id));   // prepara il mondo seguente
}

let richiesta = 0;
async function vai(id, p = 0) {
  const mia = ++richiesta;
  pulisci();
  if (PROVA && attuale?.id === id) { fermo = 0; attuale.p = p; attuale.fatti.clear(); attuale.eventi.forEach((e, k) => { if (e.p < p) attuale.fatti.add(k); }); return; }
  /* tornando in un mondo già visto lo si ricrea da capo */
  const vecchio = mondi.get(id), usato = vecchio && (vecchio === attuale || vecchio === prossimo || vecchio.t);
  if (usato) { mondi.delete(id); caricamenti.delete(id); }
  let i; try { i = await carica(id); } catch (e) { console.warn('mondo non caricato', id, e); return; }
  if (mia !== richiesta) return;
  /* prima esce chi c'era, poi si azzerano le soste, poi entra il nuovo */
  for (const x of new Set([attuale, prossimo])) if (x && x !== i) { x.esci?.(); x.uscito = true; }
  pulisci(); fermo = 0;
  const altro = prossimo && prossimo !== i ? prossimo.id : null;
  ridim(i); i.p = p; i.t = 0; i.entra?.(stato);
  entra(i, p);
  if (altro && altro !== id && altro !== dopo(id)) libera(altro);
  if (usato) setTimeout(() => smonta(vecchio), 400);
  suono?.mondo(id);
}

/* ---- ciò che i mondi possono chiedere ---- */

function pulisci() { $('scritte').replaceChildren(); $('domanda').hidden = true; $('domanda').dispatchEvent(new Event('annulla')); }

const motore = {
  /* scritta a schermo: dove = centro | alto | basso; dura in secondi */
  scrivi(testo, { dove = 'centro', dura = 4, piccola = false } = {}) {
    const e = document.createElement('p');
    e.className = `scritta ${dove}${piccola ? ' piccola' : ''}`; e.textContent = testo;
    $('scritte').querySelectorAll(`.${dove}`).forEach((v) => v.remove());
    $('scritte').append(e);
    return attendi(dura).then(() => { e.classList.add('via'); return attendi(0.7); }).then(() => e.remove());
  },
  /* domanda con bottoni: ferma la caduta e restituisce l'indice scelto
     (o l'elenco degli indici con molte = true) */
  chiedi(testo, opzioni, { molte = false, conferma = 'Fatto' } = {}) {
    const d = $('domanda'); fermo++;
    d.replaceChildren(); d.hidden = false; d.setAttribute('aria-label', testo);
    const p = document.createElement('p'); p.textContent = testo;
    const g = document.createElement('div'); d.append(p, g);
    return new Promise((ok) => {
      const fine = (v) => { d.hidden = true; fermo = Math.max(0, fermo - 1); d.removeEventListener('annulla', annulla); ok(v); };
      const annulla = () => fine(null);
      d.addEventListener('annulla', annulla);
      const scelti = new Set();
      opzioni.forEach((o, i) => {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = o;
        if (molte) b.setAttribute('aria-pressed', false);
        b.onclick = () => { suono?.effetto('tocco'); if (!molte) return fine(i); scelti.has(i) ? scelti.delete(i) : scelti.add(i); b.setAttribute('aria-pressed', scelti.has(i)); };
        g.append(b);
      });
      if (molte) { const g2 = document.createElement('div'); const b = document.createElement('button'); b.type = 'button'; b.textContent = conferma; b.onclick = () => fine([...scelti].sort((a, b2) => a - b2)); g2.append(b); d.append(g2); }
      g.firstChild.focus({ focusVisible: false });
    });
  },
  /* sospende e riprende l'avanzamento di p (t continua) */
  ferma() { fermo++; }, riprendi() { fermo = Math.max(0, fermo - 1); },
  attendi,
  effetto(nome, forza = 1) { suono?.effetto(nome, forza); },
  ricomincia() { location.reload(); },
  renderer,
};

/* ---- gesti ---- */

const tasti = new Set();
let spazio = false;   // spazio premuto per cadere: al rilascio non deve rispondere a una domanda appena comparsa
function punta(e) { stato.mouseVero.x = (e.clientX / innerWidth) * 2 - 1; stato.mouseVero.y = 1 - (e.clientY / innerHeight) * 2; }
addEventListener('pointermove', punta);
$('tela').addEventListener('pointerdown', (e) => { punta(e); premi(true); });
addEventListener('pointerup', () => premi(false)); addEventListener('pointercancel', () => premi(false));
addEventListener('blur', () => { tasti.clear(); spazio = false; premi(false); });
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('wheel', (e) => { if (partito) rotella = lim(rotella + Math.abs(e.deltaY) / 500, 0, 1); }, { passive: true });
addEventListener('keydown', (e) => {
  if (spazio && e.key === ' ') { e.preventDefault(); return; }
  if (e.target.closest?.('button') && (e.key === ' ' || e.key === 'Enter')) return;
  if (e.key.startsWith('Arrow')) { tasti.add(e.key); e.preventDefault(); }
  if (e.key === ' ' && !e.repeat) { e.preventDefault(); spazio = true; premi(true); }
});
addEventListener('keyup', (e) => { tasti.delete(e.key); if (e.key === ' ') { if (spazio) e.preventDefault(); spazio = false; premi(false); } });

function premi(si) {
  if (si && !stato.premuto) { stato.colpo = true; parti(); }
  stato.premuto = si;
}

async function parti() {
  if (partito || document.body.classList.contains('attesa')) return; partito = true;
  $('soglia').classList.add('via'); setTimeout(() => { $('soglia').hidden = true; }, 1200);
  $('audio').hidden = false;
  try {
    const { Suono } = await import('./suono.js');
    suono = new Suono(); await suono.avvia(); suono.mondo(attuale?.id ?? 'occhio');
  } catch (e) { console.warn('suono non disponibile', e); $('audio').hidden = true; }
}

const scriviAudio = () => { $('audio').textContent = suono?.muto ? 'Accendi il suono' : 'Spegni il suono'; };
$('audio').addEventListener('click', () => { suono?.silenzia(!suono.muto); scriviAudio(); }); scriviAudio();
const calma = (si) => { stato.calma = si; document.body.classList.toggle('calma', si); $('calma').setAttribute('aria-pressed', si); };
$('calma').addEventListener('click', () => calma(!stato.calma)); calma(stato.calma);

for (const id of ORDINE) {
  const b = document.createElement('button'), s = document.createElement('span');
  b.type = 'button'; b.dataset.id = id; b.setAttribute('aria-label', NOMI[id]); s.textContent = NOMI[id]; b.append(s);
  b.onclick = () => { parti(); vai(id); b.blur(); }; $('strati').append(b);
}

/* ---- misura ---- */

function misura() {
  stato.w = innerWidth; stato.h = innerHeight; stato.rapporto = stato.w / stato.h;
  const d = Math.min(devicePixelRatio || 1, 1.5);
  renderer.setPixelRatio(1); renderer.setSize(Math.round(stato.w * d), Math.round(stato.h * d), false);
  misuraEffetti(d);
  for (const i of mondi.values()) ridim(i);
}
function misuraEffetti(d = Math.min(devicePixelRatio || 1, 1.5)) { effetti.misura(Math.round(stato.w * d * piena), Math.round(stato.h * d * piena)); }
function ridim(i) { i.camera.aspect = stato.rapporto; i.camera.updateProjectionMatrix(); i.ridimensiona?.(stato.w, stato.h); }
addEventListener('resize', misura);

/* ---- giro ---- */

let prima = 0, lenti = 0, veloci = 0, ultimoSguardo = 0, riprova = 0;
const MINIMA = 0.36, tetti = new Map();     // mondo -> risoluzione che regge: dopo un calo non si risale, sennò va su e giù

function aggiornaMondo(i, dt) {
  i.t += dt; stato.t = i.t; stato.p = i.p ?? 0; stato.post = {};
  i.aggiorna(stato);
  return stato.post;
}

function giro(ora) {
  requestAnimationFrame(giro);
  const vero = (ora - prima) / 1000; prima = ora;
  if (!attuale || vero <= 0) return;
  const dt = Math.min(0.05, vero); fps += (1 / vero - fps) * 0.05;
  stato.dt = dt; stato.tempo += dt;

  /* risoluzione adattiva: si abbassa se il dispositivo fatica */
  if (!parametri.has('scala') && vero < 0.4 && (!fermo || attuale.adattabile) && (!prossimo || passaggio > 0.1)) {   // mai durante gli esperimenti: si vedrebbe uno scatto (sogno e io si fermano, ma lì tutto si muove)
    ritmo += (1 / vero - ritmo) * 0.15;
    if (vero > 0.024) { lenti++; veloci = 0; } else { veloci++; lenti = Math.max(0, lenti - 0.5); }
    if (lenti > 14) {
      lenti = 0;
      if (scala > MINIMA) { scala = Math.max(MINIMA, scala * lim(Math.sqrt(ritmo / 60), 0.6, 0.92)); if (!prossimo) tetti.set(attuale.id, scala); }   // un calo solo, in proporzione
      else if (piena > 0.5 && !prossimo) { piena = 0.5; misuraEffetti(); }   // ultima risorsa: anche gli effetti
    }
    const tetto = Math.min(0.95, tetti.get(attuale.id) ?? 1, stato.telefono ? 0.6 : 1);
    if (veloci > 300 && scala < tetto && !prossimo) { veloci = 0; scala = Math.min(tetto, scala * 1.12); if (scala > piena && piena > 0.5) { piena = scala; misuraEffetti(); } }
  }

  /* sguardo */
  if (tasti.has('ArrowLeft')) stato.mouseVero.x -= dt * 1.4; if (tasti.has('ArrowRight')) stato.mouseVero.x += dt * 1.4;
  if (tasti.has('ArrowUp')) stato.mouseVero.y += dt * 1.4; if (tasti.has('ArrowDown')) stato.mouseVero.y -= dt * 1.4;
  stato.mouseVero.x = lim(stato.mouseVero.x, -1, 1); stato.mouseVero.y = lim(stato.mouseVero.y, -1, 1);
  const k = 1 - Math.exp(-dt * 5), mx = stato.mouse.x, my = stato.mouse.y;
  stato.mouse.x += (stato.mouseVero.x - mx) * k; stato.mouse.y += (stato.mouseVero.y - my) * k;
  stato.mossa += (Math.min(1, Math.hypot(stato.mouse.x - mx, stato.mouse.y - my) / dt / 2) - stato.mossa) * k;
  if (stato.tempo - ultimoSguardo > 0.1 && partito) {
    ultimoSguardo = stato.tempo;
    const g = stato.memoria.sguardo; g.push([stato.mouse.x, stato.mouse.y, attuale.id]);
    if (g.length > 6000) g.shift();
  }

  /* caduta: da sola è lenta, tenendo premuto accelera */
  rotella *= Math.exp(-dt * 1.5);
  const spinta = !partito ? 0 : fermo ? 0 : Math.max(stato.premuto ? 1 : 0.22, rotella);
  /* con meno movimento si cade più piano, anche premendo */
  stato.vel += ((stato.calma ? Math.min(spinta, 0.5) : spinta) - stato.vel) * (1 - Math.exp(-dt * 2.2));
  const passo = partito && !fermo ? (0.75 + 1.75 * lim((stato.vel - 0.22) / 0.78)) * dt : 0;
  if (!PROVA || !salto) attuale.p = lim((attuale.p ?? 0) + passo / attuale.durata);
  /* solo dove serve e solo se cambia: sulla radice farebbe ricalcolare lo stile di tutta la pagina */
  const largo = Math.round(70 + stato.vel * 75);
  if (largo !== larghezza) { larghezza = largo; $('scritte').style.setProperty('--largo', largo); }

  attuale.eventi.forEach((e, n) => { if (!attuale.fatti.has(n) && attuale.p >= e.p) { attuale.fatti.add(n); e.fa(stato); } });

  const postA = aggiornaMondo(attuale, dt);

  /* passaggio: il mondo nuovo si apre come una pupilla */
  if (!prossimo && attuale.p >= 1 && !fermo && dopo(attuale.id) && mondi.has(dopo(attuale.id))) {
    $('scritte').querySelectorAll('.scritta').forEach((e) => { e.classList.add('via'); setTimeout(() => e.remove(), 700); });
    prossimo = mondi.get(dopo(attuale.id)); prossimo.p = 0; prossimo.t = 0; ridim(prossimo);
    prossimo.entra?.(stato); passaggio = 0; primaDelPassaggio = scala; suono?.mondo(prossimo.id); suono?.effetto('passaggio');
  }
  /* il mondo seguente manca ancora (rete caduta): si riprova ogni due secondi */
  if (!prossimo && attuale.p >= 1 && !fermo && dopo(attuale.id) && !caricamenti.has(dopo(attuale.id)) && stato.tempo > riprova && (!PROVA || parametri.has('tutto'))) { riprova = stato.tempo + 2; prepara(dopo(attuale.id)); }
  let postB = null;
  if (prossimo) { passaggio += dt / PASSAGGIO; postB = aggiornaMondo(prossimo, dt); }

  /* nel passaggio si disegnano due mondi: per quel momento, nel pieno del moto, la risoluzione cala un poco */
  const quota = Math.min(1, scala / piena) * (prossimo ? 1 - 0.25 * Math.sin(Math.PI * lim(passaggio)) : 1);
  effetti.disegna({ a: attuale, b: prossimo, k: lim(passaggio), postA, postB, stato, quota });
  suono?.aggiorna({ ...stato, p: (prossimo ?? attuale).p, t: (prossimo ?? attuale).t, mondo: (prossimo ?? attuale).id });
  stato.colpo = false;
  if (passaggio >= 1) { const n = prossimo; if (!parametri.has('scala')) scala = Math.min(tetti.get(n.id) ?? 1, Math.max(scala, primaDelPassaggio)); lenti = veloci = 0; entra(n); }
}

/* ---- avvio ---- */

misura();
if (PROVA) {
  partito = true; $('soglia').hidden = true;
  window.__prova = {
    vai: async (id, p) => { salto = 1; await vai(id, p); }, sciolto: () => { salto = 0; },
    info: () => ({ fps: +fps.toFixed(1), scala: +scala.toFixed(2), mondo: attuale?.id, p: attuale?.p, prossimo: prossimo?.id ?? null }),
    stato, motore, azzeraFps: () => { fps = 60; },
  };
}
/* Tutti i mondi si preparano prima di cominciare; sul telefono, per non
   occupare troppa memoria, solo i primi due e gli altri strada facendo. */
const daPreparare = PROVA && !parametri.has('tutto') ? [parametri.get('mondo') || 'occhio'] : stato.telefono ? ORDINE.slice(0, 2) : ORDINE;
const inizio = performance.now();
import('./suono.js').then((m) => m.prepara()).catch(() => {});     // le materie del suono, in un worker
for (const [n, id] of daPreparare.entries()) {
  $('carica').style.setProperty('--fatto', (n + 0.3) / daPreparare.length);
  await attendi(0.03);
  try { await carica(id); } catch (e) { caricamenti.delete(id); console.error('mondo non caricato', id, e); }
}
$('carica').style.setProperty('--fatto', 1);
const primo = await carica(PROVA && parametri.get('mondo') || 'occhio');
const daP = PROVA ? lim(+parametri.get('p') || 0) : 0;   // ?prova&mondo=sogno&p=0.66 parte da lì
ridim(primo); primo.p = daP; primo.t = 0; primo.entra?.(stato); entra(primo, daP);
document.body.classList.remove('attesa');
if (PROVA) { __prova.attesa = Math.round(performance.now() - inizio); __prova.pronto = true; }
requestAnimationFrame(giro);

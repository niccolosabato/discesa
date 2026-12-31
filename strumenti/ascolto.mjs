/* Registra il suono di un mondo senza doverlo guardare, più veloce del vero: un wav, i livelli e lo spettro.
   node strumenti/ascolto.mjs <mondo> [--premi da,a] [--dopo mondo] [--da p] [--fermo p,secondi]
   --premi: secondi in cui si tiene premuto. --dopo: aggiunge il passaggio al mondo seguente. --fermo: sosta, come durante una domanda.
   Serve ffmpeg e il server acceso. Salva in $FOTO/<mondo>.wav e .png */
import { spawn, spawnSync } from 'node:child_process';
import { writeFileSync, readFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
const BASE = `${tmpdir()}/discesa-prove`, FOTO = process.env.FOTO ?? `${BASE}/suoni`; mkdirSync(FOTO, { recursive: true }); mkdirSync(BASE, { recursive: true });
const a = process.argv.slice(2), opz = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, mondo = a[0];
const testo = (m) => readFileSync(new URL(`../mondi/${m}.js`, import.meta.url), 'utf8');
/* durata ed effetti a soglia si leggono dal mondo stesso */
function copione(m) {
  const t = testo(m), costanti = Object.fromEntries([...t.matchAll(/\b([A-Z]{3,}) = (0?\.\d+)/g)].map((x) => [x[1], +x[2]])), eventi = [];
  for (const r of t.split(/\n|(?=\{ p: )/)) { const p = r.match(/\{ p: ([\w.]+)/); const serie = r.match(/p: ([\d.]+) \+ [iq] \* ([\d. /]+)/), passo = serie ? serie[2].split('/').reduce((x, y) => x / y) : 0; if (serie) { const quante = r.includes('+ q *') ? 10 : 6; for (let i = 0; i < quante; i++) eventi.push([+serie[1] + i * passo, quante === 10 ? (i % 3 ? 'tocco' : 'vetro') : 'passaggio', quante === 10 ? 0.5 : 0.6]); }
    if (p) for (const e of r.matchAll(/effetto\('(\w+)'(?:, ([\d.]+))?\)/g)) eventi.push([costanti[p[1]] ?? +p[1], e[1], +(e[2] ?? 1)]); }
  return { id: m, durata: +t.match(/durata: *(\d+)/)[1], eventi };
}
const piano = { mondi: [mondo, opz('dopo')].filter(Boolean).map(copione), premi: opz('premi', '-1,-1').split(',').map(Number), da: +opz('da', 0), fermo: opz('fermo', '9,0').split(',').map(Number) };
const porta = 9500 + (process.pid % 400), prof = `${BASE}/pf${porta}`, dormi = (s) => new Promise((r) => setTimeout(r, s * 1000));
const br = spawn('chromium', ['--headless=new', '--mute-audio', `--remote-debugging-port=${porta}`, `--user-data-dir=${prof}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const fine = (c) => { br.kill(); setTimeout(() => { try { rmSync(prof, { recursive: true, force: true }); } catch {} process.exit(c); }, 300); };
setTimeout(() => { console.log('TROPPO LENTO: interrotto'); fine(1); }, 180000);
let t; for (let i = 0; i < 60 && !t; i++) { await dormi(0.2); try { t = (await (await fetch(`http://127.0.0.1:${porta}/json`)).json()).find((x) => x.type === 'page'); } catch {} }
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let n = 0; const att = new Map(); ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) att.get(d.id)(d); };
const cmd = (method, params = {}) => new Promise((r) => { att.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })); });
const js = async (e) => { const r = (await cmd('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result; if (r.exceptionDetails) { console.log('ERRORE', r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); fine(1); await dormi(9); } return r.result?.value; };
await cmd('Page.enable'); await cmd('Page.navigate', { url: 'http://127.0.0.1:8140/icona.svg' }); await dormi(0.6);
async function registra(P) {
  /* prima si percorre a vuoto, per calcolare solo i secondi che servono */
  const lunghezza = () => { let t = 0, p = P.da, vel = 0.22, k = 0, resta = P.fermo[1]; for (; t < 300; t += 0.048) { const sosta = p >= P.fermo[0] && resta > 0; if (sosta) resta -= 0.048; vel += ((sosta ? 0 : t >= P.premi[0] && t < P.premi[1] ? 1 : 0.22) - vel) * (1 - Math.exp(-0.048 * 2.2)); if (!sosta) p += (0.75 + 1.75 * Math.max(0, (vel - 0.22) / 0.78)) * 0.048 / P.mondi[k].durata; if (p >= 1) break; } return Math.ceil(t + (P.mondi.length > 1 ? 13.5 : 1)); };
  const { Suono, prepara } = await import('/suono.js'), t0 = performance.now(); await prepara(); const preparo = performance.now() - t0;
  const PASSO = 0.048, MAX = lunghezza(), c = new OfflineAudioContext(2, 32000 * MAX, 32000), su = new Suono({ contesto: c }); await su.avvia();
  const eco = () => new Promise((r) => { su.nucleo.port.onmessage = r; su.manda({ eco: 1 }); });
  let k = 0, p = P.da, vel = 0.22, passa = -1, resta = P.fermo[1], ultimoCuore = 0, fineA = 0; const fatti = new Set(), segni = [], orologi = {};
  su.mondo(P.mondi[0].id); await eco();
  const giro = async () => {
    const t = c.currentTime, M = P.mondi[k], premuto = t >= P.premi[0] && t < P.premi[1], sosta = p >= P.fermo[0] && resta > 0; if (sosta) resta -= PASSO;
    vel += ((sosta ? 0 : premuto ? 1 : 0.22) - vel) * (1 - Math.exp(-PASSO * 2.2)); if (!sosta) p = Math.min(1, p + (0.75 + 1.75 * Math.max(0, (vel - 0.22) / 0.78)) * PASSO / M.durata);
    M.eventi.forEach(([q, e, f], i) => { if (p >= q && q >= P.da && !fatti.has(k + '-' + i)) { fatti.add(k + '-' + i); su.effetto(e, f); segni.push([+t.toFixed(1), e]); } });
    if (M.id === 'occhio' && p > 0.58 && p < 0.8 && t - ultimoCuore > 0.95) { ultimoCuore = t; su.effetto('battito', 0.5); }
    /* ciò che i mondi fanno a ogni fotogramma, rifatto a grandi linee */
    const ogni = (n, passo, f) => { if (t - (orologi[n] ?? -9) > passo) { orologi[n] = t; f(); } };
    if (M.id === 'emozioni') ogni('cuore', p < 0.25 ? 0.95 : p < 0.5 ? 0.58 : p < 0.72 ? 0.87 : 1.3, () => su.effetto('battito', p < 0.25 ? 0.6 : p < 0.5 ? 1 : p < 0.72 ? 0.9 : 0.6));
    if (M.id === 'sogno' && p < 0.2) ogni('luna', 5.2, () => su.effetto('respiro', 0.6));
    if (M.id === 'memoria' && p > 0.16 && p < 0.6) ogni('parola', 0.044 * M.durata / 0.75, () => su.effetto('apparizione', 0.35));
    if (p >= 1 && k + 1 < P.mondi.length) { k++; p = 0; su.mondo(P.mondi[k].id); su.effetto('passaggio'); segni.push([+t.toFixed(1), 'PASSAGGIO']); passa = t; }
    su.aggiorna({ p, t, vel, premuto, mouse: { x: Math.sin(t * 0.7) * 0.5, y: 0 }, mossa: Math.max(0, Math.sin(t * 0.9)) ** 3 * 0.6, mondo: P.mondi[k].id });
    await eco(); if ((p >= 1 || (passa > 0 && t > passa + 12)) && !fineA) fineA = t + 0.3;
    if (!fineA || t < fineA) prenota(t + PASSO); c.resume();
  };
  const prenota = (t) => { if (t < MAX - 0.2) c.suspend(t).then(giro); }; prenota(0.004);
  const t1 = performance.now(), b = await c.startRendering(), N = Math.round(Math.min(MAX, fineA || MAX) * 32000), v = new DataView(new ArrayBuffer(44 + N * 4)), S = (o, s) => [...s].forEach((x, i) => v.setUint8(o + i, x.charCodeAt(0)));
  S(0, 'RIFF'); v.setUint32(4, 36 + N * 4, true); S(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, 32000, true); v.setUint32(28, 128000, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); S(36, 'data'); v.setUint32(40, N * 4, true);
  const l = b.getChannelData(0), r = b.getChannelData(1); let picco = 0, rotti = 0; const sec = [];
  for (let i = 0; i < N; i++) { for (const [q, x] of [[0, l[i]], [2, r[i]]]) { if (!Number.isFinite(x)) rotti++; picco = Math.max(picco, Math.abs(x)); v.setInt16(44 + i * 4 + q, x * 32767, true); } const s = (i / 16000) | 0; sec[s] = (sec[s] ?? 0) + (l[i] ** 2 + r[i] ** 2) / 32000; }
  const u = new Uint8Array(v.buffer); let o = ''; for (let i = 0; i < u.length; i += 32768) o += String.fromCharCode(...u.subarray(i, i + 32768));
  return { dati: btoa(o), info: { secondi: +(N / 32000).toFixed(1), preparo: Math.round(preparo), calcolo: Math.round(performance.now() - t1), picco: +(20 * Math.log10(picco)).toFixed(1), rotti, segni: segni.join(' '), 'dB ogni mezzo secondo': sec.map((x) => Math.round(10 * Math.log10(x + 1e-9))).join(' ') } };
}
const r = await js(`(${registra})(${JSON.stringify(piano)})`), f = `${FOTO}/${mondo}${opz('dopo') ? '-' + opz('dopo') : ''}${opz('premi') ? '-premi' : ''}`;
writeFileSync(f + '.wav', Buffer.from(r.dati, 'base64')); console.log(f + '.wav'); for (const [k, v] of Object.entries(r.info)) console.log(`${k}: ${v}`);
spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', f + '.wav', '-lavfi', 'showspectrumpic=s=1400x500:legend=1:scale=log:fscale=log:drange=90', f + '.png'], { stdio: 'inherit' });
const e = spawnSync('ffmpeg', ['-i', f + '.wav', '-af', 'ebur128', '-f', 'null', '-']).stderr.toString(); console.log(e.slice(e.lastIndexOf('Integrated')).replace(/\s+/g, ' ')); fine(0);

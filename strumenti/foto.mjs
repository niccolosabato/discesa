/* Prova di un mondo, a turno (una sola alla volta su questo computer).
   node strumenti/foto.mjs <mondo> <p,p,p> [--w 1280 --h 720] [--mouse x,y] [--premi] [--gira secondi] [--calma] [--js "codice"]
   Salva in $FOTO/<mondo>-<p>.png e stampa errori, fotogrammi al secondo e scala. */
import { spawn, execFileSync } from 'node:child_process';
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
const BASE = `${tmpdir()}/discesa-prove`; mkdirSync(BASE, { recursive: true });
const a = process.argv.slice(2), opz = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; };
/* due posti: con due prove insieme i fotogrammi al secondo risultano più bassi del vero */
const LOCK = `${BASE}/foto2.lock`;
if (!process.env.TURNO) {
  try { execFileSync('flock', ['-w', '280', LOCK, process.execPath, ...process.argv.slice(1)], { stdio: 'inherit', env: { ...process.env, TURNO: '1' } }); } catch (e) { process.exit(e.status ?? 1); }
  process.exit(0);
}
const mondo = a[0], punti = (a[1] ?? '0.5').split(',').map(Number), W = +opz('w', 1280), H = +opz('h', 720);
const FOTO = process.env.FOTO ?? `${BASE}/foto`; mkdirSync(FOTO, { recursive: true });
const porta = 9500 + (process.pid % 400), prof = `${BASE}/pf${porta}`, dormi = (s) => new Promise((r) => setTimeout(r, s * 1000));
const br = spawn('chromium', ['--headless=new', '--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=gl', '--autoplay-policy=no-user-gesture-required', '--mute-audio', `--remote-debugging-port=${porta}`, `--user-data-dir=${prof}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const fine = (c) => { br.kill(); setTimeout(() => { try { rmSync(prof, { recursive: true, force: true }); } catch {} process.exit(c); }, 300); };
setTimeout(() => { console.log('TROPPO LENTO: interrotto'); fine(1); }, 75000);
let t; for (let i = 0; i < 60 && !t; i++) { await dormi(0.2); try { t = (await (await fetch(`http://127.0.0.1:${porta}/json`)).json()).find((x) => x.type === 'page'); } catch {} }
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let n = 0; const att = new Map(), errori = new Set();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) return att.get(d.id)(d); const p = d.params;
  if (d.method === 'Runtime.exceptionThrown') errori.add(p.exceptionDetails.exception?.description ?? p.exceptionDetails.text);
  if (d.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(p.type)) errori.add(p.args.map((x) => x.value ?? x.description).join(' ').slice(0, 1500));
  if (d.method === 'Log.entryAdded' && p.entry.level === 'error') errori.add(p.entry.text + ' ' + (p.entry.url ?? '')); };
const cmd = (method, params = {}) => new Promise((r) => { att.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })); });
const js = async (e) => { const r = (await cmd('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result; if (r.exceptionDetails) errori.add('js: ' + r.exceptionDetails.exception?.description); return r.result?.value; };
for (const x of ['Page', 'Runtime', 'Log']) await cmd(x + '.enable');
await cmd('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: W < 600 });
if (a.includes('--calma')) await cmd('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
await cmd('Page.navigate', { url: `http://127.0.0.1:8140/?prova&mondo=${mondo}${a.includes("--tutto") ? "&tutto" : ""}` });
for (let i = 0; i < 250 && !(await js('window.__prova?.pronto')); i++) await dormi(0.2);
const [mx, my] = opz('mouse', '0,0').split(',').map(Number);
const mouse = (type) => cmd('Input.dispatchMouseEvent', { type, x: (mx + 1) / 2 * W, y: (1 - my) / 2 * H, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: 1 });
await mouse('mouseMoved'); if (a.includes('--premi')) await mouse('mousePressed');
const gira = +opz('gira', 1.6);
for (const p of punti) {
  await js(`__prova.vai('${mondo}',${p})`); if (a.includes('--scorri')) await js('__prova.sciolto()');
  await dormi(0.5); await js('__prova.azzeraFps()'); if (opz('js')) await js(opz('js')); await dormi(gira);
  const r = await cmd('Page.captureScreenshot', { format: 'png' }); const f = `${FOTO}/${mondo}-${p}${W < 600 ? '-tel' : ''}.png`;
  writeFileSync(f, Buffer.from(r.result.data, 'base64')); console.log(f, JSON.stringify(await js('__prova.info()')));
}
console.log('(possibile altra prova in corso: fps indicativi, per difetto)');
console.log(errori.size ? 'ERRORI:\n' + [...errori].join('\n---\n') : 'nessun errore'); fine(errori.size ? 1 : 0);

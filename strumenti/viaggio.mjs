/* Il viaggio intero dal vivo, premendo a tratti: foto ogni 4 s, scatti oltre 90 ms, risposte alle domande.
   node strumenti/viaggio.mjs [--w --h] */
import { spawn, execFileSync } from 'node:child_process';
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
const BASE = `${tmpdir()}/discesa-prove`; mkdirSync(BASE, { recursive: true });
const a = process.argv.slice(2), opz = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; };
/* due posti: con due prove insieme i fotogrammi al secondo risultano più bassi del vero */
const LOCK = `${BASE}/foto${process.pid % 2 ? '' : '2'}.lock`;
if (!process.env.TURNO) {
  try { execFileSync('flock', ['-w', '600', LOCK, process.execPath, ...process.argv.slice(1)], { stdio: 'inherit', env: { ...process.env, TURNO: '1' } }); } catch (e) { process.exit(e.status ?? 1); }
  process.exit(0);
}
const mondo = 'occhio', W = +opz('w', 1280), H = +opz('h', 720);
const FOTO = process.env.FOTO ?? `${BASE}/foto`; mkdirSync(FOTO, { recursive: true });
const porta = 9500 + (process.pid % 400), prof = `${BASE}/pf${porta}`, dormi = (s) => new Promise((r) => setTimeout(r, s * 1000));
const br = spawn('chromium', ['--headless=new', '--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=gl', '--autoplay-policy=no-user-gesture-required', '--mute-audio', `--remote-debugging-port=${porta}`, `--user-data-dir=${prof}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const fine = (c) => { br.kill(); setTimeout(() => { try { rmSync(prof, { recursive: true, force: true }); } catch {} process.exit(c); }, 300); };
setTimeout(() => { console.log('TROPPO LENTO: interrotto'); fine(1); }, 420000);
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
await cmd('Page.navigate', { url: `http://127.0.0.1:8140/?prova&mondo=${mondo}${'&tutto'}` });
for (let i = 0; i < 250 && !(await js('window.__prova?.pronto')); i++) await dormi(0.2);

await js(`(()=>{let pr=performance.now();window.__scatti=[];const g=()=>{const o=performance.now();if(o-pr>90){const i=__prova.info();__scatti.push(i.mondo+' '+i.p.toFixed(2)+(i.prossimo?'>'+i.prossimo:'')+' '+Math.round(o-pr)+'ms')}pr=o;requestAnimationFrame(g)};g()})()`);
const m = (type) => cmd('Input.dispatchMouseEvent', { type, x: W * (0.5 + 0.2 * Math.sin(Date.now() / 3000)), y: H * (0.5 + 0.15 * Math.cos(Date.now() / 2100)), button: type === 'mouseMoved' ? 'none' : 'left', clickCount: 1 });
const da = Date.now(), righe = []; let k = 0, domande = '';
while (Date.now() - da < 400000) {
  await m('mouseMoved');
  const q = await js(`(()=>{const d=document.querySelector('#domanda');if(d.hidden)return '';const b=[...d.querySelectorAll('button')],t=d.innerText.replace(/\\n+/g,' | ');if(t.includes('Cadi di nuovo'))return 'FINE';const s=b.find(x=>x.textContent==='sonno');if(s){s.click();b.at(-1).click()}else b[0].click();return t})()`);
  if (q === 'FINE') { righe.push('arrivato in fondo'); break; } if (q) { righe.push('domanda: ' + q); await m('mousePressed'); }
  /* nell'ultimo mondo si lascia: la domanda finale compare solo a pressione finita */
  if (k % 8 === 0) { const i = await js('__prova.info()'); await m(i.mondo === 'ritorno' && i.p >= 0.97 ? 'mouseReleased' : 'mousePressed'); }
  if (k % 8 === 0) { const i = await js('__prova.info()'), s = await js(`[...document.querySelectorAll('.scritta')].map(e=>e.textContent).join(' / ')`);
    const f = `${FOTO}/v${String(k / 8).padStart(3, '0')}.jpg`, r = await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 80 }); writeFileSync(f, Buffer.from(r.result.data, 'base64'));
    righe.push(`${((Date.now() - da) / 1000).toFixed(0)}s ${i.mondo} ${i.p.toFixed(2)} ${i.fps}fps x${i.scala}${s ? ' "' + s + '"' : ''}`); }
  k++; await dormi(0.5);
}
console.log(righe.join('\n')); console.log('ESITI', JSON.stringify(await js('__prova.stato.memoria.esiti'))); console.log('SCATTI', (await js('__scatti')).join(', '));
console.log(errori.size ? 'ERRORI:\n' + [...errori].join('\n---\n') : 'nessun errore'); fine(0);

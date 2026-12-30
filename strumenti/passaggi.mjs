/* Prova i passaggi veri: parte da <mondo> a p 0.93, tiene premuto e fotografa l'apertura del mondo seguente.
   node strumenti/passaggi.mjs occhio rumore ... */
import { spawnSync } from 'node:child_process';
const js = `new Promise(r=>{const f=[];let pr=performance.now(),max=0,n=0;const da=pr;const g=()=>{const o=performance.now();if(o-da>900){max=Math.max(max,o-pr);n++}pr=o;const i=__prova.info();if(i.prossimo&&!window.__v){window.__v=o}if((window.__v&&o-window.__v>6500)||o-da>30000){console.warn('PASSAGGIO '+JSON.stringify(i)+' attesa iniziale '+__prova.attesa+' ms, scatto massimo '+max.toFixed(0)+' ms, media '+(n/((o-da-900)/1000)).toFixed(0)+' fps');window.__v=0;r()}else requestAnimationFrame(g)};g()})`;
for (const m of process.argv.slice(2)) {
  const r = spawnSync(process.execPath, ['strumenti/foto.mjs', m, '0.93', '--scorri', '--tutto', '--premi', '--gira', '0', '--js', js], { encoding: 'utf8', env: { ...process.env, FOTO: (process.env.FOTO ?? '/tmp') + '/pass' } });
  console.log(`== ${m}\n` + r.stdout.split('\n').filter((x) => !x.startsWith('(poss')).join('\n'));
}

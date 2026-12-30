/* I pensieri, e l'atlante che li contiene. */
export const PENSIERI = [
  'hai chiuso il gas?', 'rispondile', 'che ore sono', 'come si chiamava', 'dovevo dirlo meglio', 'quella canzone', 'ho fame', 'non adesso',
  'dove ho messo le chiavi', 'il latte!', 'ancora cinque minuti', 'era una battuta?', 'mi ha visualizzato', 'e il parcheggio', 'lunedì smetto', 'poi lo faccio',
  'avrà capito?', 'la password era', 'perché sono in cucina', 'chi ha suonato?', 'il dentista', 'lo sapevo', 'mi fischia un orecchio', 'devo bere più acqua',
  'e se piove', 'ma quanto parla', 'sorridi', 'annuisci', 'com\'era la domanda', 'richiamo dopo', 'non era il mio turno', 'scade domani',
  'ho detto ciao due volte', 'la lavatrice!', 'chissà cosa fa adesso', 'questa la so', 'mi pizzica il naso', 'un caffè e basta', 'dormirò stanotte?', 'che faccia avevo',
  'tre per otto', 'quanto manca', 'pane, uova, pile', 'e poi il 2009', 'il ritornello di nuovo', 'mi guardano?', 'gli auguri a Carla', 'sto respirando a mano',
  'era giovedì', 'ho spento la luce?', 'non pensarci', 'l\'ombrello sul treno', 'niente, dicevo', 'potevo stare a casa', 'ma certo, il cognome', 'chi ha finito i biscotti',
  'la voce registrata, che orrore', 'un altro video', 'il calzino solo', 'dopo i titoli di coda',
];
export const ENORMI = ['domani', 'e se', 'il gas?', 'rispondi', 'ancora', 'ho fame', 'dovevo', 'che ore', 'non adesso', 'scusa', 'boh', 'e poi?', 'le chiavi', 'aspetta'];
const TAGLI = ['800 extra-condensed', '900 normal', '700 extra-expanded', '500 expanded', '900 ultra-condensed', '800 expanded'];

function mono(THREE, cv) {                       // un solo canale: un quarto della memoria
  const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, u = new Uint8Array(cv.width * cv.height);
  for (let i = 0; i < u.length; i++) u[i] = d[i * 4];
  const t = new THREE.DataTexture(u, cv.width, cv.height, THREE.RedFormat);
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
function tela(w, h) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext('2d', { willReadFrequently: true }); c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.textBaseline = 'middle';
  return [cv, c];
}

export async function atlante(THREE) {
  await Promise.all(TAGLI.map((t) => document.fonts.load(`${t} 60px Anybody`, 'abcè'))).catch(() => {});
  const W = 2048, H = 4096, [cv, c] = tela(W, H);
  let x = 0, y = 0;
  const metti = (testo, taglio, corpo, riga) => {
    c.font = `${taglio} ${corpo}px Anybody, sans-serif`;
    let l = c.measureText(testo).width, k = 1; const m = corpo * 0.3;
    if (l + m * 2 > W) { k = (W - m * 2) / l; l *= k; }
    if (x + l + m * 2 > W) { x = 0; y += riga; }
    c.save(); c.translate(x + m, y + riga * 0.5); c.scale(k, 1); c.fillText(testo, 0, 0); c.restore();
    const r = { u: x / W, v: y / H, du: (l + m * 2) / W, dv: riga / H, forma: (l + m * 2) / riga }; x += l + m * 2 + 2;
    return r;
  };
  const enormi = ENORMI.map((t, i) => metti(t, i % 3 ? '900 normal' : '900 extra-condensed', 210, 262));
  x = 0; y += 262;
  const piccoli = PENSIERI.map((t, i) => metti(t, TAGLI[i % TAGLI.length], 60, 86));
  return { trama: mono(THREE, cv), enormi, piccoli };
}

/* righe di pensieri senza fine: la pelle della balena */
export function pelle(THREE) {
  const W = 2048, R = 8, [cv, c] = tela(W, 512);
  c.font = '700 46px Anybody, sans-serif';
  for (let r = 0; r < R; r++) {
    let t = ''; for (let i = 0; i < 40 && c.measureText(t).width < W - 260; i++) t += PENSIERI[(r * 13 + i * 7) % PENSIERI.length] + '   ';
    const k = W / c.measureText(t).width; c.save(); c.scale(k, 1); c.fillText(t, 0, (r + 0.5) * 64); c.restore();
  }
  const t = mono(THREE, cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

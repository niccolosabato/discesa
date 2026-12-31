# Discesa: contratto fra motore e mondi

Una caduta dentro la mente umana. Si entra dalla pupilla di un occhio enorme e si precipita, un mondo dopo l'altro:
occhio, rumore (attenzione), memoria, emozioni, sogno, io, ritorno. Un solo gesto: tenere premuto per cadere più in fretta; il puntatore è lo sguardo.
L'effetto cercato è "non ho mai visto una cosa così in un browser": scala enorme, profondità, colore saturo, forme organiche, sorpresa continua. Mai schermate ferme, mai aria da demo tecnica, mai cervelli stilizzati o reti di neuroni.

## Un mondo

`mondi/<id>.js` esporta:

    export default {
      durata: 60,                       // secondi, senza premere (premendo: circa un terzo)
      async crea({ THREE, motore, stato }) {
        return {
          scena, camera,                // THREE.Scene e THREE.PerspectiveCamera (l'aspetto lo aggiorna il motore)
          aggiorna(s) {},               // ogni fotogramma
          eventi: [{ p: 0.3, fa(s) {} }],  // scattano una volta quando p supera la soglia
          entra(s) {}, esci() {}, ridimensiona(w, h) {}, distruggi() {},   // facoltativi
        };
      },
    };

Solo JavaScript puro e shader GLSL in stringa. `THREE` arriva da `crea`, niente altri import tranne file propri in `mondi/<id>/`. Niente file esterni, immagini, richieste di rete, dipendenze, stili in linea via attributo (c'è una CSP severa). Unica eccezione `mondi/sogno/velo.png`: non è una foto ma il rilievo di una stoffa simulata, rifatto da `strumenti/velo.c` e `strumenti/rilievo.c`. Texture solo generate (canvas o shader).
Il materiale di un mondo solo a shader può essere un piano a tutto schermo (raymarching) nella `scena`.
Il motore restringe l'area disegnata per tenere la fluidità: l'altezza vera in punti è `renderer.getRenderTarget().viewport.w`, non `height`.
Raymarching: `sgrossa.js` (unico altro import ammesso) fa partire i raggi già vicini alla superficie, vedi `mondi/emozioni.js`. Vale solo per campi che non superano mai la distanza vera: sul rilievo dell'iride, per esempio, produce blocchi.

## Lo stato `s`

`t` secondi nel mondo, `dt`, `tempo` globale, `p` avanzamento 0-1, `vel` velocità di caduta 0-1 (0,22 a riposo, 1 premendo), `mouse {x,y}` sguardo ammorbidito da -1 a 1 (y in su), `mouseVero`, `mossa` agitazione 0-1, `premuto`, `colpo` (vero per un fotogramma al tocco), `calma` (meno movimento richiesto), `rapporto` larghezza/altezza, `w`, `h`, `telefono`, `memoria.sguardo` (elenco di [x, y, idMondo], 10 al secondo, da tutto il viaggio), `memoria.esiti` (oggetto libero per gli esiti degli esperimenti).

L'aspetto deve dipendere soprattutto da `p`: saltando a un `p` qualunque la scena dev'essere giusta. La caduta si deve sentire: `vel` deve cambiare campo visivo, stiramento, velocità. Per il moto accumulare una distanza propria con `dt` e `vel`.

## Effetti (`s.post`, da riempire a ogni `aggiorna`)

`bagliore` 0.6, `soglia` 0.8 (luminosità da cui parte), `scia` 0 (0-0.95, retroazione del fotogramma precedente), `sciaZoom` 0.01, `sciaGiro` 0, `aberrazione` 0.15 (0-2), `lente` 0 (-1..1), `onda` 0 (0-1), `specchi` 0 (caleidoscopio: numero di spicchi, 0 = spento), `giro` 0 (vortice in radianti), `grana` 0.05, `vignetta` 0.35, `saturazione` 1, `contrasto` 1, `esposizione` 1, `tinta` 0 (rotazione dei colori in radianti), `invertito` 0. I valori non indicati tornano a quelli scritti qui.
Le scene escono in colore LINEARE HDR (valori sopra 1 = luce che abbaglia): tono e gamma li fa il motore. Non usare tonemapping né conversioni nei materiali; i colori di THREE.Color sono già convertiti in lineare.

## Il motore

`motore.scrivi(testo, { dove: 'centro'|'alto'|'basso', dura, piccola })` promessa. `motore.chiedi(testo, opzioni, { molte })` promessa con l'indice (o gli indici); `null` se annullata, e allora non fare altro. `motore.ferma()` / `motore.riprendi()` sospendono `p` (sempre in coppia, anche se chi visita se ne va: controllare in `esci`). Con `adattabile: true` nell'oggetto del mondo la risoluzione adattiva lavora anche mentre `p` è fermo: solo se nella scena tutto si muove. `motore.attendi(s)`. `motore.effetto(nome, forza)` con nomi: `tocco`, `passaggio`, `colpo`, `apparizione`, `battito`, `respiro`, `vetro`, `sub`. `motore.renderer`.
Dopo ogni attesa verificare di essere ancora nel mondo (variabile `vivo`, falsa in `esci`).

## Passaggi

Il mondo nuovo compare in un'apertura che si allarga dal CENTRO dello schermo mentre il vecchio fugge verso i bordi. Quindi: al centro si cade sempre, e fra p 0.93 e 1 la scena deve precipitare verso il centro. A p = 0 dev'esserci subito qualcosa di forte al centro.

## Regole

- Fluidità: il computer di riferimento ha una Intel UHD integrata. Obiettivo 45 fotogrammi al secondo a 1280x720 con scala almeno 0.5. Raymarching: al massimo circa 60 passi, funzioni di distanza economiche, uscita anticipata. Particelle: animate nel vertex shader, massimo circa 120 mila (60 mila con `s.telefono`). Niente ombre in tempo reale, niente allocazioni per fotogramma.
- Sicurezza: MAI lampeggi a schermo intero più rapidi di due al secondo. Con `s.calma` rallentare, togliere rotazioni e vortici.
- Telefono in verticale: composizione valida anche a 390x844.
- Testi in italiano, pochissimi e brevi, sentence case, niente trattini lunghi, mai rivelare il genere di chi legge. Niente frasi da psicologo né morale. Le affermazioni sulla mente devono essere vere.
- Niente scritte fuori da quelle previste nel proprio compito.
- `Math.random` permesso.

## Prove

Prima avviare il server con `npm run avvia` (http://127.0.0.1:8140).
`node strumenti/foto.mjs <id> 0,0.25,0.5,0.75,0.97` salva le foto e stampa errori e fotogrammi al secondo. Opzioni: `--premi`, `--mouse x,y`, `--w 390 --h 844`, `--calma`, `--gira secondi`, `--scorri` (lascia avanzare p), `--js "codice"` (per esempio per cliccare una risposta).
Le prove vanno a turno, una alla volta: con due browser aperti i fotogrammi al secondo risultano più bassi del vero. Guardare sempre le foto prima di giudicare.

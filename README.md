# Discesa

Una caduta dentro la mente umana, in WebGL. Si entra dalla pupilla di un occhio e si precipita attraverso sette mondi: lo sguardo, il rumore, la memoria, le emozioni, il sogno, io, il fondo. Un clic per partire, poi si cade da soli. Tenendo premuto si va più veloci, il puntatore è lo sguardo.

Lungo la strada ci sono due esperimenti percettivi, la cecità da disattenzione e il falso ricordo, e due incontri: nel sogno qualcuno si avvicina solo quando non lo si guarda, in io ogni pressione toglie qualcosa a un volto, finché resta un punto.

Attenzione: luci e forme in forte movimento. All'ingresso si può scegliere una versione più calma, attiva da sola per chi ha chiesto meno animazioni al sistema.

## Vederlo

    python3 strumenti/server.py

e poi http://localhost:8140. Serve un browser con WebGL 2 e una scheda grafica.

## Pubblicarlo

È un sito statico senza compilazione: basta caricare la cartella su GitHub Pages. I percorsi sono relativi. Niente esce dal browser e niente viene salvato.

## Come è fatto

`motore.js` gestisce caduta, passaggi, scritte e domande; `effetti.js` gli effetti a tutto schermo; `sgrossa.js` alleggerisce i mondi a raggi; `suono.js` la colonna sonora, tutta sintetizzata (in `suono/` il motore granulare, le materie di cui è fatta e i paesaggi dei mondi); ogni mondo sta in `mondi/`. Le regole per scriverne uno nuovo sono in `CONTRATTO.md`.

three.js è distribuito con licenza MIT, il carattere Anybody con licenza SIL Open Font.

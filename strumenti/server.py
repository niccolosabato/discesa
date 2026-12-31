"""Server di prova: come `python3 -m http.server`, ma il browser non conserva niente.
Senza, i mondi (caricati dopo la pagina) restano vecchi anche ricaricando.
Uso: python3 strumenti/server.py [porta]"""
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class SenzaCache(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


porta = int(sys.argv[1]) if len(sys.argv) > 1 else 8140
radice = str(Path(__file__).resolve().parent.parent)
print(f'http://localhost:{porta}', flush=True)
ThreadingHTTPServer(('127.0.0.1', porta), partial(SenzaCache, directory=radice)).serve_forever()

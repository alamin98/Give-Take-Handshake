"""Serves dist/ like GitHub Pages does: unknown paths get 404.html. Usage: serve.py [port] [base] [folder]"""
import http.server, os, sys
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8099
BASE = sys.argv[2] if len(sys.argv) > 2 else ''
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', sys.argv[3] if len(sys.argv) > 3 else 'dist')
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def log_message(self, *a): pass
    def do_GET(self):
        p = self.path.split('?')[0]
        if BASE and p.startswith(BASE): p = p[len(BASE):] or '/'
        self.path = p if os.path.isfile(ROOT + p) else '/index.html'
        super().do_GET()
http.server.ThreadingHTTPServer(('127.0.0.1', PORT), H).serve_forever()

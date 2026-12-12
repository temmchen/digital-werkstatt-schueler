"""Local test server for the web version (no caching, so every change is seen at once).

Start in the repository root:  python3 web/tools/serve.py [port]
then open http://127.0.0.1:8742/web/
"""
import http.server
import sys


class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


class Server(http.server.ThreadingHTTPServer):
    # the browser loads about 30 modules at once; the default queue of 5 drops some
    request_queue_size = 128


if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8742
    Server(('127.0.0.1', port), NoCache).serve_forever()

"""Serve game files locally; Python execution stays INSIDE the browser worker.

This is a static file server. It has no upload, grading, or code-execution API.
"""
import argparse
import functools
import http.server
from pathlib import Path
import threading
import webbrowser
from SETUP_OFFLINE import prepare


def main():
    parser = argparse.ArgumentParser(description='Start the BITBOUND Trees BST AVL Quiz.')
    parser.add_argument('--port', type=int, default=8000)
    parser.add_argument('--no-setup', action='store_true', help='Skip verifying or preparing the local runtime.')
    parser.add_argument('--no-browser', action='store_true')
    args = parser.parse_args()
    if not args.no_setup:
        prepare()
    root = Path(__file__).resolve().parent

    class Handler(http.server.SimpleHTTPRequestHandler):
        extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                          '.wasm': 'application/wasm', '.js': 'text/javascript', '.mjs': 'text/javascript'}
        def log_message(self, format, *values):
            if values and str(values[1] if len(values) > 1 else '').startswith('4'):
                super().log_message(format, *values)

    handler = functools.partial(Handler, directory=str(root))
    for port in [args.port, 0]:
        try:
            server = http.server.ThreadingHTTPServer(('127.0.0.1', port), handler)
            break
        except OSError:
            if port == 0:
                raise
    url = f'http://127.0.0.1:{server.server_address[1]}/index.html'
    print('\nBITBOUND TREES BST AVL\nOpen: ' + url, flush=True)
    print('Leave this window open while playing. Press Ctrl+C to stop.\n', flush=True)
    if not args.no_browser:
        threading.Timer(0.5, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print('\nGame server stopped.')
    finally:
        server.server_close()


if __name__ == '__main__':
    main()

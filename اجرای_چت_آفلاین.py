#!/usr/bin/env python3
"""Local-only server for the experimental offline desktop chat."""
import http.server, threading, webbrowser
class Quiet(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control','no-store')
        super().end_headers()
if __name__ == '__main__':
    import os
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    server=http.server.ThreadingHTTPServer(('127.0.0.1',18976),Quiet)
    url='http://127.0.0.1:%s/'%server.server_port
    print('Open locally:',url,flush=True)
    print('Keep this window open. Press Ctrl+C to stop.',flush=True)
    threading.Timer(0.3,lambda:webbrowser.open(url)).start()
    try:server.serve_forever()
    except KeyboardInterrupt:pass
    finally:server.server_close()

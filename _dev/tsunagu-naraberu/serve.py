# ツナラベ！の試遊用の手元のサーバー（作業場所の根を配る）。
# python -m http.server は ES モジュールの同時読み込みを断ることがあるので、スレッドで同時に返す。キャッシュはしない。
# 使い方: python _dev/tsunagu-naraberu/serve.py [ポート]（既定 8861） [根のフォルダ]（既定 作業場所の根。書き出した stage を出すとき）
import functools
import http.server
import os
import socketserver
import sys

ROOT = os.path.abspath(sys.argv[2]) if len(sys.argv) > 2 else os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8861


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      '.js': 'text/javascript', '.mjs': 'text/javascript', '.webp': 'image/webp', '.json': 'application/json'}

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def log_message(self, *args):
        pass


class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True
    request_queue_size = 128   # 既定の 5 では、モジュールと絵を同時に読むときに接続を断ることがある（ERR_CONNECTION_REFUSED）


if __name__ == '__main__':
    with Server(('127.0.0.1', PORT), functools.partial(Handler, directory=ROOT)) as httpd:
        print(f'Tsunarabe: http://127.0.0.1:{PORT}/tsunagu-naraberu.html  (root {ROOT})', flush=True)
        httpd.serve_forever()

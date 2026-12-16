# -*- coding: utf-8 -*-
"""로컬 http 서버 — 동시 요청(영상·이미지)을 받을 수 있게 스레드로 돌리되, 스레드가 모자라면
   잠시 기다렸다 다시 받는다(다른 작업과 같이 돌 때 'can't start new thread' 방지)."""
import functools
import http.server
import socketserver
import threading
import time


class Q(http.server.SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.0"

    def log_message(self, *a):
        pass


class Srv(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True
    request_queue_size = 64

    def process_request(self, request, client_address):
        for _ in range(20):
            try:
                t = threading.Thread(target=self.process_request_thread, args=(request, client_address))
                t.daemon = self.daemon_threads
                t.start()
                return
            except Exception:
                time.sleep(0.4)
        try:
            self.shutdown_request(request)
        except Exception:
            pass


def serve(base):
    srv = Srv(("127.0.0.1", 0), functools.partial(Q, directory=base))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, "http://127.0.0.1:%d/index.html" % srv.server_address[1]

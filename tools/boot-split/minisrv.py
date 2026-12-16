#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""아주 가벼운 asyncio 정적 파일 서버 — 스레드를 하나만 쓴다(프로세스/스레드 한도가 빡빡한 환경용).
SimpleHTTPRequestHandler 와 같은 동작(디렉터리 → index.html, 404, Last-Modified/ETag 없음)."""
import asyncio, gzip, mimetypes, os, threading

TEXTY = (".html", ".js", ".css", ".json", ".svg", ".txt", ".webmanifest", ".xml")


class Static:
    def __init__(self, base, gz=True):
        self.base = os.path.abspath(base)
        self.gz = gz
        self._cache = {}

    def _gzip(self, fs):
        st = os.stat(fs)
        key = (fs, st.st_mtime_ns, st.st_size)
        c = self._cache.get(key)
        if c is None:
            with open(fs, "rb") as f:
                c = gzip.compress(f.read(), 6)
            self._cache[key] = c
        return c

    def resolve(self, path):
        p = path.split("?")[0].split("#")[0]
        if p == "/":
            p = "/index.html"
        fs = os.path.abspath(os.path.join(self.base, p.lstrip("/")))
        if not fs.startswith(self.base):
            return None
        if os.path.isdir(fs):
            fs = os.path.join(fs, "index.html")
        return fs if os.path.isfile(fs) else None

    async def handle(self, reader, writer):
        try:
            head = b""
            while b"\r\n\r\n" not in head:
                chunk = await reader.read(4096)
                if not chunk:
                    return
                head += chunk
                if len(head) > 65536:
                    return
            line = head.split(b"\r\n")[0].decode("latin-1")
            parts = line.split()
            if len(parts) < 2:
                return
            method, target = parts[0], parts[1]
            fs = self.resolve(target)
            if fs is None:
                writer.write(b"HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\nConnection: close\r\n\r\n")
                await writer.drain()
                return
            size = os.path.getsize(fs)
            ctype = mimetypes.guess_type(fs)[0] or "application/octet-stream"
            if fs.endswith(".html"):
                ctype = "text/html; charset=utf-8"
            elif fs.endswith(".js"):
                ctype = "text/javascript; charset=utf-8"
            elif fs.endswith(".css"):
                ctype = "text/css; charset=utf-8"
            enc = b""
            body = None
            if self.gz and fs.endswith(TEXTY) and b"gzip" in head.lower():
                body = self._gzip(fs)
                size = len(body)
                enc = b"Content-Encoding: gzip\r\n"
            hdr = (f"HTTP/1.1 200 OK\r\nContent-Type: {ctype}\r\nContent-Length: {size}\r\n").encode() + enc + \
                  b"Connection: keep-alive\r\nCache-Control: no-store\r\n\r\n"
            if method == "HEAD":
                writer.write(hdr)
                await writer.drain()
                return
            writer.write(hdr)
            if body is not None:
                for i in range(0, len(body), 262144):
                    writer.write(body[i:i + 262144])
                    await writer.drain()
            else:
                with open(fs, "rb") as f:
                    while True:
                        buf = f.read(262144)
                        if not buf:
                            break
                        writer.write(buf)
                        await writer.drain()
        except (ConnectionResetError, BrokenPipeError, asyncio.IncompleteReadError):
            pass
        except Exception:
            pass
        finally:
            try:
                writer.close()
            except Exception:
                pass


def warm(base, gz=True):
    """서버 시작 때 텍스트 파일 gzip 을 미리 만들어 둔다(첫 요청 때 압축하느라 이벤트 루프가 멈추지 않게)."""
    import time
    t0 = time.time()
    n = 0
    for root, dirs, files in os.walk(base):
        if '/.git' in root:
            continue
        for f in files:
            if not f.endswith(TEXTY):
                continue
            p = os.path.join(root, f)
            try:
                if os.path.getsize(p) > 4 * 1024 * 1024:
                    continue
                with open(p, "rb") as fh:
                    data = fh.read()
                st = os.stat(p)
                gzip.compress(data, 6)
                n += 1
            except Exception:
                pass
    return n, time.time() - t0


def start(base):
    """(port, stop) — 백그라운드 스레드 1개에서 asyncio 루프를 돌린다."""
    srv = Static(base)
    nw, tw = warm(base, srv.gz)
    print(f"  [srv] gzip 미리 압축 {nw}개 {tw*1000:.0f}ms", flush=True)
    loop = asyncio.new_event_loop()
    started = {}
    ready = threading.Event()

    async def main():
        server = await asyncio.start_server(srv.handle, "127.0.0.1", 0, backlog=512)
        started["port"] = server.sockets[0].getsockname()[1]
        started["server"] = server
        ready.set()
        async with server:
            await server.serve_forever()

    def run():
        asyncio.set_event_loop(loop)
        try:
            loop.run_until_complete(main())
        except Exception:
            pass

    t = threading.Thread(target=run, daemon=True)
    t.start()
    ready.wait(10)
    return started["port"], (lambda: loop.call_soon_threadsafe(loop.stop))

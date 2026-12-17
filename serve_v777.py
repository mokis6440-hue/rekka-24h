#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v777 공통 — 로컬 파일을 page.route 로 직접 서빙(스레드/프로세스 없이)"""
import mimetypes
import os

BASE = os.path.dirname(os.path.abspath(__file__))
ORIGIN = "http://app.local"
URL = ORIGIN + "/index.html"

MIME = {
    ".html": "text/html; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".mjs": "application/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".webmanifest": "application/manifest+json; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".svg": "image/svg+xml",
    ".mp4": "video/mp4",
    ".webm": "video/webm",
    ".mp3": "audio/mpeg",
    ".woff2": "font/woff2",
    ".woff": "font/woff",
    ".ttf": "font/ttf",
    ".txt": "text/plain; charset=utf-8",
    ".pdf": "application/pdf",
    ".vcf": "text/vcard; charset=utf-8",
}


def serve_local(context, base=None):
    root = base or BASE
    log = {"miss": [], "n": 0}

    def handler(route):
        try:
            url = route.request.url
            if not url.startswith(ORIGIN):
                return route.abort()
            path = url[len(ORIGIN):].split("?")[0].split("#")[0]
            if path in ("", "/"):
                path = "/index.html"
            fp = os.path.normpath(os.path.join(root, path.lstrip("/")))
            if not fp.startswith(root):
                return route.abort()
            if not os.path.isfile(fp):
                log["miss"].append(path)
                return route.fulfill(status=404, body="")
            ext = os.path.splitext(fp)[1].lower()
            ctype = MIME.get(ext) or mimetypes.guess_type(fp)[0] or "application/octet-stream"
            with open(fp, "rb") as f:
                body = f.read()
            log["n"] += 1
            route.fulfill(status=200, body=body, headers={"Content-Type": ctype, "Cache-Control": "no-store"})
        except Exception as e:  # noqa
            try:
                route.fulfill(status=500, body=str(e))
            except Exception:
                pass

    context.route("**/*", handler)
    return log

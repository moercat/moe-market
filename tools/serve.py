#!/usr/bin/env python3
"""Read-only LAN distribution server. All paths are anchored to this project."""
import argparse
import json
import mimetypes
from pathlib import Path
import re
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]


def resolve_file(request_path):
    path = unquote(urlsplit(request_path).path)
    if "\x00" in path or "\\" in path or any(part in (".", "..") for part in path.split("/")):
        return None
    if path in ("/catalog.json", "/api/catalog"):
        target = ROOT / "data/catalog.json"
        return target if target.exists() else ROOT / "data/catalog.seed.json"
    if path == "/market.json":
        return ROOT / "data/market.json"
    if path.startswith(("/packages/", "/licenses/")):
        base = ROOT / "data"
    else:
        base = ROOT / "site"
        if path == "/":
            path = "/index.html"
    target = (base / path.lstrip("/")).resolve()
    if not target.is_relative_to(base.resolve()) or any(part.startswith(".") for part in target.relative_to(base).parts):
        return None
    return target if target.is_file() else None


def byte_range(value, length):
    match = re.fullmatch(r"bytes=(\d*)-(\d*)", value or "")
    if not match or not any(match.groups()) or length <= 0:
        raise ValueError("Invalid range")
    start, end = match.groups()
    if not start:
        suffix = int(end)
        if suffix <= 0:
            raise ValueError("Invalid suffix")
        return max(0, length - suffix), length - 1
    start, end = int(start), min(int(end), length - 1) if end else length - 1
    if start > end or start >= length:
        raise ValueError("Unsatisfiable range")
    return start, end


class Handler(BaseHTTPRequestHandler):
    server_version = "MoeMarket/1.0"

    def do_HEAD(self):
        self.serve(body=False)

    def do_GET(self):
        self.serve(body=True)

    def serve(self, body):
        if self.path == "/health":
            payload = json.dumps({"ok": True, "service": "moe-market"}).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            if body:
                self.wfile.write(payload)
            return
        target = resolve_file(self.path)
        if not target or not target.is_file():
            self.send_error(404)
            return
        length = target.stat().st_size
        start, end = 0, length - 1
        partial = False
        if self.headers.get("Range"):
            try:
                start, end = byte_range(self.headers["Range"], length)
                partial = True
            except ValueError:
                self.send_response(416)
                self.send_header("Content-Range", f"bytes */{length}")
                self.send_header("Content-Length", "0")
                self.end_headers()
                return
        self.send_response(206 if partial else 200)
        types = {".apk": "application/vnd.android.package-archive", ".js": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8"}
        self.send_header("Content-Type", types.get(target.suffix) or mimetypes.guess_type(target.name)[0] or "application/octet-stream")
        self.send_header("Content-Length", str(max(0, end - start + 1)))
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Cache-Control", "no-cache" if target.suffix in (".json", ".html") else "public, max-age=3600")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        if target.suffix == ".apk":
            self.send_header("Content-Disposition", f'attachment; filename="{target.name}"')
        if partial:
            self.send_header("Content-Range", f"bytes {start}-{end}/{length}")
        self.end_headers()
        if body:
            try:
                with target.open("rb") as stream:
                    stream.seek(start)
                    remaining = end - start + 1
                    while remaining > 0:
                        block = stream.read(min(256 * 1024, remaining))
                        if not block:
                            break
                        self.wfile.write(block)
                        remaining -= len(block)
            except (BrokenPipeError, ConnectionResetError):
                pass


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8787)
    args = parser.parse_args()
    server = ThreadingHTTPServer((args.host, args.port), Handler)
    print(f"喵仓下载站：http://{args.host}:{args.port} · 项目 {ROOT}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()

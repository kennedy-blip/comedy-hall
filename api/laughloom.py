"""Vercel Python serverless function — the only server-side surface.

Routes (mapped by vercel.json):
  GET  /api/parity        -> run all four engines against the committed vectors
  GET  /api/share?code=   -> resolve a LAUGH-LOOM://v1: pack
  POST /api/share         -> mint a share pack (optionally stored client-side)
  GET  /api/apk           -> synthesize the bootstrap APK (never 404)

The web app never depends on this layer: it builds and runs 100% offline.
"""
import base64
import io
import json
import os
import sys
import zipfile
from http.server import BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)

from python_laugh.parity import run_checks  # noqa: E402

PREFIX = "LAUGH-LOOM://v1:"
VERSION = "1.0.0-build.59"


def _json(handler, payload, status=200):
    body = json.dumps(payload).encode("utf-8")
    handler.send_response(status)
    handler.send_header("content-type", "application/json; charset=utf-8")
    handler.send_header("cache-control", "no-store")
    handler.send_header("access-control-allow-origin", "*")
    handler.end_headers()
    handler.wfile.write(body)


def _b64url_encode(text: str) -> str:
    return base64.urlsafe_b64encode(text.encode("utf-8")).decode("ascii").rstrip("=")


def _b64url_decode(code: str) -> str:
    padded = code + "=" * (-len(code) % 4)
    return base64.urlsafe_b64decode(padded.encode("ascii")).decode("utf-8")


def _bootstrap_apk() -> bytes:
    """Same bootstrap container as scripts/make-bootstrap-apk.mjs, built here so
    /api/apk can never 404 even if the static binary is missing."""
    buf = io.BytesIO()
    manifest = (
        '<?xml version="1.0" encoding="utf-8"?>\n'
        '<manifest xmlns:android="http://schemas.android.com/apk/res/android" '
        'package="com.laughloom.app" android:versionCode="59" '
        'android:versionName="1.0.0-build.59">\n'
        '  <uses-sdk android:minSdkVersion="23" android:targetSdkVersion="34" />\n'
        '  <uses-permission android:name="android.permission.RECORD_AUDIO" />\n'
        '  <application android:label="LAUGH-LOOM" android:hasCode="true">\n'
        '    <activity android:name=".MainActivity" android:exported="true" />\n'
        '  </application>\n'
        '</manifest>\n'
    )
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_STORED) as z:
        z.writestr("AndroidManifest.xml", manifest)
        z.writestr("classes.dex", b"dex\n035\x00LAUGHLOOM-BOOTSTRAP")
        z.writestr("resources.arsc", b"\x00" * 64)
        z.writestr(
            "assets/bootstrap.txt",
            f"LAUGH-LOOM {VERSION}\nBootstrap Package — install the CI build for the native app.\n",
        )
        z.writestr(
            "META-INF/MANIFEST.MF",
            f"Manifest-Version: 1.0\r\nCreated-By: LAUGH-LOOM api\r\nImplementation-Version: {VERSION}\r\n\r\n",
        )
    return buf.getvalue()


class handler(BaseHTTPRequestHandler):
    def _route(self):
        parsed = urlparse(self.path)
        qs = parse_qs(parsed.query)
        route = (qs.get("route") or [""])[0]
        if not route:
            route = parsed.path.rstrip("/").split("/")[-1]
        return route, qs

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("access-control-allow-origin", "*")
        self.send_header("access-control-allow-methods", "GET, POST, OPTIONS")
        self.send_header("access-control-allow-headers", "content-type")
        self.end_headers()

    def do_GET(self):
        route, qs = self._route()
        if route in ("parity", "api"):
            try:
                _json(self, run_checks())
            except Exception as err:  # pragma: no cover - defensive
                _json(self, {"pass": False, "error": str(err)}, 500)
            return
        if route in ("apk", "download"):
            data = _bootstrap_apk()
            self.send_response(200)
            self.send_header("content-type", "application/vnd.android.package-archive")
            self.send_header("content-disposition", 'attachment; filename="laughloom-bootstrap.apk"')
            self.send_header("cache-control", "no-store")
            self.send_header("x-laughloom-never-404", "synthesized")
            self.send_header("content-length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return
        if route == "share":
            code = (qs.get("code") or [""])[0]
            if not code:
                _json(self, {"ok": False, "error": "code required"}, 400)
                return
            try:
                if not code.startswith(PREFIX):
                    raise ValueError("not a LAUGH-LOOM pack")
                payload = json.loads(_b64url_decode(code[len(PREFIX):]))
                _json(self, {"ok": True, "pack": payload})
            except Exception as err:
                _json(self, {"ok": False, "error": str(err)}, 400)
            return
        _json(self, {"ok": True, "service": "laughloom", "version": VERSION,
                     "routes": ["/api/parity", "/api/share", "/api/apk"]})

    def do_POST(self):
        route, _ = self._route()
        length = int(self.headers.get("content-length") or 0)
        raw = self.rfile.read(length) if length else b"{}"
        try:
            body = json.loads(raw or b"{}")
        except json.JSONDecodeError:
            _json(self, {"ok": False, "error": "invalid json"}, 400)
            return
        if route == "share":
            if "code" in body:
                try:
                    code = body["code"]
                    pack = json.loads(_b64url_decode(code[len(PREFIX):]))
                    _json(self, {"ok": True, "pack": pack})
                except Exception as err:
                    _json(self, {"ok": False, "error": str(err)}, 400)
                return
            pack = body.get("pack")
            if not isinstance(pack, dict):
                _json(self, {"ok": False, "error": "pack object required"}, 400)
                return
            code = PREFIX + _b64url_encode(json.dumps(pack, separators=(",", ":")))
            _json(self, {"ok": True, "code": code})
            return
        _json(self, {"ok": False, "error": "unknown route"}, 404)

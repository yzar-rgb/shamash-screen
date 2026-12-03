"""Shamash screen: small read-only routes for the Claude-style shell (redesign part 1, Dec 2 2026).

Wired into api/routes.py handle_get by shamash/rebrand.py (patch_extra_routes). Every /api/ path is
behind the screen's sign-in (api/auth.py check_auth runs before handle_get), so these are owner-only.

  GET /api/shamash/sites   every site Shamash built on this machine, with its private link.
                           Source: ~/.local/state/<site>/link (one full link per site, written by the
                           ai-sites skill). Read-only; nothing is written or sent anywhere.
  GET /api/shamash/status  {"mac": {"state": "self"|"connected"|"offline"|"unknown"},
                            "update": {"ready": bool, "summary": str, "prepared": str}}
                           Mac link = the Mac's reverse tunnel on 127.0.0.1:2222 (server copy only).
                           Update note = $HERMES_HOME/shamash-update/ready.json, written by the weekly
                           update helper after it has prepared and tested a new version.
"""
from __future__ import annotations

import json
import os
import socket
import sys
import time
from pathlib import Path
from urllib.parse import urlsplit

from api.helpers import j

_MAC_PORT = int(os.environ.get("SHAMASH_MAC_LINK_PORT", "2222") or 2222)


def _home() -> Path:
    return Path(os.path.expanduser("~"))


def _hermes_home() -> Path:
    h = os.environ.get("HERMES_HOME")
    return Path(h) if h else _home() / ".hermes"


def _sites() -> list:
    base = _home() / ".local" / "state"
    out = []
    try:
        dirs = sorted(p for p in base.iterdir() if p.is_dir())
    except OSError:
        return out
    for d in dirs:
        f = d / "link"
        try:
            if not f.is_file() or f.stat().st_size > 4096:
                continue
            url = f.read_text(encoding="utf-8", errors="replace").strip().splitlines()[0].strip()
        except (OSError, IndexError):
            continue
        if not url.startswith(("https://", "http://")):
            continue
        title = d.name.replace("-", " ").replace("_", " ").strip().title()
        t = d / "title"
        try:
            if t.is_file() and t.stat().st_size < 200:
                title = t.read_text(encoding="utf-8", errors="replace").strip() or title
        except OSError:
            pass
        try:
            updated = time.strftime("%b %-d", time.localtime(f.stat().st_mtime))
        except Exception:
            updated = ""
        out.append({"name": d.name, "title": title, "url": url,
                    "host": urlsplit(url).hostname or "", "updated": updated})
    return out


def _mac_state() -> str:
    if sys.platform == "darwin":
        return "self"
    try:
        with socket.create_connection(("127.0.0.1", _MAC_PORT), timeout=0.8) as s:
            s.settimeout(0.8)
            banner = s.recv(16)
            return "connected" if banner.startswith(b"SSH-") else "offline"
    except OSError:
        return "offline"


def _update() -> dict:
    p = _hermes_home() / "shamash-update" / "ready.json"
    try:
        if p.is_file() and p.stat().st_size < 16384:
            d = json.loads(p.read_text(encoding="utf-8"))
            if isinstance(d, dict) and d.get("ready"):
                return {"ready": True, "summary": str(d.get("summary", ""))[:240],
                        "prepared": str(d.get("prepared", ""))[:40]}
    except Exception:
        pass
    return {"ready": False}


def handle(handler, parsed) -> bool:
    path = parsed.path.rstrip("/")
    if path == "/api/shamash/sites":
        j(handler, {"sites": _sites()})
        return True
    if path == "/api/shamash/status":
        j(handler, {"mac": {"state": _mac_state()}, "update": _update()})
        return True
    j(handler, {"error": "not found"}, status=404)
    return True

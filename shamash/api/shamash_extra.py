"""Shamash screen: small read-only routes for the Claude-style shell (redesign part 1, Dec 2 2026).

Wired into api/routes.py handle_get by shamash/rebrand.py (patch_extra_routes). Every /api/ path is
behind the screen's sign-in (api/auth.py check_auth runs before handle_get), so these are owner-only.

  GET /api/shamash/sites   every site Shamash built on this machine, with its private link.
                           Source: ~/.local/state/<site>/link (one full link per site, written by the
                           ai-sites skill). Read-only; nothing is written or sent anywhere.
  GET /api/shamash/status  {"mac": {"state": "self"|"connected"|"offline"|"unknown"},
                            "update": {"ready": bool, "summary": str, "prepared": str},
                            "home": the account's home folder (to read "~/..." paths in replies)}
                           Mac link = the Mac's reverse tunnel on 127.0.0.1:2222 (server copy only).
                           Update note = $HERMES_HOME/shamash-update/ready.json, written by the weekly
                           update helper after it has prepared and tested a new version.
  GET /api/shamash/bots    the Bots page (part 2): every "[bot:<name>]" scheduled job in every profile,
                           with its plain words, last result and latest messages (api/shamash_bots.py).
  GET /api/shamash/files?path=<folder>
                           the newest finished files (PDF, pictures, documents, sound, video; up to 40)
                           inside one folder that Files already lists (or the last-used one); any other
                           path gets an empty list. Names, sizes and dates only: opening a file still
                           goes through the screen's own file route and its rules.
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


_MAC_MISSES = [1]   # the first check after a start may say offline at once


def _mac_probe(wait: float) -> bool:
    try:
        with socket.create_connection(("127.0.0.1", _MAC_PORT), timeout=wait) as s:
            s.settimeout(wait)
            return s.recv(16).startswith(b"SSH-")
    except OSError:
        return False


def _mac_state() -> str:
    """'connected' when the Mac link answers. A busy Mac can take over a second to answer (Dec 3: the tag said
    'Mac offline' while Mac jobs worked), so wait up to 3 s, try twice, and only say 'offline' after two checks
    in a row miss (the screen checks once a minute)."""
    if sys.platform == "darwin":
        return "self"
    if _mac_probe(3.0) or _mac_probe(3.0):
        _MAC_MISSES[0] = 0
        return "connected"
    _MAC_MISSES[0] += 1
    return "offline" if _MAC_MISSES[0] >= 2 else "connected"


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


_FILE_EXTS = {".pdf", ".png", ".jpg", ".jpeg", ".gif", ".webp", ".docx", ".xlsx", ".pptx",
              ".mp4", ".mp3", ".csv", ".html"}
_SKIP_DIRS = {"node_modules", "__pycache__", "venv", "dist", "build", "site-packages"}


def _known_folders() -> set:
    """The folders the screen already lists under Files (plus the last-used one)."""
    roots = set()
    try:
        from api.workspace import load_workspaces, get_last_workspace
        for w in load_workspaces() or []:
            p = (w or {}).get("path") if isinstance(w, dict) else None
            if p:
                roots.add(str(Path(p).expanduser().resolve()))
        last = get_last_workspace()
        if last:
            roots.add(str(Path(last).expanduser().resolve()))
    except Exception:
        pass
    return roots


def _files(folder: str) -> dict:
    """Newest finished files (PDF, pictures, documents, sound, video) inside one known folder.
    Names only; the files themselves are opened through the screen's own file route."""
    try:
        root = Path(folder).expanduser().resolve()
    except Exception:
        return {"files": [], "error": "bad folder"}
    if not folder or str(root) not in _known_folders() or not root.is_dir():
        return {"files": [], "error": "not a known folder"}
    # The screen's file route serves only the chat's current folder, so only that one gets a list
    # (other folders: a note, never a list of links that would all be refused).
    try:
        from api.workspace import get_last_workspace
        cur = str(Path(get_last_workspace()).expanduser().resolve())
    except Exception:
        cur = ""
    if str(root) != cur:
        return {"files": [], "root": str(root), "not_current": True}
    found, seen, t0 = [], 0, time.time()
    base_depth = len(root.parts)
    for dirpath, dirnames, filenames in os.walk(root):
        depth = len(Path(dirpath).parts) - base_depth
        dirnames[:] = [d for d in dirnames if not d.startswith(".") and d not in _SKIP_DIRS] if depth < 5 else []
        for fn in filenames:
            seen += 1
            if fn.startswith(".") or Path(fn).suffix.lower() not in _FILE_EXTS:
                continue
            fp = Path(dirpath) / fn
            try:
                if fp.is_symlink():
                    continue
                st = fp.lstat()
            except OSError:
                continue
            found.append((st.st_mtime, st.st_size, fp))
        if seen > 30000 or time.time() - t0 > 2.0:
            break
    found.sort(key=lambda x: x[0], reverse=True)
    out = []
    for mtime, size, fp in found[:40]:
        out.append({"path": str(fp), "name": fp.name, "folder": str(fp.parent.relative_to(root)) if fp.parent != root else "",
                    "mtime": int(mtime), "size": int(size)})
    return {"root": str(root), "files": out}


def handle(handler, parsed) -> bool:
    path = parsed.path.rstrip("/")
    if path == "/api/shamash/bots":
        from api.shamash_bots import handle as _bots
        return _bots(handler, parsed)
    if path == "/api/shamash/files":
        from urllib.parse import parse_qs
        folder = (parse_qs(parsed.query).get("path") or [""])[0]
        j(handler, _files(folder))
        return True
    if path == "/api/shamash/sites":
        j(handler, {"sites": _sites()})
        return True
    if path == "/api/shamash/status":
        # home: lets the screen read "~/..." file paths in replies as full paths (file cards).
        # Signed-in only, like every /api/ path; it widens nothing the file route serves.
        j(handler, {"mac": {"state": _mac_state()}, "update": _update(), "home": str(_home())})
        return True
    j(handler, {"error": "not found"}, status=404)
    return True

"""Shamash screen: the Bots page's data (redesign part 2, Dec 3 2026). Read-only.

  GET /api/shamash/bots   every bot in every profile, for the Bots page and the bot message pop-ups.

A bot = one profile + its routines. A routine = an engine scheduled job whose name starts with
"[bot:<name>]" (e.g. "[bot:sites-watch] watch sites"), so bots stay plain engine jobs and keep working
with engine updates. Extra words for the page come from files the bot's installer writes in that
profile's home:
  bots/<name>/bot.json     title, what it does, Shabbos rest, daily message cap (plain words)
  bots/<name>/state.json   the routine's own memory (last result, lines sent today, sites down now)
  bots/<name>/paused.json  pause marker: the routine paused itself after 3 failed runs
Run results come from the engine's own job record (jobs.json) and run notes (cron/output/<id>/*.md).
Switching a routine On/Off goes through the screen's existing job routes (/api/crons/pause|resume),
never through here. Every /api/ path is behind the screen's sign-in.
"""
from __future__ import annotations

import json
import os
import re
import time
from pathlib import Path

from api.helpers import j

_BOT_RE = re.compile(r"^\[bot:([a-z0-9][a-z0-9_-]{0,40})\]\s*(.*)$", re.I)
_MAX_NOTES = 40          # newest run notes looked at per routine
_MAX_MESSAGES = 6        # newest messages returned per routine


def _read_json(p: Path, default=None):
    try:
        if p.is_file() and p.stat().st_size < 512 * 1024:
            return json.loads(p.read_text(encoding="utf-8-sig"))
    except Exception:
        pass
    return default


def _ts(v) -> float:
    try:
        from datetime import datetime, timezone
        d = datetime.fromisoformat(str(v).replace("Z", "+00:00"))
        if d.tzinfo is None:
            d = d.replace(tzinfo=timezone.utc)
        return d.timestamp()
    except Exception:
        return 0.0


def _today() -> str:
    """Joseph's calendar day (New York), the same day the bot scripts count their daily cap by."""
    try:
        from datetime import datetime
        from zoneinfo import ZoneInfo
        return datetime.now(ZoneInfo("America/New_York")).strftime("%Y-%m-%d")
    except Exception:
        return time.strftime("%Y-%m-%d")


def _profiles() -> list:
    """[(profile name, home Path)] for every live profile, the active one first."""
    out, seen = [], set()
    try:
        from api.profiles import get_active_profile_name, get_hermes_home_for_profile, list_profiles_api
        try:
            from api.profiles import is_live_profile_home_for_reads
        except Exception:
            is_live_profile_home_for_reads = None
        names = [get_active_profile_name() or "default"]
        for row in list_profiles_api() or []:
            if isinstance(row, dict) and row.get("name"):
                names.append(str(row["name"]))
        for n in names:
            if n.casefold() in seen:
                continue
            seen.add(n.casefold())
            home = Path(get_hermes_home_for_profile(n))
            if is_live_profile_home_for_reads is not None:
                try:
                    if not is_live_profile_home_for_reads(home, owner_profile=n):
                        continue
                except TypeError:
                    if not is_live_profile_home_for_reads(home):
                        continue
            out.append((n, home))
    except Exception:
        h = os.environ.get("HERMES_HOME")
        out = [("default", Path(h) if h else Path(os.path.expanduser("~")) / ".hermes")]
    return out


def _plain_every(minutes: int) -> str:
    if minutes <= 0:
        return "Now and then"
    if minutes % 1440 == 0:
        d = minutes // 1440
        return "Every day" if d == 1 else "Every %d days" % d
    if minutes % 60 == 0:
        h = minutes // 60
        return "Every hour" if h == 1 else "Every %d hours" % h
    return "Every minute" if minutes == 1 else "Every %d minutes" % minutes


def _clock(h: int, m: int) -> str:
    ap = "AM" if h < 12 else "PM"
    hh = h % 12 or 12
    return "%d:%02d %s" % (hh, m, ap)


def _plain_schedule(job: dict) -> str:
    s = job.get("schedule") or {}
    kind = s.get("kind")
    if kind == "interval":
        try:
            return _plain_every(int(s.get("minutes") or 0))
        except (TypeError, ValueError):
            pass
    if kind == "cron":
        expr = str(s.get("expr") or s.get("cron") or "").split()
        if len(expr) == 5 and expr[2:] == ["*", "*", "*"] and expr[0].isdigit() and expr[1].isdigit():
            return "Every day at " + _clock(int(expr[1]), int(expr[0]))
        if len(expr) == 5 and expr[0].startswith("*/") and expr[1:] == ["*", "*", "*", "*"]:
            try:
                return _plain_every(int(expr[0][2:]))
            except ValueError:
                pass
    if kind == "once":
        return "Once"
    return str(job.get("schedule_display") or s.get("display") or "On a schedule")


def _notes(home: Path, job_id: str) -> list:
    """Newest run notes first: [{"at": epoch, "kind": "sent"|"quiet"|"failed", "text": str}]."""
    if not re.fullmatch(r"[A-Za-z0-9_-]{1,64}", job_id or ""):
        return []
    d = home / "cron" / "output" / job_id
    try:
        files = sorted((p for p in d.iterdir() if p.suffix == ".md" and not p.is_symlink()), key=lambda p: p.name, reverse=True)[:_MAX_NOTES]
    except OSError:
        return []
    out = []
    for p in files:
        try:
            st = p.stat()
            if st.st_size > 64 * 1024:
                continue
            t = p.read_text(encoding="utf-8", errors="replace")
        except OSError:
            continue
        if "**Status:** silent" in t:
            kind, text = "quiet", ""
        elif "**Status:** script failed" in t or "**Status:** blocked" in t:
            kind, text = "failed", ""
        elif "\n---\n" in t:
            kind, text = "sent", t.split("\n---\n", 1)[1].strip()
        else:
            kind, text = "quiet", ""
        out.append({"at": int(st.st_mtime), "kind": kind, "text": text[:2000]})
    return out


def _result_words(job: dict, state: dict, marker: dict | None, last_note: dict | None) -> str:
    if marker:
        return "Did not work, 3 runs in a row"
    status = str(job.get("last_status") or "")
    if not job.get("last_run_at"):
        return "Has not run yet"
    if status in ("error", "failed") or (last_note and last_note["kind"] == "failed"):
        why = str(state.get("last_error") or "").strip()
        return "Did not work" + (": " + why if why else "")
    res = str(state.get("last_result") or "")
    if res == "held":
        return "Resting for Shabbos or Yom Tov"
    if last_note and last_note["kind"] == "sent":
        n = len([x for x in last_note["text"].splitlines() if x.strip()])
        return "Sent 1 message" if n == 1 else "Sent %d messages" % n
    if status == "delivery_failed":
        return "Ran, but the message did not go out"
    return "Nothing changed"


def _bots() -> dict:
    from api.profiles import get_active_profile_name
    active = get_active_profile_name() or "default"
    bots = {}
    for prof, home in _profiles():
        data = _read_json(home / "cron" / "jobs.json", {})
        jobs = data.get("jobs", []) if isinstance(data, dict) else []
        for job in jobs:
            if not isinstance(job, dict):
                continue
            m = _BOT_RE.match(str(job.get("name") or ""))
            if not m:
                continue
            name = m.group(1).lower()
            key = prof + "/" + name
            bdir = home / "bots" / name
            if key not in bots:
                man = _read_json(bdir / "bot.json", {}) or {}
                bots[key] = {
                    "name": name, "profile": prof, "active_profile": prof == active,
                    "title": str(man.get("title") or name.replace("-", " ").capitalize()),
                    "what": str(man.get("what") or ""),
                    "routines": [],
                    "_man": man,
                }
            man = bots[key]["_man"]
            state = _read_json(bdir / "state.json", {}) or {}
            marker = _read_json(bdir / "paused.json", None)
            if not isinstance(marker, dict):
                marker = None
            if marker and bool(job.get("enabled", True)):
                # switched back on since the routine paused itself: its next run clears the marker
                at, back = _ts(marker.get("at")), _ts(job.get("bot_resumed_at"))
                if marker.get("engine_paused") or (at and back and back > at):
                    marker = None
            label = (m.group(2) or "").strip() or "routine"
            rman = ((man.get("routines") or {}).get(label) or {}) if isinstance(man.get("routines"), dict) else {}
            notes = _notes(home, str(job.get("id") or ""))
            msgs = [n for n in notes if n["kind"] == "sent"][:_MAX_MESSAGES]
            today = _today()
            sent_today = int(state.get("sent_today") or 0) if state.get("day") == today else 0
            bots[key]["routines"].append({
                "id": job.get("id"),
                "label": label[:1].upper() + label[1:],
                "what": str(rman.get("what") or ""),
                "schedule": _plain_schedule(job),
                "on": bool(job.get("enabled", True)) and str(job.get("state") or "") != "paused",
                "paused_reason": str(job.get("paused_reason") or ""),
                "last_run_at": job.get("last_run_at"),
                "next_run_at": job.get("next_run_at") if job.get("enabled", True) else None,
                "last_status": job.get("last_status"),
                "result": _result_words(job, state, marker, notes[0] if notes else None),
                "failure_streak": int(job.get("failure_streak") or 0),
                "bot_resumed_at": job.get("bot_resumed_at"),
                "self_paused": bool(marker),
                "self_paused_reason": str((marker or {}).get("reason") or ""),
                "self_paused_at": (marker or {}).get("at"),
                "shabbos": bool(man.get("shabbos", True)),
                "daily_cap": man.get("daily_cap"),
                "sent_today": sent_today,
                "down_now": [str(x) for x in (state.get("down_now") or [])][:30],
                "messages": msgs,
            })
    out = []
    for b in bots.values():
        b.pop("_man", None)
        out.append(b)
    out.sort(key=lambda b: (not b["active_profile"], b["title"].lower()))
    return {"bots": out, "active_profile": active, "now": int(time.time())}


def handle(handler, parsed) -> bool:
    try:
        data = _bots()
    except Exception as e:
        data = {"bots": [], "error": type(e).__name__}
    j(handler, data)
    return True

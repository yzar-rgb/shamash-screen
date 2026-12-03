# Shamash screen

This branch (`shamash`) is the Shamash chat screen: Hermes WebUI (MIT, by the Hermes Web UI Contributors) with Shamash's name and look.

- `rebrand.py`: re-runnable. On a fresh upstream checkout it renames every visible "Hermes" to "Shamash", builds in the look (`look/`), adds Settings > About > Open-source licenses (`licenses.html`), and points the update checker at this fork. `python3 shamash/rebrand.py --check` lists anything left.
- Kept on purpose: header names the engine expects (`X-Hermes-...`), lowercase code names (`~/.hermes`, `hermes-skin`, the `hermes` command), and the licenses page, which names the original projects.
- Upstream base: nesquena/hermes-webui 4a4da34 (tag `upstream-4a4da34`; full id in `UPSTREAM_PIN`, read by the weekly update helper). To move to a newer upstream: read it first, merge it here, run `rebrand.py`, test, tag, update `UPSTREAM_PIN`.
- `ui/`: the looks (6: Glow, Quiet Flame, Candlelight, Desk, Auto, Paper), Home, and since Dec 2, 2026 the Claude-style layout v2 (`layout.js/.css`): left bar (New chat, Search, Customize, Chats, Projects, Sites, Scheduled, Files, Recents, account menu), phone drawer, Settings pages (General, Voice, Usage, Sign-in & privacy, Mac, Advanced), retired items hidden (code stays; `localStorage['shamash-layout-retired-show']='1'` shows them).
- `api/shamash_extra.py`: read-only owner routes `/api/shamash/sites` and `/api/shamash/status` (wired in by `rebrand.py`).

The original LICENSE stays as it is.

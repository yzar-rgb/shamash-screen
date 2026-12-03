#!/usr/bin/env python3
"""Shamash rebrand for the screen (fork of hermes-webui, MIT).

Re-runnable: run it on a fresh upstream checkout to get the Shamash screen again.
    python3 shamash/rebrand.py            # apply
    python3 shamash/rebrand.py --check    # list visible "Hermes" left (exit 1 if any)

What it does (looks and words only; no behaviour changes):
  1. Every user-visible "Hermes" in the screen becomes "Shamash" (all languages).
     Kept as-is on purpose: HTTP header names (X-Hermes-...) the engine expects,
     lowercase code names (hermes-skin, ~/.hermes, the `hermes` command), and the
     licenses page, which must name the original projects.
  2. The Shamash look is built in: Shamash skin by default, green flame logo and icons,
     Geist font, app name and colours.
  3. Settings > About: "Open-source licenses" (Hermes Agent and Hermes WebUI, MIT).
  4. The update checker looks at our fork (yzar-rgb/shamash-screen), never upstream.
"""
import json
import pathlib
import re
import shutil
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
HERE = ROOT / "shamash"
FORK = "yzar-rgb/shamash-screen"

# Files whose strings reach the screen (UI, server-made pages, error messages).
TARGETS = (
    sorted((ROOT / "static").glob("*.js"))
    + sorted((ROOT / "static").glob("*.html"))
    + sorted((ROOT / "static").glob("*.css"))
    + [ROOT / "static" / "manifest.json"]
    + sorted((ROOT / "api").glob("*.py"))
    + [ROOT / "server.py", ROOT / "bootstrap.py", ROOT / "ctl.sh", ROOT / "start.sh"]
)

PHRASES = [  # longest first, so "Hermes WebUI" doesn't become "Shamash WebUI"
    (r"\bHermes Web ?UI\b", "Shamash"),
    (r"\bHermes[- ]Agent\b", "Shamash engine"),
    (r"\bHermes agent\b", "Shamash engine"),
    (r"\bHermes Gateway\b", "Shamash gateway"),
    (r"\bHermes gateway\b", "Shamash gateway"),
    (r"\bHermes Dashboard\b", "Shamash dashboard"),
    (r"\bHermes dashboard\b", "Shamash dashboard"),
    (r"\bHermes CLI\b", "Shamash command line"),
    # the word alone; never in header names like X-Hermes-CSRF-Token
    (r"(?<!X-)\bHermes\b", "Shamash"),
]
URLS = [
    ("nesquena/hermes-webui", FORK),
    ("https://get-hermes.ai/", f"https://github.com/{FORK}"),
]


CMDS = r"(model|auth|tools|setup|update|login|config|gateway|doctor|plugins|computer-use|dashboard|skills|profile|cron|mcp|chat)"
UI_ONLY = [  # lowercase words, only in the browser files (the server also runs some of these commands)
    (r"official hermes dashboard", "official Shamash dashboard"),
    (r"so hermes /insights includes", "so /insights includes"),
    (r"\bhermes " + CMDS + r"\b", r"shamash \1"),
]
MSG_CMDS = [  # server messages: only quoted commands, never the ones it runs
    (r"([`'])hermes " + CMDS + r"\b", r"\1shamash \2"),
]


def rebrand_text(text: str, ui: bool = False) -> str:
    for pat, rep in (UI_ONLY if ui else MSG_CMDS):
        text = re.sub(pat, rep, text)
    for pat, rep in PHRASES:
        text = re.sub(pat, rep, text)
    for a, b in URLS:
        text = text.replace(a, b)
    return text


def leftovers():
    """Visible-looking 'Hermes' left in the target files."""
    hits = []
    for f in TARGETS:
        if not f.exists():
            continue
        for n, line in enumerate(f.read_text(encoding="utf-8").splitlines(), 1):
            for m in re.finditer(r"\bHermes\b", line):
                if line[max(0, m.start() - 2):m.start()] == "X-":
                    continue
                hits.append(f"{f.relative_to(ROOT)}:{n}: {line.strip()[:120]}")
    return hits


def copy_look():
    look = HERE / "look"
    dst = ROOT / "static" / "shamash"
    dst.mkdir(exist_ok=True)
    for p in look.iterdir():
        if p.suffix == ".js":   # the add-on served from /extensions/; built in, it lives next to the page
            (dst / p.name).write_text(p.read_text().replace("/extensions/", "static/shamash/"))
        elif p.suffix == ".css":
            (dst / p.name).write_text(p.read_text().replace("/extensions/", ""))
        else:
            shutil.copy2(p, dst / p.name)
    shutil.copy2(HERE / "licenses.html", dst / "licenses.html")
    for p in sorted((HERE / "ui").glob("*")):   # looks, home, layout (and their fonts)
        if p.is_file():
            shutil.copy2(p, dst / p.name)
    s = ROOT / "static"
    for src, name in [("flame.svg", "favicon.svg"), ("flame.svg", "favicon-512.svg"),
                      ("flame-32.png", "favicon-32.png"), ("flame-192.png", "favicon-192.png"),
                      ("flame-512.png", "favicon-512.png"), ("flame-180.png", "apple-touch-icon.png"),
                      ("flame.ico", "favicon.ico")]:
        shutil.copy2(look / src, s / name)
    m = json.loads((s / "manifest.json").read_text())
    m["name"] = m["short_name"] = "Shamash"
    m["description"] = "Shamash"
    m["background_color"] = m["theme_color"] = "#0D0F0E"
    for sc in m.get("shortcuts", []):
        sc["description"] = "Open Shamash ready for a new chat"
    (s / "manifest.json").write_text(json.dumps(m, indent=2) + "\n")


UI_PARTS = ["looks", "home", "layout"]   # shamash/ui/<name>.css + .js, loaded after the page's own scripts
FLAME_IMG = '<img class="shamash-mark" src="static/shamash/flame.svg" width="72" height="72" alt="">'


def patch_index():
    p = ROOT / "static" / "index.html"
    t = p.read_text(encoding="utf-8")
    # built-in look: stylesheet + script (no extension settings needed)
    if "static/shamash/shamash.css" not in t:
        t = t.replace("</head>", '<link rel="stylesheet" href="static/shamash/shamash.css?v=__WEBUI_VERSION__">\n</head>', 1)
    for name in UI_PARTS:
        tag_css = f'<link rel="stylesheet" href="static/shamash/{name}.css?v=__WEBUI_VERSION__">'
        tag_js = f'<script src="static/shamash/{name}.js?v=__WEBUI_VERSION__" defer></script>'
        if tag_css not in t:
            t = t.replace("</head>", tag_css + "\n</head>", 1)
        if tag_js not in t:
            t = t.replace("</body>", tag_js + "\n</body>", 1)
    if "static/shamash/shamash.js" not in t:
        t = t.replace('<script src="static/boot.js?v=__WEBUI_VERSION__" defer></script>',
                      '<script src="static/boot.js?v=__WEBUI_VERSION__" defer></script>\n'
                      '<script src="static/shamash/shamash.js?v=__WEBUI_VERSION__" defer></script>', 1)
    # Shamash skin known before first paint (no colour flash), and the default when none chosen
    if "shamash:1" not in t:
        t = t.replace("skins={codex:1,", "skins={shamash:1,codex:1,", 1)
    # empty-chat logo: green flame instead of the caduceus
    t = re.sub(r'<div class="empty-logo"><svg .*?</svg></div>',
               f'<div class="empty-logo shamash-logo">{FLAME_IMG}</div>', t, count=1, flags=re.S)
    # Help pane -> About: licenses card first, docs card points at our fork
    if 'id="shamashLicensesCard"' not in t:
        card = (
            '<div class="help-card" id="shamashLicensesCard">\n'
            '                <div class="help-card-icon" aria-hidden="true">'
            '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" '
            'stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>'
            '<path d="M14 2v6h6"/><path d="M8 13h8"/><path d="M8 17h5"/></svg></div>\n'
            '                <div class="help-card-body">\n'
            '                  <div class="help-card-title">Open-source licenses</div>\n'
            '                  <div class="help-card-desc">Shamash is built on open-source software. See who made it and the license terms.</div>\n'
            '                  <a href="static/shamash/licenses.html" target="_blank" rel="noopener" class="help-card-link"><span>Open licenses</span></a>\n'
            '                </div>\n'
            '              </div>\n'
            '              ')
        t = t.replace('<div class="help-cards">\n              ', '<div class="help-cards">\n              ' + card, 1)
    p.write_text(t, encoding="utf-8")


def patch_i18n():
    p = ROOT / "static" / "i18n.js"
    t = p.read_text(encoding="utf-8")
    # English: Settings > About (the other languages keep their own word for Help)
    if "settings_tab_help: 'About'," not in t:  # only once, only English (the first block)
        t = t.replace("settings_tab_help: 'Help',", "settings_tab_help: 'About',", 1)
    p.write_text(t, encoding="utf-8")


def patch_version_chips():
    p = ROOT / "static" / "panels.js"
    t = p.read_text(encoding="utf-8")
    t = t.replace("const desc=(plugin&&plugin.description)?esc(plugin.description):",
                  "const desc=(plugin&&plugin.description)?esc(String(plugin.description).replace(/\\bHermes( Agent)?\\b/g,'Shamash').replace(/\\bhermes (auth|tools|gateway|model|setup)\\b/g,'shamash $1')):", 1)
    short = "${String(chanVer).replace(/^upstream-[0-9a-f]+-\\d+-g/, '').replace(/-dirty.*$/, '')}"
    t = t.replace("`WebUI: ${chanVer} · Experimental`", "`Screen: " + short + " · Experimental`")
    t = t.replace("`WebUI: ${chanVer}`", "`Screen: " + short + "`")
    t = t.replace("`Agent: ${agentVersion}`", "`Engine: ${agentVersion}`")
    p.write_text(t, encoding="utf-8")


# ---------------------------------------------------------------- engine words the screen shows
# Text made by the engine (error messages, slash-command descriptions) reaches the screen as
# data, so the file rules above never see it. This small module, written into api/, rewrites
# only what is shown: the `hermes <cmd>` command, the product name and the data-folder path.
# (The upstream name is spelled [H]ermes / [h]ermes here so the rules above leave this file alone.)
WORDS_MODULE = '''"""Shamash: engine text shown on the screen, in Shamash words (written by shamash/rebrand.py)."""
import re

_N = "[H]ermes"
_CMDS = r"(model|auth|tools|setup|update|login|config|gateway|doctor|plugins|computer-use|dashboard|skills|profile|cron|mcp|status|chat|logs|sessions|insights|version|uninstall)"
_RULES = [
    (re.compile(r"\\b[h]ermes((?: -p \\S+)? " + _CMDS + r")\\b"), r"shamash\\1"),
    (re.compile(r"~/\\.[h]ermes/(skills|scripts|plugins|personalities|memories|profiles|logs|cron)/?"), r"the Shamash \\1 folder"),
    (re.compile(r"~/\\.[h]ermes/([\\w.-]+)"), r"\\1 in the Shamash data folder"),
    (re.compile(r"~/\\.[h]ermes\\b/?"), "the Shamash data folder"),
    (re.compile(r"(?<![~\\w/])\\.[h]ermes/([\\w-]+)/?"), r"the \\1 folder"),
    (re.compile(r"\\$?[H]ERMES_HOME\\b"), "the Shamash data folder"),
    (re.compile(r"\\b" + _N + r" Web ?UI\\b"), "Shamash"),
    (re.compile(r"\\b" + _N + r"[- ][Aa]gent\\b"), "Shamash engine"),
    (re.compile(r"\\b" + _N + r" (Gateway|gateway)\\b"), "Shamash gateway"),
    (re.compile(r"\\b" + _N + r" CLI\\b"), "Shamash command line"),
    (re.compile(r"(?<!X-)\\b" + _N + r"\\b"), "Shamash"),
]


def shamash_words(text):
    """Display text only: never use the result as a command, path or setting."""
    if not isinstance(text, str) or not re.search("(?i)[h]ermes", text):
        return text
    for pat, rep in _RULES:
        text = pat.sub(rep, text)
    return text
'''


def write_words_module():
    (ROOT / "api" / "shamash_words.py").write_text(WORDS_MODULE, encoding="utf-8")


def patch_engine_text():
    """Engine error text (chat error bubble) and slash-command descriptions, display only."""
    imp = "from api.shamash_words import shamash_words as _shamash_words\n"
    p = ROOT / "api" / "streaming.py"
    t = p.read_text(encoding="utf-8")
    if "_shamash_words(" not in t:
        old = ("    _message = str(message or '')\n"
               "    _safe_message = _redact_text(_message).strip() if _message else ''\n")
        new = ("    _message = _shamash_words(str(message or ''))\n"
               "    hint = _shamash_words(hint)\n"
               "    _safe_message = _redact_text(_message).strip() if _message else ''\n")
        if old not in t:
            sys.exit("rebrand: _provider_error_payload changed upstream; update patch_engine_text")
        t = t.replace(old, new, 1)
        t = t.replace("from api.config import (", imp + "from api.config import (", 1)
    p.write_text(t, encoding="utf-8")
    p = ROOT / "api" / "commands.py"
    t = p.read_text(encoding="utf-8")
    if "_shamash_words(" not in t:
        for old in ("'description': cmd.description,",
                    "'description': str(cmd_info.get('description', 'Plugin command')),"):
            if old not in t:
                sys.exit("rebrand: api/commands.py changed upstream; update patch_engine_text")
            val = old[len("'description': "):-1]
            t = t.replace(old, f"'description': _shamash_words({val}),", 1)
        t = t.replace("import threading\n", "import threading\n" + imp, 1)
    p.write_text(t, encoding="utf-8")


# ---------------------------------------------------------------- rarer shown words
README_URL = f"https://github.com/{FORK}/blob/shamash/shamash/README.md"

I18N_EXACT = [  # (old, new): whole values, every language where they appear
    # English
    ("no_personalities: 'No personalities found (add them to ~/.hermes/personalities/)'",
     "no_personalities: 'No personalities found (add them to your Shamash personalities folder)'"),
    ("insights_skill_usage_footer: 'Counts from ~/.hermes/skills/'",
     "insights_skill_usage_footer: 'Counts from your Shamash skills folder'"),
    ("cron_script_path_hint: 'Resolved under ~/.hermes/scripts/ unless an absolute path. Edit the script file on the server to change behavior.'",
     "cron_script_path_hint: 'Looked up in your Shamash scripts folder unless it is a full path. Edit the script file on the computer to change what it does.'"),
    ("password_env_var_locked: 'The HERMES_WEBUI_PASSWORD environment variable is currently set and takes precedence. Unset it and restart the server to manage the password from here.'",
     "password_env_var_locked: 'A password is set in the Shamash password setting where Shamash starts, and it takes precedence. Remove it there and restart Shamash to manage the password from here.'"),
    ("password_env_var_locked_placeholder: 'Locked: HERMES_WEBUI_PASSWORD env var is set'",
     "password_env_var_locked_placeholder: 'Locked: set in the Shamash password setting'"),
]
# Other languages: the folder path and the setting name become a short neutral label.
I18N_SUBS = [
    (r"~/\.hermes/(skills|scripts|personalities)/", r"Shamash › \1"),
    (r"HERMES_WEBUI_PASSWORD", "«Shamash password»"),
]


def patch_rare_words():
    p = ROOT / "static" / "i18n.js"
    t = p.read_text(encoding="utf-8")
    for old, new in I18N_EXACT:
        t = t.replace(old, new)
    for pat, rep in I18N_SUBS:
        t = re.sub(pat, rep, t)
    p.write_text(t, encoding="utf-8")
    # the same hint's English fallback, written into panels.js
    p = ROOT / "static" / "panels.js"
    t = p.read_text(encoding="utf-8")
    t = t.replace("'Resolved under ~/.hermes/scripts/ unless an absolute path. Edit the script file on the server to change behavior.'",
                  "'Looked up in your Shamash scripts folder unless it is a full path. Edit the script file on the computer to change what it does.'")
    t = t.replace("const docsHref = 'https://github.com/" + FORK + "/blob/master/docs/docker.md#scheduled-jobs-and-the-gateway-daemon';",
                  "const docsHref = '" + README_URL + "';")
    # plain words (B13): Insights cards
    t = t.replace("LLM Wiki", "Knowledge wiki")
    t = t.replace('<div class="system-health-sub">Current VPS resource usage</div>',
                  '<div class="system-health-sub">Computer usage right now</div>')
    p.write_text(t, encoding="utf-8")
    # the env-var lock text inside the page, and the server's answer when it is set
    p = ROOT / "static" / "index.html"
    t = p.read_text(encoding="utf-8")
    t = t.replace("The HERMES_WEBUI_PASSWORD environment variable is currently set and takes precedence. Unset it and restart the server to manage the password from here.",
                  "A password is set in the Shamash password setting where Shamash starts, and it takes precedence. Remove it there and restart Shamash to manage the password from here.")
    # Help & about links: docs -> our README (the upstream docs name the upstream product), no 404s
    t = t.replace(f'href="https://github.com/{FORK}/blob/master/docs/advanced-chat-setup.md#gateway-session-connection"',
                  f'href="{README_URL}"')
    t = t.replace(f'<a href="https://github.com/{FORK}" target="_blank" rel="noopener noreferrer" class="help-card-link">\n'
                  '                    <span data-i18n="settings_help_docs_link">',
                  f'<a href="{README_URL}" target="_blank" rel="noopener noreferrer" class="help-card-link">\n'
                  '                    <span data-i18n="settings_help_docs_link">')
    t = t.replace(f'href="https://github.com/{FORK}/issues"', f'href="https://github.com/{FORK}"')
    p.write_text(t, encoding="utf-8")
    p = ROOT / "api" / "routes.py"
    t = p.read_text(encoding="utf-8")
    t = t.replace('"HERMES_WEBUI_PASSWORD env var is set — it overrides the settings password. "\n'
                  '                    "Unset the env var and restart the server before changing the password here.",',
                  '"A password is set where Shamash starts, and it overrides the settings password. "\n'
                  '                    "Remove it there and restart Shamash before changing the password here.",')
    p.write_text(t, encoding="utf-8")


# ---------------------------------------------------------------- sign-in page in the Shamash look
# Looks only: the form, the passkey button, the SSO link, the error line and login.js are untouched.
# /static/ is served signed out, so the font and the flame load from there (relative, like login.js).
LOGIN_CSS = """<style>
@font-face{font-family:Geist;src:url(static/shamash/Geist-Variable.woff2) format("woff2");font-weight:100 900;font-style:normal;font-display:swap}
*{box-sizing:border-box;margin:0;padding:0}
html{background:#0D0F0E}
body{background:#0D0F0E;color:#E8ECEA;font-family:Geist,-apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif;
  -webkit-font-smoothing:antialiased;letter-spacing:-.005em;min-height:100vh;min-height:100dvh;
  display:flex;align-items:center;justify-content:center;padding:24px 16px}
.card{background:#141716;border:1px solid rgba(255,255,255,.07);border-radius:16px;padding:36px 32px 32px;
  width:100%;max-width:340px;text-align:center;box-shadow:0 12px 40px rgba(0,0,0,.45)}
.logo{width:56px;height:56px;margin:0 auto 14px;display:flex;align-items:center;justify-content:center;
  border-radius:14px;background:radial-gradient(circle at 50% 55%,rgba(63,180,140,.22),rgba(63,180,140,0) 70%)}
.logo img{width:40px;height:40px;display:block}
h1{font-size:19px;font-weight:600;letter-spacing:-.02em;margin-bottom:4px}
.sub{font-size:13px;color:#8A938F;margin-bottom:24px}
input{width:100%;padding:11px 14px;border-radius:10px;border:1px solid rgba(255,255,255,.1);
  background:rgba(255,255,255,.035);color:#E8ECEA;font:inherit;font-size:15px;outline:none;margin-bottom:14px;
  transition:border-color .15s,box-shadow .15s}
input::placeholder{color:#6B746F}
input:focus{border-color:rgba(63,180,140,.6);box-shadow:0 0 0 3px rgba(63,180,140,.15)}
button{width:100%;padding:11px;border-radius:10px;border:1px solid #3FB48C;background:#3FB48C;
  color:#0D0F0E;font:inherit;font-size:15px;font-weight:600;cursor:pointer;transition:background .15s,border-color .15s}
button:hover{background:#4CC59B;border-color:#4CC59B}
button:focus-visible,.oidc-login:focus-visible{outline:2px solid #3FB48C;outline-offset:2px}
.oidc-login{display:block;margin-top:10px;padding:11px;border-radius:10px;text-decoration:none;
  background:rgba(255,255,255,.035);border:1px solid rgba(63,180,140,.4);color:#3FB48C;
  font-size:15px;font-weight:600;cursor:pointer;transition:background .15s}
.oidc-login:hover{background:rgba(63,180,140,.1)}
.passkey-login{margin-top:10px;background:rgba(255,255,255,.035);border-color:rgba(63,180,140,.4);color:#3FB48C}
.passkey-login:hover{background:rgba(63,180,140,.1);border-color:rgba(63,180,140,.6)}
.err{color:#F07A6A;font-size:13px;margin-top:12px;display:none}
</style></head><body>"""
LOGIN_LOGO = '<div class="logo"><img src="static/shamash/flame.svg" alt="" width="40" height="40"></div>'


def patch_login_page():
    p = ROOT / "api" / "routes.py"
    t = p.read_text(encoding="utf-8")
    start = t.find('_LOGIN_PAGE_HTML = """<!doctype html>')
    end = t.find('</html>"""', start)
    if start < 0 or end < 0:
        sys.exit("rebrand: login page template not found in api/routes.py; update patch_login_page")
    page = t[start:end]
    new = re.sub(r"<style>.*?</style></head><body>", lambda m: LOGIN_CSS, page, count=1, flags=re.S)
    new = new.replace('<div class="logo">{{BOT_NAME_INITIAL}}</div>', LOGIN_LOGO, 1)
    if '<meta name="theme-color"' not in new:
        new = new.replace('<meta name="viewport" content="width=device-width,initial-scale=1">',
                          '<meta name="viewport" content="width=device-width,initial-scale=1">'
                          '<meta name="theme-color" content="#0D0F0E">', 1)
    p.write_text(t[:start] + new + t[end:], encoding="utf-8")



UPDATE_DESC = ("Leave this off. Shamash is updated for you, only after each new version is checked. "
               "On = shows updates from the original open-source project, which nobody has checked.")
UPDATE_DESC_JS = "'" + UPDATE_DESC.replace("'", "\\'") + "'"


def patch_update_labels():
    """Update banner and 'What's new' say Screen / Engine, not WebUI / Agent."""
    p = ROOT / "static" / "panels.js"
    t = p.read_text(encoding="utf-8")
    for fn in ("formatUpdateError", "formatUpdatePart"):
        t = t.replace(f"{fn}('WebUI',", f"{fn}('Screen',").replace(f"{fn}('Agent',", f"{fn}('Engine',")
    t = t.replace("noGitParts.push('WebUI')", "noGitParts.push('Screen')").replace("noGitParts.push('Agent')", "noGitParts.push('Engine')")
    p.write_text(t, encoding="utf-8")
    p = ROOT / "static" / "ui.js"   # the update banner and its "What's new" links
    t = p.read_text(encoding="utf-8")
    t = t.replace("{key:'webui',label:'WebUI',", "{key:'webui',label:'Screen',").replace("{key:'agent',label:'Agent',", "{key:'agent',label:'Engine',")
    t = t.replace("_formatUpdateTargetStatus('WebUI',", "_formatUpdateTargetStatus('Screen',").replace("_formatUpdateTargetStatus('Agent',", "_formatUpdateTargetStatus('Engine',")
    p.write_text(t, encoding="utf-8")
    p = ROOT / "static" / "i18n.js"   # English Preferences wording (the first, English block only)
    t = p.read_text(encoding="utf-8")
    if "'Ignore engine updates'" not in t:   # only once, only English (the first block)
        t = t.replace("settings_label_ignore_agent_updates: 'Ignore Agent updates',", "settings_label_ignore_agent_updates: 'Ignore engine updates',", 1)
    for old in ("'Show a banner when newer versions of the WebUI or Agent are available. Runs a background git fetch periodically.'",
                "'Show a banner when a newer Shamash screen or engine is available. Checks in the background now and then.'"):
        t = t.replace(old, UPDATE_DESC_JS, 1)
    t = t.replace("settings_label_check_updates: 'Check for updates',", "settings_label_check_updates: 'Show update banner',", 1)
    p.write_text(t, encoding="utf-8")
    # Updates come only from our own forks, after a check (Joseph, Dec 2): the banner is OFF by default,
    # because the forks still carry the original project's release tags (untested code).
    p = ROOT / "api" / "config.py"
    t = p.read_text(encoding="utf-8")
    t = t.replace('"check_for_updates": True,  # check if webui/agent repos are behind upstream',
                  '"check_for_updates": False,  # Shamash: off; updates come from our forks after a check', 1)
    p.write_text(t, encoding="utf-8")
    p = ROOT / "static" / "index.html"
    t = p.read_text(encoding="utf-8")
    t = t.replace('data-i18n="settings_label_check_updates">Check for updates<', 'data-i18n="settings_label_check_updates">Show update banner<', 1)
    t = re.sub(r'(data-i18n="settings_desc_check_updates">)[^<]*<', lambda m: m.group(1) + UPDATE_DESC + "<", t, count=1)
    p.write_text(t, encoding="utf-8")
    p = ROOT / "api" / "updates.py"
    t = p.read_text(encoding="utf-8")
    t = t.replace("(('webui', 'WebUI'), ('agent', 'Agent'))", "(('webui', 'Screen'), ('agent', 'Engine'))")
    p.write_text(t, encoding="utf-8")


GATEWAY_WORDS = [  # the Scheduled jobs warning box, in plain words (no Docker / WebUI / env-var names)
    ("In Shamash, scheduled jobs require the Shamash gateway daemon. If this is a single-container Docker install, "
     "jobs can be created and run manually here, but scheduled ticks need a gateway container or `shamash gateway` "
     "running outside the WebUI.",
     "Scheduled jobs run on their own only while Shamash’s background helper (the gateway) is on, and it isn’t set up "
     "here yet. You can still make jobs and run them by hand. To turn it on, type `shamash gateway start` in Terminal."),
    ("The gateway is marked as configured, but its health metadata has gone stale. In Docker, scheduled jobs require "
     "a live gateway daemon that refreshes runtime metadata while ticking cron.",
     "Shamash’s background helper (the gateway) stopped checking in, so scheduled jobs may not run. "
     "Restart it: type `shamash gateway restart` in Terminal."),
    ("The gateway health endpoint is not reachable from WebUI. Verify the configured gateway URL env var "
     "(`GATEWAY_HEALTH_URL`, `HERMES_GATEWAY_HEALTH_URL`, `HERMES_API_URL`, or `HERMES_WEBUI_GATEWAY_BASE_URL`) "
     "points to a reachable gateway service and network path before relying on cron ticking.",
     "The screen can’t reach Shamash’s background helper (the gateway), so scheduled jobs may not run. "
     "Check that it’s running (`shamash gateway status` in Terminal) and that its address in the settings is right."),
    ("In Shamash, scheduled jobs require the Shamash gateway daemon to be running. Start the gateway container or "
     "`shamash gateway` before relying on offline scheduled runs.",
     "Scheduled jobs run on their own only while Shamash’s background helper (the gateway) is on. "
     "Start it: type `shamash gateway start` in Terminal."),
]


def patch_gateway_words():
    p = ROOT / "static" / "panels.js"
    t = p.read_text(encoding="utf-8")
    for old, new in GATEWAY_WORDS:
        t = t.replace(old, new)
    t = t.replace("'Gateway not configured'", "'Background helper is off'")
    p.write_text(t, encoding="utf-8")


EN_WORDS = [  # English (first block only): Preferences / System / Extensions wording without WebUI / Agent
    ("settings_extensions_meta: 'Browse, install, and manage WebUI extensions.',",
     "settings_extensions_meta: 'Browse, install, and manage add-ons for the screen.',"),
    ("settings_label_external_sessions: 'Show non-WebUI sessions',",
     "settings_label_external_sessions: 'Show chats from outside the screen',"),
    ("settings_desc_sync_insights: 'Mirrors WebUI token usage to state.db so /insights includes browser session data. Off by default.',",
     "settings_desc_sync_insights: 'Counts this screen\\'s usage in /insights too. Off by default.',"),
    ("settings_desc_ignore_agent_updates: 'Keep WebUI update checks on, but hide Agent update notices and skip Agent update fetches.',",
     "settings_desc_ignore_agent_updates: 'Keep checking for screen updates, but hide engine update notices and skip engine update checks.',"),
    ("settings_desc_shutdown_before_cmd: 'Gracefully stops the local WebUI server. Useful if you launched via ',",
     "settings_desc_shutdown_before_cmd: 'Safely stops this Shamash screen. Useful if you started it with ',"),
    ("Applies to WebUI updates only.',", "Applies to screen updates only.',"),
]


def patch_en_words():
    p = ROOT / "static" / "i18n.js"
    t = p.read_text(encoding="utf-8")
    for old, new in EN_WORDS:
        if new not in t:
            t = t.replace(old, new, 1)
    p.write_text(t, encoding="utf-8")


EN_PHRASES = [  # small phrases, only inside the English block of the word list
    ("send the original audio file to the agent instead", "send the original audio file to Shamash instead"),
    ("The agent can then transcribe it", "Shamash can then transcribe it"),
    ("send a message while the agent is running.", "send a message while Shamash is working."),
    ("Only active when non-WebUI sessions are enabled.", "Only active when chats from outside the screen are shown."),
    ("Similar to OpenWebUI; off by default", "Off by default"),
    (" before the WebUI is reachable again.", " before the screen is reachable again."),
    ("; the WebUI does not start or probe servers.", "; the screen does not start or check servers."),
    ("Extensions run in the WebUI browser origin", "Extensions run inside the screen\u2019s page"),
    ("Reload WebUI to apply", "Reload the page to apply"),
]


def patch_en_phrases():
    import re as _re
    p = ROOT / "static" / "i18n.js"
    t = p.read_text(encoding="utf-8")
    start = t.index("\n  en: {")
    m = _re.search(r"\n  '?[a-z]{2}(-[A-Za-z]+)?'?: \{", t[start + 5:])
    end = start + 5 + m.start() if m else len(t)
    block = t[start:end]
    for old, new in EN_PHRASES:
        block = block.replace(old, new)
    block = _re.sub(r"(?<![A-Za-z])WebUI\b", "Shamash", block)   # any other English "WebUI" (not OpenWebUI, not HERMES_WEBUI)
    t = t[:start] + block + t[end:]
    p.write_text(t, encoding="utf-8")
    p = ROOT / "static" / "panels.js"   # the extension on/off notice
    t = p.read_text(encoding="utf-8")
    t = t.replace("Reload WebUI to apply changes.", "Reload the page to apply changes.")
    p.write_text(t, encoding="utf-8")
    p = ROOT / "static" / "index.html"
    t = p.read_text(encoding="utf-8")
    t = t.replace("Extensions run in the WebUI browser origin", "Extensions run inside the screen\u2019s page")
    p.write_text(t, encoding="utf-8")

def patch_updates_off():
    """Updates off means off (Joseph, Dec 2): no manual "Check now" and no update apply while the banner
    setting is off, because our forks still carry the original project's release tags."""
    p = ROOT / "api" / "routes.py"
    t = p.read_text(encoding="utf-8")
    t = t.replace("""            if force:
                # Manual force-check bypasses auto-check toggle (#6082)
                pass
            else:
                return j(handler, {"disabled": True})""", """            return j(handler, {"disabled": True})  # Shamash: off means off, even for Check now""", 1)
    guard = 'if parsed.path in ("/api/updates/apply", "/api/updates/force", "/api/updates/clear_lock"):\n'
    add = ('        if not load_settings().get("check_for_updates", True):  # clear_lock can also run a full update\n'
           '            return bad(handler, "Updates are switched off: Shamash is updated for you after a check.", 403)  # Shamash\n')
    t = t.replace('        if parsed.path != "/api/updates/clear_lock" and not load_settings().get("check_for_updates", True):\n', add, 1)
    if add not in t:
        t = t.replace("    # ── Self-update (POST) ──\n    " + guard, "    # ── Self-update (POST) ──\n    " + guard + add, 1)
    p.write_text(t, encoding="utf-8")


def patch_pdf_preview():
    """PDF file cards (Joseph, Dec 2): the viewer is served by Shamash itself (a filter or a slow
    outside site left the card on "Loading PDF {0}..." forever), every card gives up on its own
    after 30 s with a download link, the file can be saved while it loads, and "{0}" is filled in."""
    src = HERE / "vendor" / "pdfjs" / "4.9.155"
    dst = ROOT / "static" / "vendor" / "pdfjs" / "4.9.155"
    dst.mkdir(parents=True, exist_ok=True)
    for f in ("pdf.min.mjs", "pdf.worker.min.mjs", "LICENSE"):
        shutil.copyfile(src / f, dst / f)
    p = ROOT / "static" / "ui.js"
    t = p.read_text(encoding="utf-8")
    t = t.replace(
        "${esc(typeof t==='function'?t('pdf_loading'):'Loading')} ${fname}...</div>`;",
        "${esc(typeof t==='function'?t('pdf_loading',ref.split('/').pop()||ref):'Loading')}</div>`;", 1)
    mark = "    // Shamash: the file can be saved while the preview loads; each card gives up on its own\n"
    if mark not in t:
        t = t.replace(
            "    const dlUrl=_mediaPreviewUrl(path,{download:true,snap:snap||undefined});\n    const loadPdf=(pdfjsLib)=>{",
            "    const dlUrl=_mediaPreviewUrl(path,{download:true,snap:snap||undefined});\n" + mark +
            "    el.insertAdjacentHTML('beforeend',` <a class=\"pdf-download-link\" href=\"${dlUrl}\" download=\"${esc(fname)}\">${t('pdf_download')} ↓</a>`);\n"
            "    const _shGiveUp=()=>{ if(el.isConnected&&el.classList.contains('pdf-preview-load')) el.outerHTML=`<div class=\"pdf-preview-fallback\"><a class=\"msg-media-link\" href=\"${dlUrl}\" download=\"${esc(fname)}\">📎 ${esc(fname)}</a><br><span style=\"color:var(--muted);font-size:12px\">${t('pdf_error')}</span></div>`; };\n"
            "    setTimeout(_shGiveUp,30000);\n"
            "    window.addEventListener('pdfjs-failed',_shGiveUp,{once:true});\n"
            "    const loadPdf=(pdfjsLib)=>{", 1)
    t = t.replace("const _pdfSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.9.155/build/pdf.min.mjs';",
                  "const _pdfSrc=new URL('static/vendor/pdfjs/4.9.155/pdf.min.mjs',document.baseURI).href; // Shamash: served by Shamash itself", 1)
    t = t.replace("const _pdfWorker='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.9.155/build/pdf.worker.min.mjs';",
                  "const _pdfWorker=new URL('static/vendor/pdfjs/4.9.155/pdf.worker.min.mjs',document.baseURI).href;", 1)
    onerr = "      s.onerror=()=>{ _pdfjsLoading=false; window.dispatchEvent(new Event('pdfjs-failed')); }; // Shamash\n"
    if onerr not in t:
        t = t.replace("      s.onload=()=>URL.revokeObjectURL(_pdfBlobUrl);\n", "      s.onload=()=>URL.revokeObjectURL(_pdfBlobUrl);\n" + onerr, 1)
    for need in ("t('pdf_loading',ref.split", mark, "static/vendor/pdfjs/4.9.155/pdf.min.mjs", "static/vendor/pdfjs/4.9.155/pdf.worker.min.mjs", onerr):
        if need not in t:
            raise SystemExit("patch_pdf_preview: upstream PDF code changed, look again: " + need[:50])
    p.write_text(t, encoding="utf-8")


# ---------------------------------------------------------------- Shamash routes (redesign part 1)
# /api/shamash/sites and /api/shamash/status for the Claude-style shell (Sites page, "Mac connected"
# tag, "Update ready" line). Read-only, behind the screen's own sign-in like every /api/ path.
EXTRA_HOOK = (
    '    if parsed.path.startswith("/api/shamash/"):\n'
    '        from api.shamash_extra import handle as _shamash_extra\n'
    '        return _shamash_extra(handler, parsed)\n\n'
)


def patch_extra_routes():
    shutil.copy2(HERE / "api" / "shamash_extra.py", ROOT / "api" / "shamash_extra.py")
    shutil.copy2(HERE / "api" / "shamash_bots.py", ROOT / "api" / "shamash_bots.py")   # Bots page data (part 2)
    p = ROOT / "api" / "routes.py"
    t = p.read_text(encoding="utf-8")
    if "api.shamash_extra" not in t:
        anchor = ('    proxy_result = _handle_extension_sidecar_proxy(handler, parsed, "GET")\n'
                  '    if proxy_result is not False:\n'
                  '        return proxy_result\n\n')
        i = t.find('def handle_get(handler, parsed) -> bool:')
        k = t.find(anchor, i)
        if i < 0 or k < 0:
            raise SystemExit("patch_extra_routes: upstream handle_get changed, look again")
        k += len(anchor)
        t = t[:k] + EXTRA_HOOK + t[k:]
        p.write_text(t, encoding="utf-8")


CDN_FILES = ("xterm@5.3.0/css/xterm.css", "prismjs@1.29.0/themes/prism-tomorrow.min.css", "prismjs@1.29.0/themes/prism.min.css",
             "prismjs@1.29.0/components/prism-core.min.js", "prismjs@1.29.0/plugins/autoloader/prism-autoloader.min.js",
             "xterm@5.3.0/lib/xterm.js", "xterm-addon-fit@0.8.0/lib/xterm-addon-fit.js",
             "xterm-addon-web-links@0.9.0/lib/xterm-addon-web-links.js")


def patch_cdn_local():
    """No outside files before the screen can draw (Dec 3, Joseph saw a blank white page for 8+ s on the first load):
    the two style sheets in <head> and the five start-up scripts came from cdn.jsdelivr.net, which a filter or a slow
    network can hold up. Shamash serves the same files itself (same versions; integrity hashes still match). Code
    highlighting still fetches extra languages on demand from the outside site (lazy, never blocks the page)."""
    src = HERE / "vendor" / "cdn"
    dst = ROOT / "static" / "vendor" / "cdn"
    for rel in CDN_FILES:
        (dst / rel).parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(src / rel, dst / rel)
    p = ROOT / "static" / "index.html"
    t = p.read_text(encoding="utf-8")
    for rel in CDN_FILES:
        if rel.endswith("themes/prism.min.css"):
            continue   # only the light/dark switch in boot.js loads this one
        old = "https://cdn.jsdelivr.net/npm/" + rel + '"'
        new = "static/vendor/cdn/" + rel + '"'
        if old not in t and new not in t:
            raise SystemExit("patch_cdn_local: upstream index.html no longer loads " + rel + " (anchor moved)")
        t = t.replace(old, new)
    # the light/dark switch swaps the code-colour sheet: point it at the local copies too
    b = ROOT / "static" / "boot.js"
    bt = b.read_text(encoding="utf-8")
    for name in ("prism-tomorrow.min.css", "prism.min.css"):
        o = "'https://cdn.jsdelivr.net/npm/prismjs@1.29.0/themes/" + name + "'"
        n = "new URL('static/vendor/cdn/prismjs@1.29.0/themes/" + name + "',document.baseURI).href"
        if o not in bt and n not in bt:
            raise SystemExit("patch_cdn_local: boot.js theme switch moved (" + name + ")")
        bt = bt.replace(o, n)
    b.write_text(bt, encoding="utf-8")
    hook = '<script src="static/shamash/prism-path.js" defer></script>'
    if hook not in t:
        anchor = 'static/vendor/cdn/prismjs@1.29.0/plugins/autoloader/prism-autoloader.min.js"'
        i = t.index(anchor)
        j = t.index("</script>", i) + len("</script>")
        t = t[:j] + "\n  " + hook + t[j:]
    p.write_text(t, encoding="utf-8")
    (ROOT / "static" / "shamash" / "prism-path.js").write_text(
        "// Shamash: the highlighter itself is served locally; extra languages still load on demand from the outside site.\n"
        "if (window.Prism && Prism.plugins && Prism.plugins.autoloader) Prism.plugins.autoloader.languages_path = "
        "'https://cdn.jsdelivr.net/npm/prismjs@1.29.0/components/';\n", encoding="utf-8")


def patch_session_base():
    """Direct chat links (/session/<id>) were slow (Dec 3: ~6 s blank, then an empty Home, chat at ~11 s). The page sets its
    address base with a script, but the browser starts fetching before that script runs, so every start-up file was
    fetched twice, once from a wrong /session/static/... address that is never cached. For a plain /session/<id> the
    server now writes the base into the page itself ("../" = the folder above /session/, so a sub-folder mount still
    works); the script's own base comes second and is ignored (the browser uses the first one)."""
    p = ROOT / "api" / "routes.py"
    t = p.read_text(encoding="utf-8")
    mark = "# Shamash: literal base for /session/<id>"
    if mark in t:
        return
    anchor = """            return t(
                handler,
                inject_extension_tags(html),
                content_type="text/html; charset=utf-8",
            )"""
    if t.count(anchor) != 1:
        raise SystemExit("patch_session_base: upstream app-shell return moved (anchor not found once)")
    add = """            %s (no double fetch from a wrong address before the page's own base script runs)
            if re.fullmatch(r"/session/[^/]+", parsed.path or "") and "<base " not in html.split("<script>", 1)[0]:
                _sb = "<script>(function(){var path=location.pathname,marker='/session/'"
                if html.count(_sb) == 1:
                    html = html.replace(_sb, '<base href="../">' + _sb, 1)
""" % mark
    t = t.replace(anchor, add + anchor, 1)
    if "\nimport re\n" not in t and "\nimport re," not in t and " re," not in t.split("\n\n", 3)[0]:
        pass
    p.write_text(t, encoding="utf-8")


def main():
    if "--check" in sys.argv:
        left = leftovers()
        print("\n".join(left) or "No visible 'Hermes' left.")
        sys.exit(1 if left else 0)
    for f in TARGETS:
        if f.exists():
            old = f.read_text(encoding="utf-8")
            new = rebrand_text(old, ui=f.parent.name == "static")
            if new != old:
                f.write_text(new, encoding="utf-8")
    copy_look()
    patch_index()
    patch_i18n()
    patch_version_chips()
    patch_update_labels()
    patch_updates_off()
    patch_gateway_words()
    patch_en_words()
    patch_en_phrases()
    write_words_module()
    patch_engine_text()
    patch_rare_words()
    patch_login_page()
    patch_pdf_preview()
    patch_cdn_local()
    patch_session_base()
    patch_extra_routes()
    left = leftovers()
    print(f"Rebranded. Visible 'Hermes' left: {len(left)}")
    for h in left[:40]:
        print("  " + h)


if __name__ == "__main__":
    main()

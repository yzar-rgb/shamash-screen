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


CMDS = r"(model|auth|tools|setup|update|login|config|gateway|doctor|plugins|computer-use|dashboard|skills|profile|cron|mcp)"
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
    t = t.replace("`WebUI: ${chanVer} · Experimental`", "`Screen: ${chanVer} · Experimental`")
    t = t.replace("`WebUI: ${chanVer}`", "`Screen: ${chanVer}`")
    t = t.replace("`Agent: ${agentVersion}`", "`Engine: ${agentVersion}`")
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
    left = leftovers()
    print(f"Rebranded. Visible 'Hermes' left: {len(left)}")
    for h in left[:40]:
        print("  " + h)


if __name__ == "__main__":
    main()

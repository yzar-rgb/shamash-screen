"""Shamash: engine text shown on the screen, in Shamash words (written by shamash/rebrand.py)."""
import re

_N = "[H]ermes"
_CMDS = r"(model|auth|tools|setup|update|login|config|gateway|doctor|plugins|computer-use|dashboard|skills|profile|cron|mcp|status|chat|logs|sessions|insights|version|uninstall)"
_RULES = [
    (re.compile(r"\b[h]ermes((?: -p \S+)? " + _CMDS + r")\b"), r"shamash\1"),
    (re.compile(r"~/\.[h]ermes/(skills|scripts|plugins|personalities|memories|profiles|logs|cron)/?"), r"the Shamash \1 folder"),
    (re.compile(r"~/\.[h]ermes/([\w.-]+)"), r"\1 in the Shamash data folder"),
    (re.compile(r"~/\.[h]ermes\b/?"), "the Shamash data folder"),
    (re.compile(r"(?<![~\w/])\.[h]ermes/([\w-]+)/?"), r"the \1 folder"),
    (re.compile(r"\$?[H]ERMES_HOME\b"), "the Shamash data folder"),
    (re.compile(r"\b" + _N + r" Web ?UI\b"), "Shamash"),
    (re.compile(r"\b" + _N + r"[- ][Aa]gent\b"), "Shamash engine"),
    (re.compile(r"\b" + _N + r" (Gateway|gateway)\b"), "Shamash gateway"),
    (re.compile(r"\b" + _N + r" CLI\b"), "Shamash command line"),
    (re.compile(r"(?<!X-)\b" + _N + r"\b"), "Shamash"),
]


def shamash_words(text):
    """Display text only: never use the result as a command, path or setting."""
    if not isinstance(text, str) or not re.search("(?i)[h]ermes", text):
        return text
    for pat, rep in _RULES:
        text = pat.sub(rep, text)
    return text

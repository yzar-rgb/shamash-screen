# Shamash screen

This branch (`shamash`) is the Shamash chat screen: Hermes WebUI (MIT, by the Hermes Web UI Contributors) with Shamash's name and look.

- `rebrand.py`: re-runnable. On a fresh upstream checkout it renames every visible "Hermes" to "Shamash", builds in the look (`look/`), adds Settings > About > Open-source licenses (`licenses.html`), and points the update checker at this fork. `python3 shamash/rebrand.py --check` lists anything left.
- Kept on purpose: header names the engine expects (`X-Hermes-...`), lowercase code names (`~/.hermes`, `hermes-skin`, the `hermes` command), and the licenses page, which names the original projects.
- Upstream base: nesquena/hermes-webui 4a4da34 (tag `upstream-4a4da34`). To move to a newer upstream: read it first, merge it here, run `rebrand.py`, test, tag.

The original LICENSE stays as it is.

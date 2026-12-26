# How the app is built

`index.html` (repo root) is generated. Don't hand-edit it.

- `src.html` — the original Claude-artifact version of the app (engine + UI).
- `port.py` — applies patches to `src.html` and writes `index.html`. It runs `hooks.py` (engine/UI patches) and inserts `editor.js`, `saw.js`, `newjob.js`, `layout.js`, `sketch.js`, `measure.js`, `shop.js` (Inventory + Shopping lists), `ui.js` (12/26 layout: Settings, Field measure view, stage dates, Ask Claude) and `connect.js` (Firebase sign-in + sync) in place of the old Claude database code. CSS comes from `editor.css`, `saw.css`, `shop.css` and `ui.css`. `ui.py` holds the 12/26 layout patches and runs last.
- `mock.js` — fake Firebase for local Playwright tests.

Build: `cd src && python3 port.py && cp index.html ..`, bump the cache name in `sw.js`, commit, push. GitHub Pages publishes `main` in a minute or two.

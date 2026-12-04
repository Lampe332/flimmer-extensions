# flimmer-extensions

Sources for [Flimmer](https://github.com/) as Format v1 extensions:

- `stream/<id>.json`: 24 embed players (`type: "stream-provider"`, URL templates in `data`).
- `torrent/<id>.json` + `torrent/<id>.js`: 27 torrent search sources (`type: "torrent-provider"`, `class Provider { async search(q) }`).
- `dist/`: the same manifests with the JavaScript embedded as `payload`.
- `marketplace.json`: the list Flimmer reads (`id, name, version, type, author, description, lang, manifestURI`).

## Use in Flimmer

Open Settings → Extensions → Marketplace and paste the repository link, e.g. `https://github.com/<user>/flimmer-extensions`.
Flimmer turns it into `https://raw.githubusercontent.com/<user>/flimmer-extensions/HEAD/marketplace.json`.
A direct link to any `marketplace.json` works too.

For local testing, serve this folder with `python -m http.server 8765` and use `http://127.0.0.1:8765/marketplace.local.json`.

## Build

```
node tools/build.mjs <github-user>
```

This regenerates `marketplace.json`, `marketplace.local.json` and `dist/`.

## Tests

`tests/fixtures/` holds the recorded answers of the original Flimmer tests. `tests/ERGEBNIS.md` lists the comparison of every JS port with the Rust implementation.

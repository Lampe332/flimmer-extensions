# flimmer-extensions

Sources for [Flimmer](https://github.com/Lampe332/flimmer), the movie and TV app for Windows and Android. The app comes without any sources of its own. This repo is where you pick them up.

![51 extensions](https://img.shields.io/badge/extensions-51-blue)
![24 stream providers](https://img.shields.io/badge/stream%20providers-24-informational)
![27 torrent sources](https://img.shields.io/badge/torrent%20sources-27-informational)
![Windows and Android](https://img.shields.io/badge/Flimmer-Windows%20%7C%20Android-lightgrey)

## Add to Flimmer in 30 seconds

1. In Flimmer, open **Settings > Extensions**.
2. Paste this link into the marketplace field and add it:

   ```
   https://github.com/Lampe332/flimmer-extensions
   ```

3. Pick the extensions you want and hit install.

That's it. Flimmer turns the repo link into the raw `marketplace.json` URL by itself, and a direct link to any `marketplace.json` works too. Once an extension is installed, updates show up on their own whenever its version goes up here. Extensions you install also sync between your paired devices, so the phone follows the PC.

## What's in here

<!-- extensions:start -->
### Stream providers (24)

Embed players. Flimmer fills in the title and opens the player page.

| Name | id | Lang | What it does |
|---|---|---|---|
| [Braflix](stream/braflix.json) | `braflix` | multi | Braflix embed player (braflix.dev). |
| [CineSrc](stream/cinesrc.json) | `cinesrc` | multi | CineSrc embed player (cinesrc.st). No ads. |
| [Cinezo](stream/cinezo.json) | `cinezo` | multi | Cinezo embed player (player.cinezo.live). No ads. |
| [CNO](stream/cno.json) | `cno` | multi | CNO embed player (cno.to). |
| [Embed-API Stream](stream/embedapi.json) | `embedapi` | multi | Embed-API Stream embed player (watch.embed-api.stream). |
| [EmbedBandit](stream/embedbandit.json) | `embedbandit` | multi | EmbedBandit embed player (embedbandit.com). No ads. |
| [Filmu](stream/filmu.json) | `filmu` | multi | Filmu embed player (embed.filmu.in). |
| [FrameXTV](stream/framextv.json) | `framextv` | multi | FrameXTV embed player (framextv.cc). |
| [Mapple](stream/mapple.json) | `mapple` | multi | Mapple embed player (mapple.uk). |
| [MultiEmbed](stream/multiembed.json) | `multiembed` | multi | MultiEmbed embed player (multiembed.mov). |
| [PrimeSrc](stream/primesrc.json) | `primesrc` | multi | PrimeSrc embed player (primesrc.me). |
| [VidCore](stream/vidcore.json) | `vidcore` | multi | VidCore embed player (vidcore.io). |
| [VidFast](stream/vidfast.json) | `vidfast` | multi | VidFast embed player (vidfast.vc). |
| [Vidly](stream/vidly.json) | `vidly` | multi | Vidly embed player (vidly.pro). |
| [VidNest](stream/vidnest.json) | `vidnest` | multi | VidNest embed player (vidnest.fun). |
| [VidPrime](stream/vidprime.json) | `vidprime` | multi | VidPrime embed player (vidprime.top). |
| [VidSpark](stream/vidspark.json) | `vidspark` | multi | VidSpark embed player (vidspark.to). |
| [VidSrc Buzz](stream/vidsrcbuzz.json) | `vidsrcbuzz` | multi | VidSrc Buzz embed player (vidsrc.buzz). |
| [VidSrc.su](stream/vidsrcsu.json) | `vidsrcsu` | multi | VidSrc.su embed player (vidsrc.su). |
| [Viduki](stream/viduki.json) | `viduki` | multi | Viduki embed player (www.viduki.net). |
| [VidZee](stream/vidzee.json) | `vidzee` | multi | VidZee embed player (player.vidzee.wtf). |
| [VidZen](stream/vidzen.json) | `vidzen` | multi | VidZen embed player (vidzen.fun). |
| [VixSrc](stream/vixsrc.json) | `vixsrc` | multi | VixSrc embed player (vixsrc.to). |
| [XPass](stream/xpass.json) | `xpass` | multi | XPass embed player (play.xpass.top). |

### Torrent sources (27)

Search sources written as small JavaScript files. Flimmer sends the title and gets back releases.

| Name | id | Lang | What it does |
|---|---|---|---|
| [1337x](torrent/1337x.json) | `1337x` | multi | 1337x search page (HTML); magnets from the detail pages of the first 8 rows. |
| [AnimeTosho](torrent/animetosho.json) | `animetosho` | ja | AnimeTosho search page (HTML): exact size, magnet, seeders. |
| [BitSearch](torrent/bitsearch.json) | `bitsearch` | multi | BitSearch JSON API, sorted by seeders. |
| [BT4G](torrent/bt4g.json) | `bt4g` | multi | BT4G RSS search (magnet as link, size in the description; no seeders). |
| [Comet](torrent/comet.json) | `comet` | multi | Stremio add-on comet.feels.legal: streams by IMDb id (movie, or series episode). |
| [Comet (for the weebs)](torrent/cometweebs.json) | `cometweebs` | multi | Stremio add-on cometfortheweebs.midnightignite.me: streams by IMDb id (movie, or series episode). |
| [DMHY](torrent/dmhy.json) | `dmhy` | zh | DMHY RSS search (Chinese fansubs): magnet only, no size or seeders; first 60 items. |
| [EZTV](torrent/eztv.json) | `eztv` | en | EZTV API: TV episodes by IMDb id (season and episode needed). |
| [Knaben](torrent/knaben.json) | `knaben` | multi | Knaben meta-search (api.knaben.org), title search, sorted by seeders. |
| [LimeTorrents](torrent/limetorrents.json) | `limetorrents` | multi | LimeTorrents search page (HTML), sorted by seeders. |
| [MediaFusion](torrent/mediafusion.json) | `mediafusion` | multi | Stremio add-on mediafusionfortheweebs.midnightignite.me: streams by IMDb id (movie, or series episode). |
| [Mikan](torrent/mikan.json) | `mikan` | zh | Mikan RSS search (Chinese fansubs): hash from the episode link, size from the enclosure. |
| [Nyaa](torrent/nyaa.json) | `nyaa` | multi | Nyaa.si RSS search (anime category). |
| [Peerflix](torrent/peerflix.json) | `peerflix` | multi | Stremio add-on peerflix.mov: streams by IMDb id (movie, or series episode). |
| [Rutor](torrent/rutor.json) | `rutor` | ru | Rutor search page (HTML, Russian releases). |
| [SubsPlease](torrent/subsplease.json) | `subsplease` | ja | SubsPlease API (anime): one magnet per resolution, size from the magnet. |
| [The Pirate Bay](torrent/piratebay.json) | `piratebay` | multi | The Pirate Bay (video category) through the apibay.org JSON API, by IMDb id and title. |
| [TheRARBG](torrent/therarbg.json) | `therarbg` | multi | TheRARBG JSON listing (movies, TV, anime, documentaries), by IMDb id and title. |
| [TokyoTosho](torrent/tokyotosho.json) | `tokyotosho` | ja | TokyoTosho RSS search, anime categories only. |
| [TorrentDownload.info](torrent/torrentdownload.json) | `torrentdownload` | multi | TorrentDownload.info RSS search (size, seeds and hash in the description). |
| [TorrentDownloads](torrent/torrentdownloads.json) | `torrentdownloads` | multi | TorrentDownloads.pro RSS search; music, games, software, books, pictures and XXX are dropped. |
| [Torrentio](torrent/torrentio.json) | `torrentio` | multi | Torrentio Stremio add-on (sorted by seeders): streams by IMDb id. |
| [TorrentKitty](torrent/torrentkitty.json) | `torrentkitty` | multi | TorrentKitty DHT index (HTML): names, sizes (often wrong) and magnets; no seeders. |
| [Torrents-CSV](torrent/torrentscsv.json) | `torrentscsv` | multi | Torrents-CSV search API. |
| [TorrentsDB](torrent/torrentsdb.json) | `torrentsdb` | multi | Stremio add-on torrentsdb.com: streams by IMDb id (movie, or series episode). |
| [YTS](torrent/yts.json) | `yts` | en | YTS movie API (three mirrors), by IMDb id or title. Movies only. |
| [Zilean](torrent/zilean.json) | `zilean` | multi | Zilean DMM hash list (no seeders; languages and IMDb id per entry). |
<!-- extensions:end -->

`Lang` is the language of the releases a source mostly returns. `multi` means no single language.

## How it works

`marketplace.json` is a plain list: id, name, version, type, language, description and a link to the manifest of each extension. It holds no code. Flimmer reads the list, shows it to you, and downloads a manifest only when you install it.

There are two kinds of extension:

- **Stream providers** are pure data. A manifest holds link templates like `https://example.com/embed/movie/{tmdb}`, and Flimmer fills in the IDs and opens the page to find the stream. No code runs.
- **Torrent sources** are a manifest plus a JavaScript file with a `Provider` class and a `search` method. Flimmer calls it with the search text and expects a list of releases back.

**Updates.** An update is the same `id` with a higher `version`. Flimmer checks the marketplace once a day and offers it.

**Safety.** Torrent JavaScript does not run loose. It runs in a QuickJS sandbox with 64 MB of memory and 30 seconds per call, network included. There is no file access, no processes and no modules. The script can call `fetch` (http and https only, 15 seconds and 8 MB per request), parse HTML with a small built-in helper, and use plain JavaScript. That's all it gets.

The sandbox limits what a script can do on your machine. It does not tell you whether a source is any good, so only add marketplaces from people you trust. If you add several marketplaces and two offer the same `id`, the one listed first wins. Entries that break the format are skipped and the rest of the list still loads.

## Write your own extension

The format is small. A stream provider is one JSON file in `stream/`:

```json
{
  "id": "example-stream",
  "name": "Example Stream",
  "version": "1.0.0",
  "type": "stream-provider",
  "lang": "multi",
  "description": "Example embed player (example.com).",
  "data": {
    "no_ads": true,
    "movie": "https://example.com/embed/movie/{tmdb}",
    "tv": "https://example.com/embed/tv/{tmdb}/{s}/{e}"
  }
}
```

The placeholders are `{tmdb}`, `{imdb}` (a `tt...` ID), and for TV `{s}` and `{e}` (season and episode). Leave `movie` or `tv` empty if the site doesn't have it, but set at least one. Templates must be http or https links.

A torrent source is a manifest in `torrent/` plus a script next to it. The manifest:

```json
{
  "id": "example-torrent",
  "name": "Example Torrent",
  "version": "1.0.0",
  "type": "torrent-provider",
  "payloadURI": "example-torrent.js"
}
```

And `torrent/example-torrent.js`:

```js
class Provider {
  async search(q) {
    // q.query: the search text, e.g. "Some Title 2024"
    // also, when known: q.texts and q.names (title variants), q.imdb ("tt..."),
    // q.type ("movie" or "tv"), q.season, q.episode, q.year and q.anime
    const res = await fetch("https://example.com/api/search?q=" + encodeURIComponent(q.query));
    if (!res.ok) return [];
    const list = await res.json();
    return list.map(t => ({
      infohash: t.hash,        // or magnet: "magnet:?xt=urn:btih:..."
      name: t.title,
      size: t.bytes,           // bytes
      seeders: t.seeders,
      leechers: t.leechers,
      added: t.unix_time,      // optional, seconds since 1970
    }));
  }
}
```

Each hit needs a `name` and either a 40-character `infohash` or a `magnet` link. `size`, `seeders` and `leechers` are numbers and count as 0 when missing. Optional extras are `added`, `fileIndex` (which file in the torrent is meant) and `noSeeds` (set it to `true` when the site doesn't report seeders). Hits Flimmer can't read are dropped. For HTML sites, `$html(text)` gives you `.select("div.row a[href]")`, `.first(sel)`, `.attr(name)`, `.text()` and `.html()`.

Some fields are optional in the manifest too: `author`, `description`, `lang` and `minAppVersion` (older Flimmer versions then refuse the install). The `id` must match `^[a-z0-9][a-z0-9-]{1,40}$` and should never change.

**Build.** After adding your files, regenerate the marketplace:

```
node tools/build.mjs <github-user>
```

This rewrites `marketplace.json`, `marketplace.local.json` and `dist/`. Use your own GitHub user name so the manifest links point at your fork. Then run `node tools/readme_table.mjs` to refresh the tables in this README.

**Try it locally.** Serve the repo folder and point Flimmer at the local marketplace:

```
python -m http.server 8765
```

The link to paste is `http://127.0.0.1:8765/marketplace.local.json`.

**Tests.** `tests/fixtures/` holds recorded answers from real sites, and [`tests/ERGEBNIS.md`](tests/ERGEBNIS.md) (in German) is the result of running every JS port against Flimmer's original Rust parsers on them: all 21 fixture sources came out identical. When you port a source, record a fixture the same way and compare field by field.

## Repository layout

| Path | What's there |
|---|---|
| [`marketplace.json`](marketplace.json) | The list Flimmer reads. Generated, don't edit by hand. |
| [`marketplace.local.json`](marketplace.local.json) | Same list with links to `http://127.0.0.1:8765/`, for local testing. |
| [`stream/`](stream) | One JSON manifest per stream provider. |
| [`torrent/`](torrent) | One JSON manifest plus one `.js` file per torrent source. |
| [`dist/`](dist) | The same manifests with the JavaScript inlined as `payload`. |
| [`tools/build.mjs`](tools/build.mjs) | Builds `marketplace.json`, `marketplace.local.json` and `dist/`. |
| [`tools/readme_table.mjs`](tools/readme_table.mjs) | Rewrites the extension tables above from `marketplace.json`. |
| [`tests/`](tests) | Recorded fixtures and the comparison results. |

## A note on content

The extensions point at websites and services run by third parties, and this project isn't affiliated with any of them. This repository hosts no movies, shows or torrent files. It contains a list, link templates and small scripts that read public search pages.

What you may access depends on where you live and on what you open. You are responsible for following the laws of your own country. None of this is legal advice.

## License

[GPL-3.0](LICENSE), like Flimmer itself. The recorded pages in [`tests/fixtures/`](tests/fixtures) belong to the sites they come from.

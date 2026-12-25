# flimmer-extensions

An extension marketplace for [Flimmer](https://github.com/Lampe332/flimmer), the movie and TV app for Windows and Android.

![Settings, Sources in Flimmer with the marketplace link added](docs/add-marketplace.jpg)

## Add it

1. In Flimmer, open **Settings, Sources**.
2. Paste `https://github.com/Lampe332/flimmer-extensions` and press **Add**.
3. Install what you want from the list.

Flimmer looks for updates once a day. Connected devices get the same extensions through sync.

## What an extension can do

- **Stream providers** are link templates. They contain no code.
- **Torrent sources** are small scripts. They run in a sandbox with 64 MB of memory and 30 seconds per search. They can load web pages, but can't touch your files or start programs.

The sandbox protects your PC. It says nothing about whether a source is any good, and third-party sites can change or vanish at any time.

## Write your own

Flimmer has a builder under **Settings, Sources**, with templates and a test run. The format is described in [EXTENSIONS.md](https://github.com/Lampe332/flimmer/blob/main/docs/EXTENSIONS.md).

To publish from a fork, put your files in `stream/` or `torrent/` and run:

```
node tools/build.mjs <github-user>
```

That writes `marketplace.json` and `dist/`. Don't edit those by hand.

## Legal

The extensions point at websites run by third parties. This project has nothing to do with them and hosts no movies, shows or torrent files. What you may open depends on where you live, and following the law there is up to you.

[GPL-3.0](LICENSE). The recorded pages in `tests/fixtures/` belong to the sites they come from.

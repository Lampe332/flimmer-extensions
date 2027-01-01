# Flimmer Marketplace

Choose from 25 stream providers and 10 torrent search extensions for [Flimmer](https://github.com/Lampe332/flimmer) on Windows and Android. Install only the ones you want. 18 stream providers have links for both movies and TV episodes.

## Add the marketplace

Copy this link into **Settings → Sources → Marketplace links** in Flimmer.

```text
https://github.com/Lampe332/flimmer-extensions
```

1. Press **Add**. The **Marketplace** tab lists the available extensions.
2. Press **Install** next to a provider. Try **VidRift** for movies and TV, then add **VixSrc** as a second option.
3. Open a movie or episode in Flimmer to see which sources have a result for it.

On Android, use [Flimmer 1.5.1 or newer](https://github.com/Lampe332/flimmer/releases/latest) for Braflix and VixSrc. This version recognizes playlist links those sites use. Android works on its own. If you pair it with a PC, marketplace links and installed extensions sync between them.

## Already using this link?

Keep it. Flimmer checks for extension updates daily. In **Settings → Sources**, choose **Update all** when updates are available. Open **Installed** to switch off or delete old providers you no longer want. Removing an entry from the catalog leaves installed copies in place.

## Stream providers

| What you can open | Providers |
| --- | --- |
| Movies and TV episodes | CineSrc, Cinezo, Flicx (experimental), HUHU (experimental), Mapple, PlayAPI, VidCore (vidcore.io), VidFast, VidNest, Vidora.ac, VidPrime, VidRift, VidSrc Buzz, VidSrc.su, Viduki, VidZen, VixSrc, Watchly (experimental) |
| Movies only | Braflix, EmbedBandit, FrameXTV, GoKino (experimental), KellerKino (experimental), VidRock, Zona-HD (experimental) |

Movie-only providers skip TV searches because they cannot reliably select a specific episode. Availability and audio languages vary by title, region and device.

HUHU, KellerKino, GoKino and Zona-HD require Flimmer 1.5.4 or newer. Install them from this marketplace without a separate service. HUHU chooses a German source. The other three use public title metadata from www.mhub.mx to find the film. KellerKino checks the IMDb ID, but automatic playback may fail. GoKino and Zona-HD search in Russian. Check the runtime because some hosts can return a preview.

[Flicx](https://fli.cx/) links to the [Beamcube player](https://embed.beamcube.top/). The extension requests German subtitles when available and leaves episode changes to Flimmer. The standard Flimmer scanner only receives tracks included in the detected stream.

Watchly and Flicx play in Flimmer's own player. Flimmer builds with Watchly server selection prefer Venus. Use the Watchly menu above the source list to try another server. If a switch fails, Flimmer keeps the current stream. The scanner also looks for a German Watchly subtitle track and falls back to English. Server availability and subtitle coverage vary by episode. Watchly may return 403-BAD VPN on some networks.

## Torrent search

| What you want to find | Providers |
| --- | --- |
| Search by name | BT4G, Knaben, Zilean |
| Movies and episodes by IMDb ID | Comet, MediaFusion, StremThru Torz (ElfHosted), TorrentsDB |
| Individual TV episodes by IMDb ID | EZTV |
| Anime | AnimeTosho, Nyaa |

Open a title or episode in Flimmer for searches that need an IMDb ID. Flimmer supplies the ID. A search result alone says nothing about whether peers are online. Flimmer requires a WireGuard configuration for torrent transfers by default.

## How it works

Stream providers contain URL templates. Torrent extensions run JavaScript in Flimmer's sandbox. Both contact third-party sites, which can see requests and may change or go offline. Flimmer checks each extension against the SHA-256 digest in [the catalog](marketplace.json) when you install it.

This marketplace is maintained separately from the app. If a provider stops working, [report it here](https://github.com/Lampe332/flimmer-extensions/issues) with the provider, platform, Flimmer version and an example title or episode. Leave out keys, cookies and private links.

## Build and test a fork

See the [extension format](https://github.com/Lampe332/flimmer/blob/main/docs/EXTENSIONS.md). Edit files under `stream/` or `torrent/`, then run these commands from the repository root with Node.js 24.

```sh
node tools/build.mjs
node tests/marketplace.mjs
node tests/torz-elfhosted.mjs
```

The build writes `marketplace.json`, `marketplace.local.json` and the manifests under `dist/`. The tests check the files over local HTTP and run the scripts against sample responses. They do not check live site availability.

Run `node tests/flicx-live.mjs` separately to check movie and episode links against Beamcube's public availability API and player pages. A matching title can still fail to play if a video host is unavailable.

For a local preview, run `node tools/serve.mjs` and add `http://127.0.0.1:8767/marketplace.json` in Flimmer on the same computer. To publish a fork, commit the generated files with your changes. The catalog uses relative paths, so your fork's GitHub link works without editing URLs.

## License

[GPL-3.0](LICENSE). Recorded responses in [tests/fixtures](tests/fixtures) belong to their respective sites. This repository hosts no movies, shows or torrent files. Use sources only for content you have the right to access and share.

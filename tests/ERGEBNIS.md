# Testergebnis: JS-Ports gegen Rust (tsearch.rs)

Lauf: 2026-12-04, Flimmer-Arbeitskopie auf Commit 696e044 (detached), Test `tsearch::ext_compare` (nur Testcode, nicht im App-Repo).
Für jede Quelle laufen der Rust-Parser und `torrent/<id>.js` (QuickJS-Sandbox aus `ext_js.rs`) auf denselben Fixtures aus `tests/fixtures/`.
`fetch` liefert dabei die Fixture statt Netz. Verglichen werden alle Felder: Hash, Name, Größe, Seeder/Leecher, Datum, noSeeds, fileIndex, Tracker, exact, Sprachen.
Suchobjekt: `{query:"sintel", texts, names, imdb:"tt0082096", type:"movie"}`.

## Fixtures: 21/21 identisch

| Quelle | Rust | JS | Anfragen | erster Treffer (Hash, Name, Größe, S/L) | Ergebnis |
|---|---|---|---|---|---|
| comet | 3 | 3 | 1 | cd3e6b42, Fight.Club.1999.MULTi.VFF.2160p…, 77824083783, 0/0 | identisch |
| cometweebs | 3 | 3 | 1 | cd3e6b42, gleiche Fixture wie comet | identisch |
| torrentio | 1 | 1 | 1 | a779fa75, Sintel 2010 720p BluRay, 143099166, 30/0 | identisch |
| torrentsdb | 1 | 1 | 1 | 7da52d54, Fight Club (1999) [REPACK] [2160p]…, 6968584437, 310/0 | identisch |
| mediafusion | 1 | 1 | 1 | 1140fb42, Fight Club [1999, BDRemux 2160p…, 115796361216, 43/0 | identisch |
| peerflix | 1 | 1 | 1 | ce71e481, El club de la Lucha [4K…, 18930068357, 12/0 | identisch |
| bitsearch | 1 | 1 | 1 | a779fa75, Sintel (2010) [720p] [BluRay] [YTS.MX], 143156284, 751/495 | identisch |
| torrentscsv | 1 | 1 | 1 | 08ada5a7, Sintel, 129302391, 192/47 | identisch |
| zilean | 2 | 2 | 1 | 43f4001d, Sintel 2010 1080p WEB H264-CLASSiCALHD, 583689809, 0/0 | identisch |
| subsplease | 1 | 1 | 1 | aad3bb99, [SubsPlease] Sousou no Frieren S2 (01-10)…, 3895551825, 0/0 | identisch |
| torrentdownloads | 2 | 2 | 1 | 08ada5a7, Sintel, 129302391, 109/74 | identisch |
| torrentdownload | 1 | 1 | 1 | 43f4001d, Sintel-2010-1080p-WEB-H264-CLASSiCALHD, 583689830, 11/2 | identisch |
| bt4g | 1 | 1 | 1 | d92e8e44, LibreUniMatchl-flow-sintel, 30408704, 0/0 | identisch |
| tokyotosho | 1 | 1 | 1 | d1c312bf, Sousou no Frieren S01 [1080p VVC…, 5680094248, 0/0 | identisch |
| dmhy | 1 | 1 | 1 | 8e4e8471, 【喵萌奶茶屋】★01月新番★[葬送的芙莉蓮…, 0, 0/0 | identisch |
| mikan | 1 | 1 | 1 | 8e4e8471, 【喵萌奶茶屋】★01月新番★[葬送的芙莉莲…, 8160437760, 0/0 | identisch |
| torrentkitty | 1 | 1 | 1 | 08ada5a7, Sintel, 21288, 0/0 | identisch |
| rutor | 1 | 1 | 1 | 17fc4062, Синтел / Sintel (2010) BDRip 720 от SuperMin, 815435612, 0/1 | identisch |
| animetosho | 1 | 1 | 1 | 2fd2133f, [9volt] Sousou no Frieren - Season 2…, 33343733854, 1/242 | identisch |
| 1337x | 1 | 1 | 2 | deadbeef, Ubuntu 24.04 LTS Desktop amd64, 6120328396, 981/37 | identisch |
| limetorrents | 1 | 1 | 1 | 43f4001d, Sintel 2010 1080p WEB H264-CLASSiCALHD, 583689830, 1204/4 | identisch |

The fixtures for 1337x, limetorrents and torrentio were copied from the inline Rust tests into `tests/fixtures/`.

## Live (nur lesend, 1 Suche "big buck bunny" pro Quelle, ohne IMDb)

| Quelle | Rust | JS | gleiche Hashes |
|---|---|---|---|
| knaben | 21 | 21 | 21 |
| piratebay | 18 | 18 | 18 |
| therarbg | 37 | 37 | 37 |
| bitsearch | 20 | 20 | 20 |
| torrentscsv | 1 | 1 | 1 |
| limetorrents | 40 | 40 | 40 |
| yts | 0 | 0 | 0 (no hits for the query on either side) |
| nyaa | 0 | 0 | 0 (no hits for the query on either side) |
| 1337x | HTTP 403 Cloudflare | HTTP 403 Cloudflare | gleiche Fehlermeldung |

Nicht live geprüft: eztv (nur mit IMDb-ID). Es gibt keine Fixture, aber die Logik ist 1:1 portiert.

## Hinweise für die App (Paket 2)

- `Sandbox::search` übergibt heute nur `{query}`. Die Ports lesen zusätzlich `texts`, `names`, `imdb`, `type` ("movie"|"tv"), `season`, `episode`.
  Ohne `imdb` liefern torrentio, comet, cometweebs, torrentsdb, mediafusion, peerflix und eztv `[]`, genau wie in Rust.
- `to_hit` übernimmt `exact` und `languages` noch nicht. Die Ports liefern beide Felder schon.

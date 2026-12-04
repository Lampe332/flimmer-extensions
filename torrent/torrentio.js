// Torrentio for Flimmer, ported from server/src/tsearch.rs (format v1, class Provider { async search(q) }).
// q = {query, texts?, names?, imdb?, type?: 'movie'|'tv', season?, episode?}; hits: {infohash|magnet, name, size, seeders, leechers,
// added?, fileIndex?, noSeeds?, exact?, languages?}.
'use strict';
// GET/POST -> text; 403/429/503 and other non-2xx answers become errors (the app rests a refusing source).
async function getText(url, opts) {
  const res = await fetch(url, opts);
  const body = await res.text();
  if (res.ok) return body;
  if ([403, 429, 503].includes(res.status)) {
    const why = body.includes('Just a moment') || body.includes('challenges.cloudflare.com') ? 'Cloudflare bot check' : 'access denied';
    throw new Error('HTTP ' + res.status + ' (' + why + ')');
  }
  throw new Error('HTTP ' + res.status);
}
async function getJson(url, opts) {
  const text = await getText(url, opts);
  try { return JSON.parse(text); } catch (e) { throw new Error('unexpected answer (no JSON)'); }
}
// The search object: {query, texts?, names?, imdb?, type?: 'movie'|'tv', season?, episode?}.
const texts = q => (Array.isArray(q.texts) && q.texts.length ? q.texts : [q.query]).filter(Boolean);
const names = q => (Array.isArray(q.names) && q.names.length ? q.names : texts(q));
const episodeOf = q => (Number.isInteger(q.season) && Number.isInteger(q.episode) ? [q.season, q.episode] : null);
const str = (o, k) => (o && typeof o[k] === 'string' ? o[k] : '');
// "1.4 GB", "700 MiB", "1,2 GiB" -> bytes.
const parseSize = t => {
  const m = /([\d.,]+)\s*([kmgt])i?b/i.exec(t || '');
  if (!m) return 0;
  const n = Number(m[1].replace(/,/g, '.'));
  const exp = { k: 1, m: 2, g: 3 }[m[2].toLowerCase()] ?? 4;
  return Number.isFinite(n) ? Math.floor(n * 1024 ** exp) : 0;
};
const arr = v => (Array.isArray(v) ? v : []);
const trackersOf = s => arr(s.sources).filter(x => typeof x === 'string' && x.startsWith('tracker:')).map(x => x.slice(8));
const fileIdx = s => (Number.isInteger(s.fileIdx) && s.fileIdx >= 0 ? s.fileIdx : null);
// A hit with trackers travels as a magnet (the app reads hash and trackers from it).
const withTrackers = (hash, trackers, rest) => trackers.length
  ? { magnet: 'magnet:?xt=urn:btih:' + hash + trackers.map(t => '&tr=' + encodeURIComponent(t)).join(''), ...rest }
  : { infohash: hash, ...rest };

// One stream -> hit. Title lines: release name, (file name for packs,) "👤 12 💾 1.2 GB ⚙️ Source".
function streamHit(s) {
  const title = str(s, 'title');
  const sm = /👤\s*(\d+)/u.exec(title), zm = /💾\s*([\d.,]+\s*[KMGT]i?B)/u.exec(title);
  return withTrackers(str(s, 'infoHash'), trackersOf(s), {
    name: title === '' ? '' : title.split('\n')[0].replace(/\r$/, ''),
    size: zm ? parseSize(zm[1]) : 0, seeders: sm ? Number(sm[1]) : 0, leechers: 0, exact: true, fileIndex: fileIdx(s),
  });
}

class Provider {
  async search(q) {
    if (!q.imdb) return []; // needs an IMDb id
    const ep = episodeOf(q);
    const path = ep ? 'series/' + q.imdb + ':' + ep[0] + ':' + ep[1] : 'movie/' + q.imdb;
    const v = await getJson('https://torrentio.strem.fun/sort=seeders/stream/' + path + '.json');
    return (Array.isArray(v && v.streams) ? v.streams : []).map(streamHit);
  }
}

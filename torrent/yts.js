// YTS for Flimmer, ported from server/src/tsearch.rs (format v1, class Provider { async search(q) }).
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
// JSON number or numeric string -> integer (0 when missing), like serde's as_u64 / str parse.
const num = v => typeof v === 'number' ? (Number.isInteger(v) && v >= 0 ? v : 0) : typeof v === 'string' && /^\+?\d+$/.test(v) ? Number(v) : 0;
const arr = v => (Array.isArray(v) ? v : []);
const unix = v => { const n = num(v); return n > 0 ? n : null; };
// application/x-www-form-urlencoded (space = '+'), as reqwest's .query() writes it.
const formEnc = s => encodeURIComponent(s).replace(/[!'()~]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase()).replace(/%20/g, '+');
const query = params => params.map(([k, v]) => formEnc(k) + '=' + formEnc(String(v))).join('&');

const MIRRORS = ['https://movies-api.accel.li', 'https://yts.lt', 'https://yts.gg'];

class Provider {
  async search(q) {
    if (q.type === 'tv') return []; // movies only
    const term = q.imdb || texts(q)[0];
    if (!term) return [];
    let last = new Error('no mirror answered');
    for (const base of MIRRORS) {
      let v;
      try { v = await getJson(base + '/api/v2/list_movies.json?' + query([['query_term', term], ['limit', '20']])); } catch (e) { last = e; continue; }
      const out = [];
      for (const m of arr(v && v.data && v.data.movies))
        for (const t of arr(m.torrents))
          out.push({
            infohash: str(t, 'hash'), name: str(m, 'title_long') + ' ' + str(t, 'quality') + ' ' + str(t, 'type') + ' ' + str(t, 'video_codec') + ' YTS',
            size: num(t.size_bytes), seeders: num(t.seeds), leechers: num(t.peers), exact: !!q.imdb, added: unix(t.date_uploaded_unix),
          });
      return out;
    }
    throw last;
  }
}

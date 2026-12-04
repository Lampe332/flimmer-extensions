// TheRARBG for Flimmer, ported from server/src/tsearch.rs (format v1, class Provider { async search(q) }).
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
const queries = q => (q.imdb ? [q.imdb] : []).concat(texts(q));
const str = (o, k) => (o && typeof o[k] === 'string' ? o[k] : '');
// JSON number or numeric string -> integer (0 when missing), like serde's as_u64 / str parse.
const num = v => typeof v === 'number' ? (Number.isInteger(v) && v >= 0 ? v : 0) : typeof v === 'string' && /^\+?\d+$/.test(v) ? Number(v) : 0;
const arr = v => (Array.isArray(v) ? v : []);
const unix = v => { const n = num(v); return n > 0 ? n : null; };
// application/x-www-form-urlencoded (space = '+'), as reqwest's .query() writes it.
const formEnc = s => encodeURIComponent(s).replace(/[!'()~]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase()).replace(/%20/g, '+');
const query = params => params.map(([k, v]) => formEnc(k) + '=' + formEnc(String(v))).join('&');
const pathEnc = s => formEnc(s).replace(/\+/g, '%20');

const KINDS = ['Movies', 'TV', 'Anime', 'Documentaries'];

class Provider {
  async search(q) {
    const out = [];
    for (const t of queries(q)) {
      const v = await getJson('https://therarbg.to/get-posts/keywords:' + pathEnc(t) + ':format:json/');
      for (const r of arr(v && v.results)) {
        if (!KINDS.includes(str(r, 'c'))) continue;
        out.push({
          infohash: str(r, 'h'), name: str(r, 'n'), size: num(r.s), seeders: num(r.se), leechers: num(r.le),
          exact: q.type === 'movie' && !!q.imdb && q.imdb === str(r, 'i'), added: unix(r.a),
        });
      }
    }
    return out;
  }
}

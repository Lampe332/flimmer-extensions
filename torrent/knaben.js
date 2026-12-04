// Knaben for Flimmer, ported from server/src/tsearch.rs (format v1, class Provider { async search(q) }).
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
// "2024-05-01..." -> unix seconds (date precision).
const dateSecs = t => {
  if (typeof t !== 'string' || t.length < 10) return null;
  const p = t.slice(0, 10).split('-').map(x => (/^[+-]?\d+$/.test(x) ? Number(x) : NaN));
  if (p.length < 3 || p.slice(0, 3).some(Number.isNaN)) return null;
  let [y, m, d] = p;
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  if (m <= 2) y -= 1;
  const era = Math.floor(y / 400), yoe = y - era * 400;
  const doy = Math.floor((153 * (m > 2 ? m - 3 : m + 9) + 2) / 5) + d - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return (era * 146097 + doe - 719468) * 86400;
};

class Provider {
  async search(q) {
    const out = [];
    for (const query of texts(q)) {
      const body = { search_type: '100%', search_field: 'title', query, order_by: 'seeders', order_direction: 'desc', from: 0, size: 80, hide_unsafe: true, hide_xxx: true };
      const v = await getJson('https://api.knaben.org/v1', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      for (const h of arr(v && v.hits))
        out.push({ infohash: str(h, 'hash'), name: str(h, 'title'), size: num(h.bytes), seeders: num(h.seeders), leechers: num(h.peers), added: dateSecs(str(h, 'date')) });
    }
    return out;
  }
}

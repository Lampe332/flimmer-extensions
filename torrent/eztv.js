// EZTV for Flimmer, ported from server/src/tsearch.rs (format v1, class Provider { async search(q) }).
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
const unescape = s => {
  s = s.trim();
  while (s.startsWith('<![CDATA[')) s = s.slice(9);
  while (s.endsWith(']]>')) s = s.slice(0, -3);
  return s.replaceAll('&amp;', '&').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"')
    .replaceAll('&#34;', '"').replaceAll('&#39;', "'").replaceAll('&#039;', "'").replaceAll('&nbsp;', ' ');
};
const magnetIn = t => { const c = /(magnet:\?xt=urn:btih:[^"'<\s]+)/.exec(t); return c ? unescape(c[1]) : null; };
const formDec = s => { try { return decodeURIComponent(s.replace(/\+/g, ' ')); } catch (e) { return s; } };
// Hash (raw), name and trackers of a magnet link; null without a usable btih.
const parseMagnet = link => {
  if (typeof link !== 'string' || !/^magnet:/i.test(link)) return null;
  const qs = link.slice(link.indexOf('?') + 1).split('#')[0];
  let hash = null, name = null; const trackers = [], params = {};
  for (const part of qs.split('&')) {
    if (!part) continue;
    const eq = part.indexOf('='), k = formDec(eq < 0 ? part : part.slice(0, eq)), v = formDec(eq < 0 ? '' : part.slice(eq + 1));
    if (!(k in params)) params[k] = v;
    if (k === 'xt' && !hash && v.startsWith('urn:btih:')) {
      const h = v.slice(9).trim();
      if (/^[0-9a-fA-F]{40}$/.test(h) || /^[A-Za-z2-7]{32}$/.test(h)) hash = h;
    } else if (k === 'dn') name = v;
    else if (k === 'tr') trackers.push(v);
  }
  return hash ? { hash, name, trackers, params } : null;
};
// A hit with trackers travels as a magnet (the app reads hash and trackers from it).
const withTrackers = (hash, trackers, rest) => trackers.length
  ? { magnet: 'magnet:?xt=urn:btih:' + hash + trackers.map(t => '&tr=' + encodeURIComponent(t)).join(''), ...rest }
  : { infohash: hash, ...rest };

class Provider {
  async search(q) {
    const ep = episodeOf(q);
    if (!q.imdb || !ep) return []; // needs an episode with IMDb id
    const out = [];
    for (let page = 1; page <= 4; page++) {
      const v = await getJson('https://eztvx.to/api/get-torrents?' + query([['imdb_id', q.imdb.replace(/^(?:tt)+/, '')], ['limit', '100'], ['page', page]]));
      const list = arr(v && v.torrents);
      for (const t of list) {
        if (num(t.season) !== ep[0] || ![0, ep[1]].includes(num(t.episode))) continue;
        const name = str(t, 'filename').replace(/(?:\.mkv)+$/, '').replace(/(?:\.mp4)+$/, '');
        const m = parseMagnet(str(t, 'magnet_url'));
        out.push(withTrackers(str(t, 'hash'), m ? m.trackers : [], { name, size: num(t.size_bytes), seeders: num(t.seeds), leechers: num(t.peers), exact: true, added: unix(t.date_released_unix) }));
      }
      if (list.length < 100) break;
    }
    return out;
  }
}

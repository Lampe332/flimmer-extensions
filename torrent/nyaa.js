// Nyaa for Flimmer, ported from server/src/tsearch.rs (format v1, class Provider { async search(q) }).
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
// "1.4 GB", "700 MiB", "1,2 GiB" -> bytes.
const parseSize = t => {
  const m = /([\d.,]+)\s*([kmgt])i?b/i.exec(t || '');
  if (!m) return 0;
  const n = Number(m[1].replace(/,/g, '.'));
  const exp = { k: 1, m: 2, g: 3 }[m[2].toLowerCase()] ?? 4;
  return Number.isFinite(n) ? Math.floor(n * 1024 ** exp) : 0;
};

const FIELD = /<title>([\s\S]*?)<\/title>[\s\S]*?<nyaa:seeders>(\d+)<[\s\S]*?<nyaa:leechers>(\d+)<[\s\S]*?<nyaa:infoHash>([0-9a-fA-F]{40})<[\s\S]*?<nyaa:size>([^<]+)</;

class Provider {
  async search(q) {
    if (q.anime === false) return [];
    const out = [], seen = new Set();
    const terms = texts(q), ep = episodeOf(q), title = names(q)[0];
    // Anime releases often use "Show - 03" rather than "Show S01E03".
    const queries = ep && title && ep[0] === 1
      ? [terms[0], title + ' ' + String(ep[1]).padStart(2, '0')]
      : terms;
    for (const t of new Set(queries.filter(Boolean))) {
      const xml = await getText('https://nyaa.si/?' + query([['page', 'rss'], ['q', t], ['c', '1_0'], ['f', '0']]));
      for (const item of xml.split('<item>').slice(1)) {
        const c = FIELD.exec(item);
        if (!c || seen.has(c[4].toLowerCase())) continue;
        seen.add(c[4].toLowerCase());
        out.push({ infohash: c[4], name: unescape(c[1]), size: parseSize(c[5]), seeders: Number(c[2]), leechers: Number(c[3]) });
      }
    }
    return out;
  }
}

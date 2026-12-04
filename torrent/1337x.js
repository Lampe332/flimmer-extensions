// 1337x for Flimmer, ported from server/src/tsearch.rs (format v1, class Provider { async search(q) }).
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
const pathEnc = s => formEnc(s).replace(/\+/g, '%20');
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

const BASE = 'https://1337x.to';
const ROW = /<a href="(\/torrent\/\d+\/[^"]+)">([^<]+)<\/a>[\s\S]*?class="coll-2 seeds">(\d+)<[\s\S]*?class="coll-3 leeches">(\d+)<[\s\S]*?class="coll-4 size[^"]*">([^<]+)</g;
const firstMagnet = html => { const c = /href="(magnet:\?xt=urn:btih:[^"]+)"/.exec(html); return c ? unescape(c[1]) : null; };

class Provider {
  async search(q) {
    const t = texts(q)[0];
    if (!t) return [];
    const html = await getText(BASE + '/search/' + pathEnc(t) + '/1/');
    // The magnet is only on the detail page: fetch the best few.
    const rows = [...html.matchAll(ROW)].slice(0, 8);
    const pages = await Promise.all(rows.map(r => getText(BASE + r[1]).catch(() => null)));
    const out = [];
    rows.forEach((r, i) => {
      const magnet = pages[i] && firstMagnet(pages[i]);
      if (magnet) out.push({ magnet, name: unescape(r[2]), size: parseSize(r[5]), seeders: Number(r[3]), leechers: Number(r[4]) });
    });
    return out;
  }
}

// TokyoTosho for Flimmer, ported from server/src/tsearch.rs (format v1, class Provider { async search(q) }).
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
// Anime sites: bare titles; for an episode the first title plus its number ("Sousou no Frieren 05").
const animeQueries = q => {
  const list = names(q), ep = episodeOf(q);
  if (ep && list.length) return [list[0] + ' ' + String(ep[1]).padStart(2, '0'), list[0]];
  return list.slice(0, 2);
};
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
const items = (text, marker) => text.split(marker).slice(1);
// Text of the first <name>...</name> (attributes allowed), CDATA and entities resolved.
const xmlTag = (item, name) => {
  const open = '<' + name, close = '</' + name + '>';
  let from = 0, i;
  while ((i = item.indexOf(open, from)) >= 0) {
    const after = i + open.length, next = item[after];
    if (next === '>' || next === ' ') {
      const gt = item.indexOf('>', after);
      if (gt < 0) return null;
      const end = item.indexOf(close, gt + 1);
      return end < 0 ? null : unescape(item.slice(gt + 1, end));
    }
    from = after;
  }
  return null;
};
// Value of attr in the first <name ...> tag.
const tagAttr = (item, name, attr) => {
  const i = item.indexOf('<' + name + ' ');
  if (i < 0) return null;
  const gt = item.indexOf('>', i);
  if (gt < 0) return null;
  const tag = item.slice(i, gt), key = attr + '="', a = tag.indexOf(key);
  if (a < 0) return null;
  const end = tag.indexOf('"', a + key.length);
  return end < 0 ? null : unescape(tag.slice(a + key.length, end));
};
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
// "Fri, 26 Oct 2018 14:37:42 +0200" -> unix seconds (date precision).
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const rssDate = t => {
  const c = /(\d{1,2})\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(\d{4})/i.exec(t || '');
  if (!c) return null;
  const month = MONTHS.indexOf(c[2].toLowerCase()) + 1;
  return dateSecs(c[3] + '-' + String(month).padStart(2, '0') + '-' + String(Number(c[1])).padStart(2, '0'));
};
// "1.4 GB", "700 MiB", "1,2 GiB" -> bytes.
const parseSize = t => {
  const m = /([\d.,]+)\s*([kmgt])i?b/i.exec(t || '');
  if (!m) return 0;
  const n = Number(m[1].replace(/,/g, '.'));
  const exp = { k: 1, m: 2, g: 3 }[m[2].toLowerCase()] ?? 4;
  return Number.isFinite(n) ? Math.floor(n * 1024 ** exp) : 0;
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

const KEEP = ['Anime', 'Batch', 'Raws', 'Non-English', 'Drama'];
const hits = xml => items(xml, '<item>').flatMap(item => {
  if (!KEEP.includes(xmlTag(item, 'category') ?? '')) return [];
  const desc = xmlTag(item, 'description') ?? '', link = magnetIn(desc), name = xmlTag(item, 'title');
  if (!link || !parseMagnet(link) || name === null) return [];
  const s = /Size:\s*([\d.,]+\s*[KMGT]i?B)/.exec(desc);
  return [{ magnet: link, name, size: s ? parseSize(s[1]) : 0, seeders: 0, leechers: 0, noSeeds: true, added: rssDate(xmlTag(item, 'pubDate') ?? '') }];
});

class Provider {
  async search(q) {
    const out = [];
    for (const t of animeQueries(q)) out.push(...hits(await getText('https://www.tokyotosho.info/rss.php?' + query([['terms', t]]))));
    return out;
  }
}

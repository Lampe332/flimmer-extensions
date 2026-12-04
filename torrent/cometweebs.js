// Comet (for the weebs) for Flimmer, ported from server/src/tsearch.rs (format v1, class Provider { async search(q) }).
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
// "1.4 GB", "700 MiB", "1,2 GiB" -> bytes.
const parseSize = t => {
  const m = /([\d.,]+)\s*([kmgt])i?b/i.exec(t || '');
  if (!m) return 0;
  const n = Number(m[1].replace(/,/g, '.'));
  const exp = { k: 1, m: 2, g: 3 }[m[2].toLowerCase()] ?? 4;
  return Number.isFinite(n) ? Math.floor(n * 1024 ** exp) : 0;
};
// Language words of release names (release.rs LANG_WORDS), first match wins per row.
const LANG_WORDS = [['german|deutsch|ger|deu', 'de'], ['multi|ml', 'multi'], ['english|eng', 'en'], ['french|truefrench|vff|vfq|vfi|vf2|vf', 'fr'],
  ['italian|ita', 'it'], ['spanish|castellano|latino|esp|spa', 'es'], ['russian|rus', 'ru'], ['hindi|hin', 'hi'], ['polish|pl|pol', 'pl'],
  ['dutch|nl|nld|flemish', 'nl'], ['japanese|jap|jpn', 'ja'], ['korean|kor', 'ko'], ['chinese|chi|mandarin|cantonese', 'zh'],
  ['portuguese|por|pt br|dublado', 'pt'], ['turkish|tur', 'tr'], ['swedish|swe', 'sv'], ['danish|dan', 'da'], ['norwegian|nor', 'no'],
  ['finnish|fin', 'fi'], ['nordic', 'nordic'], ['czech|cze', 'cs'], ['hungarian|hun', 'hu'], ['ukrainian|ukr', 'uk'], ['arabic|ara', 'ar']]
  .map(([p, v]) => [new RegExp('(?:^| )(?:' + p + ')(?: |$)'), v]);
const normalize = s => s.toLowerCase().replace(/[^\p{L}\p{N}+]+/gu, ' ').trim();
const languagesIn = text => { const s = normalize(text); return LANG_WORDS.filter(([r]) => r.test(s)).map(([, v]) => v); };
const FLAGS = { DE: 'de', AT: 'de', CH: 'de', GB: 'en', US: 'en', AU: 'en', CA: 'en', FR: 'fr', BE: 'fr', IT: 'it', ES: 'es', MX: 'es', AR: 'es',
  RU: 'ru', UA: 'uk', IN: 'hi', CN: 'zh', TW: 'zh', HK: 'zh', JP: 'ja', KR: 'ko', PL: 'pl', NL: 'nl', PT: 'pt', BR: 'pt', TR: 'tr', SE: 'sv',
  DK: 'da', NO: 'no', FI: 'fi', CZ: 'cs', HU: 'hu', SA: 'ar', AE: 'ar', EG: 'ar' };
// Languages from flags, 🌎 (multi), 💃 (Latino) and "🌐 English + German" lines.
const statedLanguages = text => {
  const out = [], add = l => { if (!out.includes(l)) out.push(l); };
  const chars = Array.from(text), ind = c => c && c.codePointAt(0) >= 0x1f1e6 && c.codePointAt(0) <= 0x1f1ff;
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    if (ind(c) && ind(chars[i + 1])) {
      const l = FLAGS[String.fromCharCode(65 + c.codePointAt(0) - 0x1f1e6, 65 + chars[i + 1].codePointAt(0) - 0x1f1e6)];
      if (l) add(l);
      i++;
    } else if (c === '🌎') add('multi');
    else if (c === '💃') add('es');
  }
  for (const line of text.split('\n')) { const t = line.trim(); if (t.startsWith('🌐')) languagesIn(t.slice(2)).forEach(add); }
  return out;
};
const arr = v => (Array.isArray(v) ? v : []);
const trackersOf = s => arr(s.sources).filter(x => typeof x === 'string' && x.startsWith('tracker:')).map(x => x.slice(8));
const fileIdx = s => (Number.isInteger(s.fileIdx) && s.fileIdx >= 0 ? s.fileIdx : null);
// A hit with trackers travels as a magnet (the app reads hash and trackers from it).
const withTrackers = (hash, trackers, rest) => trackers.length
  ? { magnet: 'magnet:?xt=urn:btih:' + hash + trackers.map(t => '&tr=' + encodeURIComponent(t)).join(''), ...rest }
  : { infohash: hash, ...rest };

const BASE = 'https://cometfortheweebs.midnightignite.me';
const SOURCE = 'cometweebs';
// One stream -> hit: release name = first line not starting with an emoji (Comet: "📄 name"), else behaviorHints.filename;
// seeders after 👤 (MediaFusion also ▶️), size from videoSize or after 💾/📦.
function streamHit(s) {
  const raw = 'description' in s ? s.description : s.title;
  const text = typeof raw === 'string' ? raw : '';
  const hints = s.behaviorHints;
  const filename = str(hints, 'filename');
  const name = text.split('\n').map(l => l.replace(/\r$/, '').trim().replace(/^(?:📄)+/u, '').trim())
    .find(l => /^[\p{Alphabetic}\p{N}\[(【]/u.test(l)) ?? filename;
  const sm = /(?:👤|▶️)\s*(\d+)/u.exec(text);
  const seeders = sm ? Number(sm[1]) : null;
  const vs = hints && 'videoSize' in hints ? num(hints.videoSize) : 0;
  const zm = /(?:💾|📦)\s*([\d.,]+\s*[KMGT]i?B)/u.exec(text);
  const size = vs > 0 ? vs : zm ? parseSize(zm[1]) : 0;
  return withTrackers(str(s, 'infoHash'), trackersOf(s), {
    name, size, seeders: seeders ?? 0, leechers: 0, exact: true,
    // Comet's numbers come from debrid caches: 0 there means "not known".
    noSeeds: seeders === null || (seeders === 0 && SOURCE.startsWith('comet')),
    languages: statedLanguages(text), fileIndex: fileIdx(s),
  });
}

class Provider {
  async search(q) {
    if (!q.imdb) return []; // needs an IMDb id
    const ep = episodeOf(q);
    if (!ep && q.type === 'tv') return []; // needs an episode
    const path = ep ? 'series/' + q.imdb + ':' + ep[0] + ':' + ep[1] : 'movie/' + q.imdb;
    const v = await getJson(BASE + '/stream/' + path + '.json');
    return (Array.isArray(v && v.streams) ? v.streams : []).map(streamHit);
  }
}

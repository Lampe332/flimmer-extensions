// Zilean for Flimmer, ported from server/src/tsearch.rs (format v1, class Provider { async search(q) }).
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
// application/x-www-form-urlencoded (space = '+'), as reqwest's .query() writes it.
const formEnc = s => encodeURIComponent(s).replace(/[!'()~]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase()).replace(/%20/g, '+');
const query = params => params.map(([k, v]) => formEnc(k) + '=' + formEnc(String(v))).join('&');
// Language words of release names (release.rs LANG_WORDS), first match wins per row.
const LANG_WORDS = [['german|deutsch|ger|deu', 'de'], ['multi|ml', 'multi'], ['english|eng', 'en'], ['french|truefrench|vff|vfq|vfi|vf2|vf', 'fr'],
  ['italian|ita', 'it'], ['spanish|castellano|latino|esp|spa', 'es'], ['russian|rus', 'ru'], ['hindi|hin', 'hi'], ['polish|pl|pol', 'pl'],
  ['dutch|nl|nld|flemish', 'nl'], ['japanese|jap|jpn', 'ja'], ['korean|kor', 'ko'], ['chinese|chi|mandarin|cantonese', 'zh'],
  ['portuguese|por|pt br|dublado', 'pt'], ['turkish|tur', 'tr'], ['swedish|swe', 'sv'], ['danish|dan', 'da'], ['norwegian|nor', 'no'],
  ['finnish|fin', 'fi'], ['nordic', 'nordic'], ['czech|cze', 'cs'], ['hungarian|hun', 'hu'], ['ukrainian|ukr', 'uk'], ['arabic|ara', 'ar']]
  .map(([p, v]) => [new RegExp('(?:^| )(?:' + p + ')(?: |$)'), v]);
const normalize = s => s.toLowerCase().replace(/[^\p{L}\p{N}+]+/gu, ' ').trim();
const languagesIn = text => { const s = normalize(text); return LANG_WORDS.filter(([r]) => r.test(s)).map(([, v]) => v); };

const SITE = /^\s*www[ .][^-]{2,40}?\s+-\s+/i;
const CODES = ['de', 'en', 'fr', 'it', 'es', 'ru', 'uk', 'hi', 'zh', 'ja', 'ko', 'pl', 'nl', 'pt', 'tr', 'sv', 'da', 'no', 'fi', 'cs', 'hu', 'ar', 'multi'];
const langCode = code => { const c = code.trim().toLowerCase(); return CODES.includes(c) ? c : languagesIn(c)[0] ?? null; };
const hits = (v, imdb) => arr(v).map(t => ({
  infohash: str(t, 'info_hash'), name: str(t, 'raw_title').replace(SITE, ''), size: num(t.size), seeders: 0, leechers: 0, noSeeds: true,
  exact: !!imdb && imdb === str(t, 'imdb_id'), languages: arr(t.languages).filter(l => typeof l === 'string').map(langCode).filter(Boolean),
}));

class Provider {
  async search(q) {
    const out = [], ep = episodeOf(q);
    for (const t of names(q).slice(0, 2)) {
      const params = [['Query', t]];
      if (q.type === 'movie') params.push(['Category', 'movie']);
      else if (q.type === 'tv') { params.push(['Category', 'tvSeries']); if (ep) params.push(['Season', ep[0]], ['Episode', ep[1]]); }
      out.push(...hits(await getJson('https://zileanfortheweebs.midnightignite.me/dmm/filtered?' + query(params)), q.imdb));
    }
    return out;
  }
}

// StremThru Torz. The public P2P configuration contains no account or store token.
// Base64 of {"stores":[{"c":"p2p","t":""}]}, including padding.
'use strict';
const BASE = 'https://stremthru.elfhosted.com/stremio/torz/eyJzdG9yZXMiOlt7ImMiOiJwMnAiLCJ0IjoiIn1dfQ==/stream/';

const LANGUAGES = {
  '🇩🇪':'de', '🇬🇧':'en', '🇺🇸':'en', '🇫🇷':'fr', '🇮🇹':'it', '🇪🇸':'es',
  '🇲🇽':'es', '🇷🇺':'ru', '🇺🇦':'uk', '🇮🇳':'hi', '🇨🇳':'zh', '🇯🇵':'ja',
  '🇰🇷':'ko', '🇵🇱':'pl', '🇳🇱':'nl', '🇵🇹':'pt', '🇧🇷':'pt', '🇹🇷':'tr',
  '🇸🇪':'sv', '🇩🇰':'da', '🇳🇴':'no', '🇫🇮':'fi', '🇨🇿':'cs', '🇭🇺':'hu', '🇸🇦':'ar'
};

function audioLanguages(text) {
  // Flags on the speech-bubble line are subtitles, not audio.
  const audio = text.split(/\r?\n/).filter(line => line.trim().startsWith('🎙')).join(' ');
  const flags = audio.match(/[\u{1F1E6}-\u{1F1FF}]{2}/gu) || [];
  return [...new Set(flags.map(flag => LANGUAGES[flag]).filter(Boolean))];
}

function torzHit(row) {
  if (!row || typeof row.infoHash !== 'string' || !/^[a-f0-9]{40}$/i.test(row.infoHash) || /^0+$/.test(row.infoHash)) return null;
  const text = typeof row.description === 'string' ? row.description : '';
  const hints = row.behaviorHints || {};
  const file = typeof hints.filename === 'string' ? hints.filename.trim() : '';
  const name = file || (/📄[ \t]*([^\r\n]+)/u.exec(text)?.[1] || '').trim();
  if (!name) return null;
  const seeds = /👤\s*(\d+)/u.exec(text);
  const size = Number(hints.videoSize);
  const bytes = Number.isSafeInteger(size) && size > 0 ? size :
    /💾\s*([\d.,]+\s*[KMGT]i?B)/iu.exec(text)?.[1] || /📦\s*([\d.,]+\s*[KMGT]i?B)/iu.exec(text)?.[1] || 0;
  return {
    infohash: row.infoHash.toLowerCase(), name, size: bytes, exact: true,
    seeders: seeds ? Number(seeds[1]) : 0, noSeeds: !seeds, leechers: 0,
    fileIndex: Number.isSafeInteger(row.fileIdx) && row.fileIdx >= 0 ? row.fileIdx : null,
    languages: audioLanguages(text)
  };
}

class Provider {
  async search(q) {
    if (!q || typeof q.imdb !== 'string' || !/^tt\d+$/.test(q.imdb)) return [];
    const tv = q.type === 'tv' || (q.type == null && (q.season != null || q.episode != null));
    if (tv && !(Number.isSafeInteger(q.season) && q.season >= 0 && Number.isSafeInteger(q.episode) && q.episode > 0)) return [];
    const path = tv ? 'series/' + q.imdb + ':' + q.season + ':' + q.episode : 'movie/' + q.imdb;
    const response = await fetch(BASE + path + '.json');
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const data = await response.json();
    if (!Array.isArray(data?.streams)) throw new Error('Missing streams array');
    return data.streams.map(torzHit).filter(Boolean);
  }
}

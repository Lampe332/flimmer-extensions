// Optional network smoke test. Checks the selected title and episode without downloading media.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const { data } = JSON.parse(readFileSync(new URL('../dist/stream/flicx.json', import.meta.url), 'utf8'));

async function get(url) {
  assert.equal(url.origin, 'https://embed.beamcube.top');
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(15000) });
  assert.equal(response.status, 200, url.href);
  return response;
}

for (const [tmdb, title, season, episode] of [
  [550, 'Fight Club'],
  [27205, 'Inception'],
  [1396, 'Breaking Bad', 1, 1],
  [1396, 'Breaking Bad', 2, 4],
  [1396, 'Breaking Bad', 5, 16],
]) {
  const type = season === undefined ? 'movie' : 'tv';
  const player = new URL(data[type].replace('{tmdb}', tmdb).replace('{s}', season).replace('{e}', episode));
  const metadata = await (await get(new URL(player.pathname + '.json', player))).json();
  assert.equal(metadata.available, true);
  assert.equal(metadata.type, type);
  assert.equal(metadata.tmdb, tmdb);
  assert.equal(metadata.title, title);
  const html = await (await get(player)).text();
  assert.ok(html.includes('<title>' + title + ' ('), player.href);
  if (type === 'tv') {
    assert.equal(metadata.season, season);
    assert.equal(metadata.episode, episode);
    assert.ok(html.includes('(S' + season + ' E' + episode + ')'), player.href);
  }
  console.log('Verified metadata and player page:', player.pathname);
}

// node tests/torz-elfhosted.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const code = readFileSync(new URL('../torrent/torz-elfhosted.js', import.meta.url), 'utf8');
let lastUrl;
let status = 200;
let data;
const fetch = async url => {
  lastUrl = new URL(url);
  return { ok: status === 200, status, json: async () => data };
};
const provider = runInNewContext(code + '\nnew Provider()', { fetch });
const query = { type: 'tv', imdb: 'tt1234567', season: 1, episode: 2 };
for (const q of [{query:'test'}, {...query, imdb:'tt42/3'}, {...query, episode:0}, {...query, season:null}, {...query, episode:null}]) {
  assert.equal((await provider.search(q)).length, 0);
}
assert.equal(lastUrl, undefined);
const hash = 'AB'.repeat(20);
data = {streams:[
  {infoHash:hash, fileIdx:0, behaviorHints:{videoSize:12345, filename:'Example.S01E02.mkv'},
   description:'🎙️ 🇬🇧 🇺🇸\n💬 🇩🇪 🇯🇵\n📦 1 GB 👤 0\n📄 fallback'},
  {infoHash:'cd'.repeat(20),description:'🎙️ 🇩🇪 🇬🇧\n💾 800 MB 📦 8 GB\n📄 Other.mkv'},
  {infoHash:'ef'.repeat(20),description:'📄 Last.mkv\n👤 6'},
  {infoHash:'x',description:'📄 bad.mkv'}, {infoHash:hash}, null, {url:'https://example.org'}
]};
const rows = JSON.parse(JSON.stringify(await provider.search(query)));
assert.equal(lastUrl.origin, 'https://stremthru.elfhosted.com');
assert.ok(lastUrl.pathname.endsWith('/stream/series/tt1234567:1:2.json'));
assert.deepEqual(JSON.parse(Buffer.from(lastUrl.pathname.split('/')[3], 'base64')), {stores:[{c:'p2p', t:''}]});
assert.equal(rows.length, 3);
assert.deepEqual(rows[0], {infohash:hash.toLowerCase(),name:'Example.S01E02.mkv',size:12345,exact:true,seeders:0,noSeeds:false,leechers:0,fileIndex:0,languages:['en']});
assert.deepEqual(rows[1].languages, ['de','en']);
assert.equal(rows[1].noSeeds,true);
assert.equal(rows[1].fileIndex,null);
assert.equal(rows[1].name,'Other.mkv');
assert.equal(rows[1].size,'800 MB');
assert.equal(rows[2].seeders,6);
assert.deepEqual(rows[2].languages,[]);
data = {streams:[]};
assert.equal((await provider.search({imdb:query.imdb, type:'movie'})).length,0);
assert.ok(lastUrl.pathname.endsWith('/stream/movie/tt1234567.json'));
data = {};
await assert.rejects(provider.search(query), /Missing streams/);
status = 429;
await assert.rejects(provider.search(query), /HTTP 429/);
console.log('Torz tests passed');

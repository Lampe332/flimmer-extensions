import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { once } from 'node:events';
import { runInNewContext } from 'node:vm';
import { marketplaceServer } from '../tools/serve.mjs';

const root = new URL('../', import.meta.url);
const load = path => readFileSync(new URL(path, root), 'utf8');
const server = marketplaceServer();
server.listen(0,'127.0.0.1');
await once(server,'listening');
const base = 'http://127.0.0.1:' + server.address().port + '/';
try {
  const get = async url => {
    const res = await fetch(new URL(url,base));
    assert.equal(res.status,200);
    return res.text();
  };
  const entries = JSON.parse(await get('marketplace.json'));
  const local = JSON.parse(await get('marketplace.local.json'));
  assert.equal(new Set(entries.map(e => e.id)).size, entries.length);
  for (const kind of ['stream','torrent']) {
    const ids = entries.filter(e => e.type === kind+'-provider').map(e => e.id+'.json').sort();
    assert.ok(ids.length >= 10, 'At least 10 providers required for ' + kind);
    for (const folder of [kind,'dist/'+kind])
      assert.deepEqual(ids,readdirSync(new URL(folder+'/', root)).filter(f => f.endsWith('.json')).sort());
  }
  const scripts = {};
  const streams = entries.filter(e => e.type === 'stream-provider').map(e => e.id);
  const movieAndTV = [
    'cinesrc','cinezo','flicx','gokino','huhu','mapple','zona-hd','playapi','vidcore','vidfast','vidnest','vidoraac',
    'vidprime','vidrift','vidsrcbuzz','vidsrcsu','viduki','vidzen','vixsrc','watchly'
  ];
  const movieOnly = ['braflix','embedbandit','vidrock','framextv','kellerkino'];
  for (const id of [...movieAndTV, ...movieOnly]) assert.ok(streams.includes(id), 'Missing stream provider: ' + id);
  for (const id of ["vidnext", "vidcoreorg"]) assert.ok(!streams.includes(id));
  for (const [i, e] of entries.entries()) {
    assert.deepEqual(local[i], {...e, manifestURI:'http://127.0.0.1:8767/' + e.manifestURI});
    const text = await get(e.manifestURI);
    assert.equal(createHash('sha256').update(text).digest('hex'),e.sha256);
    assert.ok(Buffer.byteLength(text) < 1000000);
    const m = JSON.parse(text);
    for (const field of ['id','type','name','version','description','author','lang']) assert.equal(e[field],m[field]);
    if (m.type === 'stream-provider') {
      if (movieOnly.includes(m.id)) {
        assert.ok(m.data.movie);
        assert.equal(m.data.tv, '');
        assert.equal(m.data.no_ads, false);
      }
      if (movieAndTV.includes(m.id)) assert.ok(m.data.movie && m.data.tv, m.id);
      if (m.id === 'cinesrc') assert.equal(m.data.no_ads, false);
      if (['huhu','gokino','kellerkino','zona-hd'].includes(m.id)) {
        assert.equal(m.data.lookup, m.id);
        const episodes = ['gokino', 'zona-hd'].includes(m.id);
        assert.equal(m.minAppVersion, episodes ? '1.5.5' : '1.5.4');
        assert.equal(m.data.no_ads, false);
        assert.equal(m.lang, ['huhu','kellerkino'].includes(m.id) ? 'de' : 'ru');
        if (m.id === 'huhu') {
          assert.equal(m.data.movie, 'https://huhu.to/vod/source/video/tmdb:{tmdb}.json');
          assert.equal(m.data.tv, 'https://huhu.to/vod/source/video/tmdb:{tmdb}:{s}:{e}.json');
        } else {
          if (episodes) assert.equal(m.data.tv, 'https://www.mhub.mx/tmdb/item/video/tmdb:{tmdb}:{s}:{e}.json?language=ru');
          assert.equal(m.data.movie, 'https://www.mhub.mx/tmdb/item/video/tmdb:{tmdb}.json?language=' + m.lang);
        }
      }
      for (const key of ['movie','tv']) {
        const t = m.data[key];
        if (!t) continue;
        assert.match(t,/\{tmdb\}|\{imdb\}/);
        if (key === 'tv') {assert.match(t,/\{s\}/);assert.match(t,/\{e\}/);}
        const link = new URL(t.replaceAll('{tmdb}','1396').replaceAll('{imdb}','tt0903747').replaceAll('{s}','2').replaceAll('{e}','4'));
        assert.equal(link.protocol,'https:');
        if (m.id === 'flicx') {
          assert.equal(m.data.no_ads, false);
          assert.equal(link.href, key === 'movie'
            ? 'https://embed.beamcube.top/embed/movie/1396?autoplay=1&sub=de'
            : 'https://embed.beamcube.top/embed/tv/1396/2/4?autoplay=1&sub=de&next=0&episodes=0');
        }
        if (m.id === 'watchly') {
          assert.equal(m.data.no_ads, false);
          assert.equal(link.href, key === 'movie'
            ? 'https://watchly.bz/movie/1396/watch'
            : 'https://watchly.bz/tv/1396/watch?season=2&episode=4');
        }
      }
    } else {
      assert.equal(m.payloadURI,undefined);
      assert.equal(m.payload,load('torrent/'+m.id+'.js').replaceAll('\r\n','\n'));
      scripts[m.id] = m.payload;
    }
  }
  assert.equal((await fetch(base+'torrent/knaben.js')).status,404);
  assert.equal((await fetch(base+'marketplace.json',{method:'POST'})).status,405);
  const hash = 'ab'.repeat(20);
  for (const [id,code] of Object.entries(scripts)) {
    const calls = [];
    const fetch = async (url, options={}) => {
      calls.push({url, options});
      const data = {
        knaben: {hits:[{title:'Sample',hash,seeders:10,bytes:55000}]},
        eztv: {torrents:[{filename:'Sample.S01E03.mkv',hash,size_bytes:55000,season:1,episode:3,seeds:8},
          {filename:'Sample.S01E04.mkv',hash,size_bytes:60000,season:1,episode:4,seeds:7}]},
        zilean: [{raw_title:'Sample.S01E03',info_hash:hash,size:55000,imdb_id:'tt1234567',languages:['German']}],
      }[id] ?? {streams:[{infoHash:hash,description:'📄 Sample.mkv\n👤 7',behaviorHints:{filename:'Sample.mkv',videoSize:9000},fileIdx:0}]};
      const body = {
        animetosho:'home_list_entry <div class="link"><a href="/example">Sample - 03</a></div> Total file size: 55,000 bytes Seeders: 4 / Leechers: 1 <a href="magnet:?xt=urn:btih:'+hash+'">link</a>',
        nyaa:'<item><title>Sample - 03</title><nyaa:seeders>4</nyaa:seeders><nyaa:leechers>1</nyaa:leechers><nyaa:infoHash>'+hash+'</nyaa:infoHash><nyaa:size>700 MiB</nyaa:size></item>',
        bt4g:'<item><title>Sample</title><link>magnet:?xt=urn:btih:'+hash+'</link><description><![CDATA[Sample<br>700 MB]]></description></item>',
      }[id] ?? JSON.stringify(data);
      return {ok:true,status:200,text:async()=>body,json:async()=>data};
    };
    const p = runInNewContext(code + '\nnew Provider()', {fetch});
    const q = {query:'Sample',names:['Sample'],texts:['Sample'],anime:false};
    if (!['knaben','bt4g','zilean'].includes(id)) {
      assert.equal((await p.search(q)).length,0);
      assert.equal(calls.length,0);
    }
    if (['comet','torrentsdb','torz-elfhosted','mediafusion','eztv'].includes(id)) {
      assert.equal((await p.search({...q,imdb:'tt1234567',type:'tv'})).length,0);
      assert.equal(calls.length,0);
    }
    const hits = await p.search({...q,anime:true,imdb:'tt1234567',type:'tv',season:1,episode:3});
    assert.ok(hits.length>0);
    const h = hits[0];
    assert.ok(h.name.includes('Sample') && h.size>0 && (h.infohash===hash || h.magnet?.includes(hash)));
    if (id==='animetosho') assert.equal(h.seeders,4);
    else if (id==='knaben') assert.equal(calls[0].options.method,'POST');
    else if (id==='bt4g') assert.ok(h.noSeeds);
    else if (id==='eztv') {
      assert.equal(hits.length,1);
      assert.equal(h.name,'Sample.S01E03');
      assert.equal(h.seeders,8);
    }
    else if (id==='nyaa') {
      assert.equal(calls.length,2);
      assert.equal(new URL(calls[1].url).searchParams.get('q'),'Sample 03');
      assert.equal(hits.length,1);
      assert.equal(h.seeders,4);
    }
    else if (id==='zilean') {
      assert.ok(h.exact && h.noSeeds && h.languages.includes('de'));
      assert.equal(new URL(calls[0].url).searchParams.get('Episode'),'3');
    }
    else {
      assert.match(calls[0].url,/\/series\/tt1234567:1:3\.json$/);
      assert.equal(h.fileIndex,0);
    }
  }
  console.log(entries.length + ' manifests verified over HTTP, all provider fixtures passed.');
} finally {
  server.close();
}

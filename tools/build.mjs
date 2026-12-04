// Builds marketplace.json, marketplace.local.json and dist/ from stream/ and torrent/.
// Usage: node tools/build.mjs [github-owner]   (default owner: OWNER, or env FLIMMER_EXT_OWNER)
import { readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const owner = process.argv[2] || process.env.FLIMMER_EXT_OWNER || 'OWNER';
const REMOTE = `https://raw.githubusercontent.com/${owner}/flimmer-extensions/HEAD/`;
const LOCAL = 'http://127.0.0.1:8765/';
const ID = /^[a-z0-9][a-z0-9-]{1,40}$/;
const TYPES = { stream: 'stream-provider', torrent: 'torrent-provider' };

rmSync(join(root, 'dist'), { recursive: true, force: true });
const entries = [];
for (const dir of Object.keys(TYPES)) {
  mkdirSync(join(root, 'dist', dir), { recursive: true });
  for (const file of readdirSync(join(root, dir)).filter((f) => f.endsWith('.json')).sort()) {
    const m = JSON.parse(readFileSync(join(root, dir, file), 'utf8'));
    if (!ID.test(m.id) || `${m.id}.json` !== file) throw new Error(`bad id in ${dir}/${file}`);
    if (m.type !== TYPES[dir]) throw new Error(`bad type in ${dir}/${file}`);
    if (dir === 'stream' && !(m.data && (m.data.movie || m.data.tv))) throw new Error(`no data in ${file}`);
    const out = { ...m };
    if (m.payloadURI) {
      out.payload = readFileSync(join(root, m.payloadURI), 'utf8');
      delete out.payloadURI;
    }
    if (dir === 'torrent' && !out.payload) throw new Error(`no payload for ${file}`);
    writeFileSync(join(root, 'dist', dir, file), JSON.stringify(out, null, 2) + '\n');
    const { id, name, version, type, author, description, lang } = m;
    entries.push({ id, name, version, type, author, description, lang, path: `dist/${dir}/${file}` });
  }
}
const list = (base) => entries.map(({ path, ...e }) => ({ ...e, manifestURI: base + path }));
writeFileSync(join(root, 'marketplace.json'), JSON.stringify(list(REMOTE), null, 2) + '\n');
writeFileSync(join(root, 'marketplace.local.json'), JSON.stringify(list(LOCAL), null, 2) + '\n');
const count = (t) => entries.filter((e) => e.type === t).length;
console.log(`stream ${count('stream-provider')} torrent ${count('torrent-provider')} owner ${owner}`);

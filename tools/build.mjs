// Build a movable v1 marketplace. Relative manifest URIs work locally and on GitHub.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const files = new Map();
const entries = [];
const ids = new Set();
const json = object => JSON.stringify(object, null, 2) + '\n';

for (const kind of ['stream', 'torrent']) {
  const names = readdirSync(join(root, kind)).filter(name => name.endsWith('.json')).sort();
  if (!names.length) throw new Error('No sources in ' + kind);
  for (const file of names) {
    const source = join(root, kind, file);
    const m = JSON.parse(readFileSync(source, 'utf8'));
    const {id, name, type, version, author, description, lang} = m;
    if (!/^[a-z0-9][a-z0-9-]{1,40}$/.test(id) || file !== id + '.json' || ids.has(id))
      throw new Error('Invalid or duplicate id in ' + file);
    ids.add(id);
    if (type !== kind + '-provider' || !name?.trim() || !/^\d+\.\d+\.\d+$/.test(version))
      throw new Error('Invalid provider in ' + file);
    if (kind === 'stream') {
      if (!(m.data?.movie || m.data?.tv) || m.payloadURI || m.payload) throw new Error('Invalid stream in ' + file);
      for (const key of ['movie', 'tv']) {
        const template = m.data[key];
        if (!template) continue;
        const sample = template.replace(/\{(?:tmdb|imdb|s|e)\}/g, '1');
        if (/[{}]/.test(sample) || new URL(sample).protocol !== 'https:')
          throw new Error('Invalid template in ' + file);
      }
    } else {
      if (m.payloadURI) {
        if (m.payloadURI !== 'torrent/' + id + '.js' || m.payload) throw new Error('Unexpected script in ' + file);
        m.payload = readFileSync(join(root, m.payloadURI), 'utf8').replaceAll('\r\n', '\n');
        delete m.payloadURI;
      }
      if (!m.payload?.trim()) throw new Error('No script in ' + file);
    }
    const manifestURI = 'dist/' + kind + '/' + file;
    const data = json(m);
    if (Buffer.byteLength(data) > 1000000) throw new Error('File too large: ' + file);
    const sha256 = createHash('sha256').update(data).digest('hex');
    files.set(manifestURI, data);
    entries.push({id, name, version, type, author, description, lang, manifestURI, sha256});
  }
}

// Replace only generated JSON, after every source file passed validation.
for (const kind of ['stream','torrent']) {
  const dir = join(root,'dist',kind);
  mkdirSync(dir,{recursive:true});
  for (const file of readdirSync(dir)) {
    if (file.endsWith('.json') && !files.has('dist/' + kind + '/' + file)) rmSync(join(dir,file));
  }
}
for (const [path, data] of files) writeFileSync(join(root, path), data);
writeFileSync(join(root, 'marketplace.json'), json(entries));
const local = entries.map(e => ({...e, manifestURI: 'http://127.0.0.1:8767/' + e.manifestURI}));
writeFileSync(join(root, 'marketplace.local.json'), json(local));
console.log('Built ' + entries.length + ' extensions.');

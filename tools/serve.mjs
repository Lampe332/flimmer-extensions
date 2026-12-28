import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
export function marketplaceServer() {
  const read = file => readFileSync(new URL(file, root));
  const index = read('marketplace.json');
  const local = read('marketplace.local.json');
  const resources = new Map([['/marketplace.json', index], ['/marketplace.local.json', local]]);
  const entries = JSON.parse(index);
  const localEntries = JSON.parse(local);
  if (!entries.length || entries.length !== localEntries.length) throw new Error('Rebuild both lists first.');
  for (const [i, entry] of entries.entries()) {
    const { id, type, manifestURI, sha256 } = entry;
    const kind = type === 'stream-provider' ? 'stream' : type === 'torrent-provider' ? 'torrent' : null;
    if (!kind || !/^[a-z0-9][a-z0-9-]{1,40}$/.test(id) || manifestURI !== 'dist/' + kind + '/' + id + '.json')
      throw new Error('Unexpected entry: ' + id);
    const bytes = read(manifestURI);
    if (sha256 !== createHash('sha256').update(bytes).digest('hex') ||
        localEntries[i].sha256 !== sha256 || localEntries[i].manifestURI !== 'http://127.0.0.1:8767/' + manifestURI)
      throw new Error('Rebuild before starting: ' + id);
    resources.set('/' + manifestURI, bytes);
  }
  // Only serve the preloaded public lists and the files they reference.
  return createServer((req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405).end();
    const body = resources.get(req.url.split('?')[0]);
    if (!body) return res.writeHead(404).end();
    res.writeHead(200, {'Content-Type':'application/json; charset=utf-8',
      'Content-Length':body.length, 'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff'});
    res.end(req.method === 'HEAD' ? undefined : body);
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const server = marketplaceServer();
  server.on('error', err => {
    console.error(err.code === 'EADDRINUSE' ? 'Port 8767 ist schon belegt. Den laufenden Server zuerst pruefen.' : err.message);
    process.exitCode = 1;
  });
  server.listen(8767, '127.0.0.1', () => {
    console.log('Flimmer - lokaler Marketplace');
    console.log('http://127.0.0.1:8767/marketplace.json');
    console.log('Zum Beenden Strg+C druecken oder Fenster schliessen.');
    if (process.argv.includes('--preview')) {
      const timer = setTimeout(() => server.close(), 60 * 60 * 1000);
      server.on('request', () => timer.refresh());
      server.on('close', () => clearTimeout(timer));
    }
  });
}

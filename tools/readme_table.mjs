// Rewrites the extension tables in README.md from marketplace.json.
// Usage: node tools/readme_table.mjs
// Replaces everything between <!-- extensions:start --> and <!-- extensions:end -->.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const list = JSON.parse(readFileSync(join(root, 'marketplace.json'), 'utf8'));
const cell = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();

function table(type, dir) {
  const rows = list
    .filter((e) => e.type === type)
    .sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));
  const out = ['| Name | id | Lang | What it does |', '|---|---|---|---|'];
  for (const e of rows) {
    out.push(`| [${cell(e.name)}](${dir}/${e.id}.json) | \`${e.id}\` | ${cell(e.lang)} | ${cell(e.description)} |`);
  }
  return { text: out.join('\n'), count: rows.length };
}

const stream = table('stream-provider', 'stream');
const torrent = table('torrent-provider', 'torrent');
const block = [
  '<!-- extensions:start -->',
  `### Stream providers (${stream.count})`,
  '',
  'Embed players. Flimmer fills in the title and opens the player page.',
  '',
  stream.text,
  '',
  `### Torrent sources (${torrent.count})`,
  '',
  'Search sources written as small JavaScript files. Flimmer sends the title and gets back releases.',
  '',
  torrent.text,
  '<!-- extensions:end -->',
].join('\n');

const file = join(root, 'README.md');
const md = readFileSync(file, 'utf8');
const re = /<!-- extensions:start -->[\s\S]*<!-- extensions:end -->/;
if (!re.test(md)) throw new Error('markers not found in README.md');
writeFileSync(file, md.replace(re, () => block));
console.log(`README.md updated: ${stream.count} stream providers, ${torrent.count} torrent sources`);

// The Pirate Bay through the apibay.org JSON API (video category 200).
class Provider {
  async search(q) {
    const url = 'https://apibay.org/q.php?q=' + encodeURIComponent(q.query) + '&cat=200';
    const res = await fetch(url);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const list = await res.json();
    if (!Array.isArray(list)) throw new Error('unexpected answer');
    return list
      .filter(t => Number(t.id) !== 0) // "No results returned" placeholder
      .map(t => ({
        infohash: t.info_hash,
        name: t.name,
        size: Number(t.size) || 0,
        seeders: Number(t.seeders) || 0,
        leechers: Number(t.leechers) || 0,
        added: Number(t.added) || null,
      }));
  }
}

// Research helper (re-run): only attractions + markets, throttled, with retry on HTTP 429.
import fs from 'fs';
import prisma from '../src/prisma';

const UA = { 'User-Agent': 'AITravelGo-image-research/1.0 (local dev)' };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function api(host: string, params: Record<string, string>) {
  const url = `https://${host}/w/api.php?${new URLSearchParams({ format: 'json', origin: '*', ...params })}`;
  for (let attempt = 0; attempt < 6; attempt++) {
    const res = await fetch(url, { headers: UA });
    if (res.status === 429) {
      const wait = (Number(res.headers.get('retry-after')) || 5) * 1000 * (attempt + 1);
      await sleep(wait);
      continue;
    }
    if (!res.ok) throw new Error(`${host} ${res.status}`);
    return res.json() as Promise<any>;
  }
  throw new Error('rate limited');
}

async function lookup(host: string, query: string) {
  const s = await api(host, { action: 'query', list: 'search', srsearch: query, srlimit: '3' });
  const titles: string[] = (s.query?.search ?? []).map((r: any) => r.title);
  if (!titles.length) return [];
  await sleep(800);
  const p = await api(host, {
    action: 'query', prop: 'pageimages|coordinates', piprop: 'thumbnail|name', pithumbsize: '800',
    titles: titles.join('|'), redirects: '1',
  });
  const pages: any[] = Object.values(p.query?.pages ?? {});
  return titles.map((t) => {
    const pg = pages.find((x) => x.title === t);
    return { title: t, thumb: pg?.thumbnail?.source ?? null, file: pg?.pageimage ?? null, coord: pg?.coordinates?.[0] ? `${pg.coordinates[0].lat},${pg.coordinates[0].lon}` : null };
  });
}

(async () => {
  const prior: any[] = JSON.parse(fs.readFileSync('scripts/.wiki-candidates.json', 'utf8'));
  const done = new Map<string, any>(prior.filter((e) => e.vi).map((e) => [e.name, e]));
  const places = await prisma.place.findMany({ select: { name: true, city: true, category: true, lat: true, lng: true }, orderBy: { name: 'asc' } });
  const seen = new Set<string>();
  const out: any[] = [];
  for (const p of places) {
    const base = p.name.replace(/\(.*?\)/g, '').trim();
    if (seen.has(base)) continue;
    seen.add(base);
    if (!(p.category === 'ATTRACTION' || base.startsWith('Chợ'))) continue;
    if (done.has(p.name)) { out.push(done.get(p.name)); continue; }
    try {
      const vi = await lookup('vi.wikipedia.org', `${base} ${p.city}`);
      out.push({ name: p.name, city: p.city, category: p.category, lat: p.lat, lng: p.lng, vi });
    } catch (e: any) {
      out.push({ name: p.name, city: p.city, category: p.category, error: e.message });
    }
    await sleep(1200);
  }
  fs.writeFileSync('scripts/.wiki-candidates.json', JSON.stringify(out, null, 1));
  console.log('done', out.length, 'errors', out.filter((e) => e.error).length);
  await prisma.$disconnect();
})();

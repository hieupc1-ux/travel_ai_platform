// Verifies, with a client generated from the NEW schema, that the Place queries used by the
// /places API return imageUrl/imageCredit and that filters/search keep working.
import { PrismaClient } from '../.tmp-client';

const prisma = new PrismaClient();

async function q(label: string, where: any) {
  const items = await prisma.place.findMany({ where, orderBy: { name: 'asc' }, take: 100 });
  const withImg = items.filter((p) => p.imageUrl).length;
  console.log(`${label.padEnd(34)} total=${String(items.length).padStart(3)} withImage=${String(withImg).padStart(3)} withoutImage=${items.length - withImg}`);
  return items;
}

(async () => {
  console.log('Place rows:', await prisma.place.count());
  await q('all', {});
  await q('category=ATTRACTION', { category: 'ATTRACTION' });
  await q('category=RESTAURANT', { category: 'RESTAURANT' });
  await q('category=CAFE', { category: 'CAFE' });
  await q('city=Vũng Tàu', { city: { equals: 'Vũng Tàu', mode: 'insensitive' } });
  await q('city=Phan Thiết', { city: { equals: 'Phan Thiết', mode: 'insensitive' } });
  await q('city=Đà Lạt', { city: { equals: 'Đà Lạt', mode: 'insensitive' } });
  const bd = await q('search="bạch dinh"', { name: { contains: 'bạch dinh', mode: 'insensitive' } });
  const od = await q('search="ông địa"', { name: { contains: 'ông địa', mode: 'insensitive' } });
  for (const p of [...bd, ...od]) console.log(`  - ${p.name} (${p.city}) :: ${p.imageUrl} :: ${p.imageCredit}`);

  const dup = await prisma.$queryRaw<Array<{ name: string; city: string; n: bigint }>>`SELECT name, city, COUNT(*) n FROM "Place" GROUP BY name, city HAVING COUNT(*) > 1`;
  console.log('Duplicate (name, city) rows:', dup.length);
  const distinct = await prisma.$queryRaw<Array<{ n: bigint }>>`SELECT COUNT(DISTINCT image_url) n FROM "Place" WHERE image_url IS NOT NULL`;
  console.log('Distinct image URLs in use:', String(distinct[0].n));
  await prisma.$disconnect();
})();

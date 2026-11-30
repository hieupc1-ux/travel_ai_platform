import prisma from '../src/prisma';

(async () => {
  try {
    const places = await prisma.place.findMany({ orderBy: [{ city: 'asc' }, { category: 'asc' }, { name: 'asc' }] });
    console.log('TOTAL', places.length);
    for (const p of places) console.log(`${p.id} | ${p.city} | ${p.category} | ${p.name} | ${p.address ?? ''} | ${p.lat},${p.lng}`);
    const cols = await prisma.$queryRaw<Array<{ column_name: string }>>`SELECT column_name FROM information_schema.columns WHERE table_name='Place'`;
    console.log('COLUMNS', cols.map((c) => c.column_name).join(','));
  } finally {
    await prisma.$disconnect();
  }
})();

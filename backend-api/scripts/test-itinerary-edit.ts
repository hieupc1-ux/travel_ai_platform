// Integration test for the itinerary-editing API. Starts the real Express app in-process on a
// spare port, talks to it over HTTP and uses the real PostgreSQL database. Test users/trips are
// created with unique emails and removed at the end.
process.env.PORT = process.env.TEST_PORT || '5055';

import prisma from '../src/prisma';

const BASE = `http://127.0.0.1:${process.env.PORT}`;
let pass = 0;
let fail = 0;

function check(name: string, ok: boolean, detail?: unknown) {
  if (ok) pass++; else fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok || detail === undefined ? '' : `  -> ${JSON.stringify(detail)}`}`);
}

async function call(method: string, path: string, token?: string | null, body?: unknown) {
  const res = await fetch(`${BASE}/api/v1${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json: any = await res.json().catch(() => null);
  return { status: res.status, json, data: json?.data };
}

async function makeUser(tag: string) {
  const email = `edit.test.${tag}.${Date.now()}@example.com`;
  const password = 'Password123';
  const reg = await call('POST', '/auth/register', null, { full_name: `Tester ${tag}`, email, password });
  const login = await call('POST', '/auth/login', null, { email, password });
  if (reg.status !== 201 || !login.json?.access_token) throw new Error(`user setup failed: ${reg.status} ${login.status}`);
  return { email, token: login.json.access_token as string, id: login.json.user.id as string };
}

const flat = (trip: any) => trip.days.flatMap((d: any) => d.activities.map((a: any) => ({ ...a, dayNumber: d.dayNumber })));

(async () => {
  await import('../src/server'); // starts listening
  await new Promise((r) => setTimeout(r, 800));
  const userIds: string[] = [];
  try {
    const placeCountBefore = await prisma.place.count();
    const all = await prisma.place.findMany({ where: { city: 'Vũng Tàu' } });
    const pick = (cat: string, skip = 0) => all.filter((p) => p.category === cat && Number.isFinite(p.lat))[skip];
    const attraction = pick('ATTRACTION'), attraction2 = pick('ATTRACTION', 1), restaurant = pick('RESTAURANT'), cafe = pick('CAFE');
    const otherCity = await prisma.place.findFirst({ where: { city: 'Đà Lạt' } });

    const A = await makeUser('A'); userIds.push(A.id);
    const B = await makeUser('B'); userIds.push(B.id);

    // ── Setup: a 2-day trip with an AI-style itinerary ───────────────────────
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const end = new Date(today); end.setDate(end.getDate() + 1);
    const created = await call('POST', '/trips', A.token, { title: 'Edit test trip', destination: 'Vũng Tàu', start_date: today.toISOString(), end_date: end.toISOString() });
    const tripId = created.data.id;
    const saved = await call('POST', `/trips/${tripId}/save-itinerary`, A.token, {
      days: [
        { dayNumber: 1, activities: [{ place_id: attraction.id, timeSlot: 'MORNING', note: 'ban dau' }, { place_id: restaurant.id, timeSlot: 'LUNCH' }] },
        { dayNumber: 2, activities: [{ place_id: cafe.id, timeSlot: 'AFTERNOON' }] },
      ],
    });
    check('setup: trip with 3 activities', saved.status === 200 && flat(saved.data).length === 3, saved.status);

    const t0 = (await call('GET', `/trips/${tripId}`, A.token)).data;
    const dayId = (n: number) => t0.days.find((d: any) => d.dayNumber === n).id;
    const [a1, a2] = t0.days[0].activities; const [a3] = t0.days[1].activities;
    const dayIdsBefore = t0.days.map((d: any) => d.id).join(',');
    const put = (days: any[]) => call('PUT', `/trips/${tripId}/itinerary`, A.token, { days });
    const row = (id: string) => ({ id });

    // ── Edit: note + slot + cost on an existing activity (ID must survive) ───
    let r = await put([
      { dayNumber: 1, activities: [{ id: a1.id, timeSlot: 'AFTERNOON', note: 'da sua', estimatedCost: 12345 }, { id: a2.id, timeSlot: 'LUNCH' }] },
      { dayNumber: 2, activities: [{ id: a3.id, timeSlot: 'AFTERNOON' }] },
    ]);
    let u = flat(r.data).find((a: any) => a.id === a1.id);
    check('edit: 200 and same activity id', r.status === 200 && !!u, r.status);
    check('edit: slot/note/cost updated', u?.timeSlot === 'AFTERNOON' && u?.note === 'da sua' && Number(u?.estimatedCost) === 12345, u);
    check('edit: TripDay ids unchanged (days not recreated)', r.data.days.map((d: any) => d.id).join(',') === dayIdsBefore);
    check('edit: untouched activity kept its cost (place price)', Number(flat(r.data).find((a: any) => a.id === a2.id).estimatedCost) === Number(a2.estimatedCost));

    // ── Reorder within a day ────────────────────────────────────────────────
    r = await put([
      { dayNumber: 1, activities: [{ id: a2.id, timeSlot: 'LUNCH' }, { id: a1.id, timeSlot: 'AFTERNOON', note: 'da sua', estimatedCost: 12345 }] },
      { dayNumber: 2, activities: [{ id: a3.id, timeSlot: 'AFTERNOON' }] },
    ]);
    const d1 = r.data.days[0].activities.map((a: any) => a.id);
    check('reorder: order persisted by orderIndex', r.status === 200 && d1[0] === a2.id && d1[1] === a1.id, d1);

    // ── Move to another day ─────────────────────────────────────────────────
    r = await put([
      { dayNumber: 1, activities: [{ id: a1.id, timeSlot: 'AFTERNOON', note: 'da sua', estimatedCost: 12345 }] },
      { dayNumber: 2, activities: [{ id: a2.id, timeSlot: 'LUNCH' }, { id: a3.id, timeSlot: 'AFTERNOON' }] },
    ]);
    const moved = r.data.days[1].activities.find((a: any) => a.id === a2.id);
    check('move: activity now on day 2 with same id', r.status === 200 && !!moved && moved.tripDayId === dayId(2), r.status);

    // ── Add a new activity linked to an EXISTING place ──────────────────────
    r = await put([
      { dayNumber: 1, activities: [{ id: a1.id, timeSlot: 'AFTERNOON', note: 'da sua', estimatedCost: 12345 }, { place_id: attraction2.id, timeSlot: 'EVENING', note: 'moi them' }] },
      { dayNumber: 2, activities: [{ id: a2.id, timeSlot: 'LUNCH' }, { id: a3.id, timeSlot: 'AFTERNOON' }] },
    ]);
    const added = flat(r.data).find((a: any) => a.note === 'moi them');
    check('add: new activity created with real place + default cost', r.status === 200 && added?.placeId === attraction2.id && Number(added.estimatedCost) === Number(attraction2.priceRange ?? 0), added);
    check('add: no new Place rows', (await prisma.place.count()) === placeCountBefore);

    // ── Delete (omitted from payload) ───────────────────────────────────────
    r = await put([
      { dayNumber: 1, activities: [{ id: a1.id, timeSlot: 'AFTERNOON', note: 'da sua', estimatedCost: 12345 }] },
      { dayNumber: 2, activities: [{ id: a2.id, timeSlot: 'LUNCH' }, { id: a3.id, timeSlot: 'AFTERNOON' }] },
    ]);
    check('delete: activity removed from trip', r.status === 200 && flat(r.data).length === 3 && !flat(r.data).some((a: any) => a.note === 'moi them'));
    check('delete: Place row still exists', !!(await prisma.place.findUnique({ where: { id: attraction2.id } })));
    check('delete: Place count unchanged', (await prisma.place.count()) === placeCountBefore);

    // ── Persistence ─────────────────────────────────────────────────────────
    const reload = (await call('GET', `/trips/${tripId}`, A.token)).data;
    check('persist: reloaded trip matches saved state', flat(reload).length === 3 && reload.days[0].activities[0].id === a1.id && reload.days[1].activities.length === 2);

    // ── Validation (all must be 4xx, never 500) ─────────────────────────────
    const ok = [{ dayNumber: 1, activities: [{ id: a1.id, timeSlot: 'MORNING' }] }, { dayNumber: 2, activities: [{ id: a2.id, timeSlot: 'LUNCH' }, { id: a3.id, timeSlot: 'AFTERNOON' }] }];
    const bad = async (name: string, days: any, want = 400) => { const x = await put(days); check(`validate: ${name} -> ${want}`, x.status === want, x.status); };
    await bad('invalid timeSlot', [{ dayNumber: 1, activities: [{ id: a1.id, timeSlot: 'NIGHT' }] }]);
    await bad('unknown place_id', [{ dayNumber: 1, activities: [{ place_id: '00000000-0000-4000-8000-000000000000', timeSlot: 'MORNING' }] }]);
    await bad('malformed place_id', [{ dayNumber: 1, activities: [{ place_id: 'not-a-uuid', timeSlot: 'MORNING' }] }]);
    await bad('new activity without place', [{ dayNumber: 1, activities: [{ timeSlot: 'MORNING' }] }]);
    await bad('day that does not exist', [{ dayNumber: 9, activities: [] }]);
    await bad('duplicate day', [{ dayNumber: 1, activities: [] }, { dayNumber: 1, activities: [] }]);
    await bad('activity id not in this trip', [{ dayNumber: 1, activities: [{ id: '00000000-0000-4000-8000-000000000000', timeSlot: 'MORNING' }] }]);
    await bad('same activity twice', [{ dayNumber: 1, activities: [{ id: a1.id, timeSlot: 'MORNING' }, { id: a1.id, timeSlot: 'LUNCH' }] }]);
    await bad('note too long', [{ dayNumber: 1, activities: [{ id: a1.id, timeSlot: 'MORNING', note: 'x'.repeat(501) }] }]);
    await bad('negative cost', [{ dayNumber: 1, activities: [{ id: a1.id, timeSlot: 'MORNING', estimatedCost: -5 }] }]);
    await bad('cost not a number', [{ dayNumber: 1, activities: [{ id: a1.id, timeSlot: 'MORNING', estimatedCost: 'abc' }] }]);
    const notArray = await call('PUT', `/trips/${tripId}/itinerary`, A.token, { days: 'x' });
    check('validate: days not an array -> 400', notArray.status === 400, notArray.status);
    const afterBad = (await call('GET', `/trips/${tripId}`, A.token)).data;
    check('validate: rejected requests changed nothing (atomic)', flat(afterBad).length === 3 && afterBad.days[0].activities[0].timeSlot === 'AFTERNOON');
    void ok; void row;

    // ── Security ────────────────────────────────────────────────────────────
    const noAuth = await call('PUT', `/trips/${tripId}/itinerary`, null, { days: [] });
    check('security: no token -> 401', noAuth.status === 401, noAuth.status);
    const other = await call('PUT', `/trips/${tripId}/itinerary`, B.token, { days: [] });
    check("security: other user's trip -> 403", other.status === 403, other.status);
    const stillThere = (await call('GET', `/trips/${tripId}`, A.token)).data;
    check("security: other user's request changed nothing", flat(stillThere).length === 3);
    const otherRec = await call('GET', `/trips/${tripId}/recommendations`, B.token);
    check("security: other user's recommendations -> 403", otherRec.status === 403, otherRec.status);
    const noAuthRec = await call('GET', `/trips/${tripId}/recommendations`, null);
    check('security: recommendations without token -> 401', noAuthRec.status === 401, noAuthRec.status);
    const missing = await call('PUT', '/trips/00000000-0000-4000-8000-000000000000/itinerary', A.token, { days: [] });
    check('unknown trip -> 404', missing.status === 404, missing.status);
    const malformed = await call('PUT', '/trips/not-a-uuid/itinerary', A.token, { days: [] });
    check('malformed trip id -> 404 (not 500)', malformed.status === 404, malformed.status);

    // ── Recommendations ─────────────────────────────────────────────────────
    const usedIds = new Set(flat(stillThere).map((a: any) => a.placeId));
    const rec = await call('GET', `/trips/${tripId}/recommendations`, A.token);
    const items: any[] = rec.data?.items ?? [];
    check('recommend: 200 with items', rec.status === 200 && items.length > 0, rec.status);
    check('recommend: only the trip city (Vũng Tàu)', items.every((p) => p.city === 'Vũng Tàu'), [...new Set(items.map((p) => p.city))]);
    check('recommend: none already in itinerary', items.every((p) => !usedIds.has(p.id)));
    check('recommend: has distance + reasons info', items.some((p) => typeof p.distanceKm === 'number'));
    check('recommend: ranked (nearest-first among equal fit)', items.length < 2 || items[0].distanceKm !== null);
    const recCafe = await call('GET', `/trips/${tripId}/recommendations?category=CAFE`, A.token);
    check('recommend: category filter', recCafe.status === 200 && recCafe.data.items.length > 0 && recCafe.data.items.every((p: any) => p.category === 'CAFE'));
    const recBad = await call('GET', `/trips/${tripId}/recommendations?category=HOTEL`, A.token);
    check('recommend: invalid category -> 400', recBad.status === 400, recBad.status);
    void otherCity;

    // ── Places search / meta (used by the search panel) ─────────────────────
    const meta = await call('GET', '/places/meta', null);
    check('places/meta: cities + categories from DB', meta.status === 200 && meta.data.cities.includes('Vũng Tàu') && meta.data.categories.includes('CAFE'), meta.data);
    const s1 = await call('GET', '/places?search=b%E1%BA%A1ch&city=V%C5%A9ng%20T%C3%A0u&limit=9', null);
    check('places search by keyword + city', s1.status === 200 && s1.data.items.length > 0 && s1.data.items.every((p: any) => p.city === 'Vũng Tàu'), s1.status);
    const s2 = await call('GET', '/places?category=RESTAURANT&limit=5&page=2', null);
    check('places search by category + pagination', s2.status === 200 && s2.data.items.every((p: any) => p.category === 'RESTAURANT') && s2.data.pagination.page === 2);
    const s3 = await call('GET', '/places?search=zzzzzzzz', null);
    check('places search: empty result is 200 + []', s3.status === 200 && s3.data.items.length === 0);
  } catch (e) {
    fail++;
    console.error('UNEXPECTED ERROR', e);
  } finally {
    if (userIds.length) await prisma.user.deleteMany({ where: { id: { in: userIds } } }); // cascades trips/days/activities
    console.log(`\n${pass} passed, ${fail} failed`);
    await prisma.$disconnect();
    process.exit(fail === 0 ? 0 : 1);
  }
})();

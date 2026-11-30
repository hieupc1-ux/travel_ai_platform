import { Prisma, PlaceCategory, TimeSlot } from '@prisma/client';
import prisma from '../prisma';

const TRIP_INCLUDE = {
  days: {
    orderBy: { dayNumber: 'asc' as const },
    include: {
      activities: {
        orderBy: { orderIndex: 'asc' as const },
        include: { place: true },
      },
    },
  },
};

const VALID_SLOTS = new Set<string>(Object.values(TimeSlot));
const MAX_ACTIVITIES = 200;
const MAX_NOTE = 500;
const MAX_COST = 1_000_000_000; // Decimal(12,2) holds ~1e10; keep a sane business cap
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function httpError(status: number, message: string) {
  const err: any = new Error(message);
  err.status = status;
  return err;
}

function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Which place categories a saved interest / travel style points to.
const INTEREST_CATEGORIES: Record<string, PlaceCategory[]> = {
  FOOD: [PlaceCategory.RESTAURANT, PlaceCategory.CAFE],
  BEACH: [PlaceCategory.ATTRACTION],
  MOUNTAIN: [PlaceCategory.ATTRACTION],
  CULTURE: [PlaceCategory.ATTRACTION],
  RESORT: [PlaceCategory.ATTRACTION, PlaceCategory.CAFE],
  ENTERTAINMENT: [PlaceCategory.ATTRACTION],
  PHOTOGRAPHY: [PlaceCategory.ATTRACTION, PlaceCategory.CAFE],
  ADVENTURE: [PlaceCategory.ATTRACTION],
};
const STYLE_CATEGORIES: Record<string, PlaceCategory[]> = {
  FOOD: [PlaceCategory.RESTAURANT, PlaceCategory.CAFE],
  RELAXATION: [PlaceCategory.CAFE, PlaceCategory.ATTRACTION],
  ADVENTURE: [PlaceCategory.ATTRACTION],
  CULTURAL: [PlaceCategory.ATTRACTION],
  NATURE: [PlaceCategory.ATTRACTION],
  FAMILY: [PlaceCategory.ATTRACTION, PlaceCategory.RESTAURANT],
};

class ItineraryEditService {
  /** Loads a trip and enforces ownership (404 if missing, 403 if it belongs to someone else). */
  private async loadOwnedTrip(userId: string, tripId: string) {
    if (!UUID_RE.test(tripId)) throw httpError(404, 'Trip not found');
    const trip = await prisma.trip.findUnique({
      where: { id: tripId },
      include: { days: { include: { activities: true } } },
    });
    if (!trip) throw httpError(404, 'Trip not found');
    if (trip.userId !== userId) throw httpError(403, 'You are not allowed to modify this trip');
    return trip;
  }

  /**
   * Saves an edited itinerary. The payload is the full desired state:
   *   { days: [{ dayNumber, activities: [{ id?, place_id?, timeSlot, note?, estimatedCost? }] }] }
   *  - activity with `id`  -> updated in place (its ID is preserved), may move to another day
   *  - activity without id -> created, linked to an EXISTING Place (no Place rows are ever created)
   *  - existing activity missing from the payload -> removed from the trip (the Place is untouched)
   * TripDay rows are never deleted or recreated. Everything runs in one transaction.
   */
  async syncItinerary(userId: string, tripId: string, input: any) {
    const trip = await this.loadOwnedTrip(userId, tripId);

    if (!input || !Array.isArray(input.days)) throw httpError(400, 'days must be an array');

    const dayByNumber = new Map(trip.days.map((d) => [d.dayNumber, d]));
    const existing = new Map<string, { dayId: string; placeId: string | null; timeSlot: TimeSlot; orderIndex: number; note: string | null; cost: Prisma.Decimal | null }>();
    for (const d of trip.days) {
      for (const a of d.activities) {
        existing.set(a.id, { dayId: d.id, placeId: a.placeId, timeSlot: a.timeSlot, orderIndex: a.orderIndex, note: a.note, cost: a.estimatedCost });
      }
    }

    type Parsed = { id?: string; placeId?: string; timeSlot: TimeSlot; note: string | null; cost: number | null | undefined };
    const parsedDays: Array<{ dayId: string; items: Parsed[] }> = [];
    const seenDayNumbers = new Set<number>();
    const seenIds = new Set<string>();
    let total = 0;

    for (const day of input.days) {
      if (!day || !Number.isInteger(day.dayNumber)) throw httpError(400, 'dayNumber must be an integer');
      const tripDay = dayByNumber.get(day.dayNumber);
      if (!tripDay) throw httpError(400, `Day ${day.dayNumber} does not exist in this trip`);
      if (seenDayNumbers.has(day.dayNumber)) throw httpError(400, `Duplicate day ${day.dayNumber}`);
      seenDayNumbers.add(day.dayNumber);
      if (!Array.isArray(day.activities)) throw httpError(400, 'activities must be an array');

      const items: Parsed[] = [];
      for (const a of day.activities) {
        total += 1;
        if (total > MAX_ACTIVITIES) throw httpError(400, `A trip can have at most ${MAX_ACTIVITIES} activities`);
        if (!a || typeof a !== 'object') throw httpError(400, 'Invalid activity');

        if (typeof a.timeSlot !== 'string' || !VALID_SLOTS.has(a.timeSlot)) {
          throw httpError(400, `Invalid timeSlot: ${String(a.timeSlot)}`);
        }
        if (a.note !== undefined && a.note !== null && typeof a.note !== 'string') throw httpError(400, 'note must be a string');
        const note = typeof a.note === 'string' ? a.note.trim() : '';
        if (note.length > MAX_NOTE) throw httpError(400, `note must be at most ${MAX_NOTE} characters`);

        let cost: number | null | undefined;
        if (a.estimatedCost === undefined) cost = undefined;
        else if (a.estimatedCost === null || a.estimatedCost === '') cost = null;
        else {
          cost = Number(a.estimatedCost);
          if (!Number.isFinite(cost) || cost < 0 || cost > MAX_COST) throw httpError(400, 'estimatedCost must be between 0 and 1,000,000,000');
        }

        let id: string | undefined;
        if (a.id !== undefined && a.id !== null) {
          if (typeof a.id !== 'string' || !existing.has(a.id)) throw httpError(400, `Activity not found in this trip: ${String(a.id)}`);
          if (seenIds.has(a.id)) throw httpError(400, `Activity listed twice: ${a.id}`);
          seenIds.add(a.id);
          id = a.id;
        }

        let placeId: string | undefined;
        if (a.place_id !== undefined && a.place_id !== null) {
          if (typeof a.place_id !== 'string') throw httpError(400, 'place_id must be a string');
          placeId = a.place_id;
        } else if (!id) {
          throw httpError(400, 'place_id is required for a new activity');
        }

        items.push({ id, placeId, timeSlot: a.timeSlot as TimeSlot, note: note || null, cost });
      }
      parsedDays.push({ dayId: tripDay.id, items });
    }

    // Every referenced place must already exist.
    const placeIds = [...new Set(parsedDays.flatMap((d) => d.items.map((i) => i.placeId).filter((x): x is string => !!x)))];
    const places = await prisma.place.findMany({ where: { id: { in: placeIds } }, select: { id: true, priceRange: true } });
    const placeMap = new Map(places.map((p) => [p.id, p]));
    const missing = placeIds.find((id) => !placeMap.has(id));
    if (missing) throw httpError(400, `Place not found: ${missing}`);

    const removedIds = [...existing.keys()].filter((id) => !seenIds.has(id));

    return prisma.$transaction(async (tx) => {
      if (removedIds.length > 0) {
        await tx.tripActivity.deleteMany({ where: { id: { in: removedIds }, tripDay: { tripId } } });
      }

      for (const day of parsedDays) {
        for (let index = 0; index < day.items.length; index++) {
          const item = day.items[index];
          const orderIndex = index + 1;

          if (item.id) {
            const cur = existing.get(item.id)!;
            const placeId = item.placeId ?? cur.placeId;
            const placeChanged = placeId !== cur.placeId;
            const priceOf = (id: string | null) => (id ? placeMap.get(id)?.priceRange ?? null : null);
            const nextCost = item.cost === undefined
              ? (placeChanged ? priceOf(placeId) : cur.cost === null ? null : Number(cur.cost))
              : item.cost;
            const sameCost = (nextCost === null && cur.cost === null) ||
              (nextCost !== null && cur.cost !== null && new Prisma.Decimal(nextCost).equals(cur.cost));

            if (cur.dayId === day.dayId && cur.timeSlot === item.timeSlot && cur.orderIndex === orderIndex &&
                cur.note === item.note && !placeChanged && sameCost) continue;

            await tx.tripActivity.update({
              where: { id: item.id },
              data: {
                tripDayId: day.dayId,
                timeSlot: item.timeSlot,
                orderIndex,
                note: item.note,
                placeId,
                estimatedCost: nextCost === null ? null : new Prisma.Decimal(String(nextCost)),
              },
            });
          } else {
            const price = placeMap.get(item.placeId!)?.priceRange ?? null;
            const cost = item.cost === undefined ? price : item.cost;
            await tx.tripActivity.create({
              data: {
                tripDayId: day.dayId,
                placeId: item.placeId!,
                timeSlot: item.timeSlot,
                orderIndex,
                note: item.note,
                estimatedCost: cost === null ? null : new Prisma.Decimal(String(cost)),
              },
            });
          }
        }
      }

      return tx.trip.findUniqueOrThrow({ where: { id: tripId }, include: TRIP_INCLUDE });
    });
  }

  /**
   * Suggests places for a trip: same city as the trip's destination, not already in the itinerary,
   * ranked by proximity to the stops already planned, the user's saved preferences, and which kinds
   * of stops the itinerary is still missing.
   */
  async getRecommendations(userId: string, tripId: string, opts: { category?: string; limit?: number }) {
    if (!UUID_RE.test(tripId)) throw httpError(404, 'Trip not found');
    const trip = await prisma.trip.findUnique({
      where: { id: tripId },
      include: { days: { include: { activities: { include: { place: true } } } } },
    });
    if (!trip) throw httpError(404, 'Trip not found');
    if (trip.userId !== userId) throw httpError(403, 'You are not allowed to access this trip');

    const category = opts.category;
    if (category && !Object.values(PlaceCategory).includes(category as PlaceCategory)) {
      throw httpError(400, `Invalid category: ${category}`);
    }
    const limit = Number.isFinite(opts.limit) && (opts.limit as number) > 0 ? Math.min(Math.floor(opts.limit as number), 30) : 12;

    const activities = trip.days.flatMap((d) => d.activities);
    const usedIds = new Set(activities.map((a) => a.placeId).filter((x): x is string => !!x));
    const located = activities.map((a) => a.place).filter((p): p is NonNullable<typeof p> => !!p && Number.isFinite(p.lat) && Number.isFinite(p.lng));
    const centroid = located.length
      ? { lat: located.reduce((s, p) => s + p.lat, 0) / located.length, lng: located.reduce((s, p) => s + p.lng, 0) / located.length }
      : null;

    const user = await prisma.user.findUnique({ where: { id: userId }, select: { travelStyle: true, interests: true } });
    const preferred = new Set<PlaceCategory>();
    for (const i of user?.interests ?? []) (INTEREST_CATEGORIES[i] ?? []).forEach((c) => preferred.add(c));
    if (user?.travelStyle) (STYLE_CATEGORIES[user.travelStyle] ?? []).forEach((c) => preferred.add(c));

    const dest = trip.destination.trim();
    const candidates = await prisma.place.findMany({
      where: {
        ...(usedIds.size ? { id: { notIn: [...usedIds] } } : {}),
        ...(category ? { category: category as PlaceCategory } : {}),
        OR: [
          { city: { equals: dest, mode: 'insensitive' } },
          { city: { contains: dest, mode: 'insensitive' } },
        ],
      },
      take: 300,
    });

    const dayCount = Math.max(1, trip.days.length);
    const have: Record<string, number> = { ATTRACTION: 0, RESTAURANT: 0, CAFE: 0 };
    for (const a of activities) if (a.place) have[a.place.category] = (have[a.place.category] ?? 0) + 1;
    const need: Record<string, number> = { ATTRACTION: dayCount * 2, RESTAURANT: dayCount, CAFE: dayCount };

    const scored = candidates.map((p) => {
      const reasons: string[] = [];
      let score = 0;
      let distanceKm: number | null = null;

      if (centroid) {
        distanceKm = haversineKm(centroid, { lat: p.lat, lng: p.lng });
        score += Math.max(0, 10 - distanceKm);
        if (distanceKm <= 5) reasons.push(`Cách các điểm trong lịch trình khoảng ${distanceKm.toFixed(1)} km`);
      }
      if (preferred.has(p.category)) {
        score += 4;
        reasons.push('Phù hợp sở thích trong hồ sơ của bạn');
      }
      const deficit = Math.min(3, Math.max(0, (need[p.category] ?? 0) - (have[p.category] ?? 0)));
      if (deficit > 0) {
        score += deficit;
        reasons.push(p.category === 'ATTRACTION' ? 'Lịch trình còn ít điểm tham quan' : p.category === 'RESTAURANT' ? 'Lịch trình còn thiếu bữa ăn' : 'Lịch trình còn thiếu điểm nghỉ chân');
      }
      return { place: p, score, distanceKm, reasons };
    });

    scored.sort((a, b) => b.score - a.score || a.place.name.localeCompare(b.place.name, 'vi'));

    return {
      items: scored.slice(0, limit).map((s) => ({
        ...s.place,
        distanceKm: s.distanceKm === null ? null : Math.round(s.distanceKm * 10) / 10,
        reasons: s.reasons,
      })),
      total: scored.length,
    };
  }
}

export default new ItineraryEditService();

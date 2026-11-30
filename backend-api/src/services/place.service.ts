import prisma from '../prisma';

class PlaceService {
  async getPlaces(params: {
    search?: string;
    category?: string;
    city?: string;
    page?: number;
    limit?: number;
  }) {
    const page = Number(params.page ?? 1);
    const limit = Number(params.limit ?? 20);
    const safePage = Number.isFinite(page) && page > 0 ? page : 1;
    const safeLimit = Number.isFinite(limit) && limit > 0 ? Math.min(limit, 100) : 20;
    const skip = (safePage - 1) * safeLimit;

    const where: any = {};

    if (params.search && params.search.trim()) {
      const search = params.search.trim();
      where.name = {
        contains: search,
        mode: 'insensitive',
      };
    }

    if (params.category) {
      where.category = params.category;
    }

    if (params.city && params.city.trim()) {
      where.city = {
        equals: params.city.trim(),
        mode: 'insensitive',
      };
    }

    const [items, total] = await Promise.all([
      prisma.place.findMany({
        where,
        skip,
        take: safeLimit,
        orderBy: { name: 'asc' },
      }),
      prisma.place.count({ where }),
    ]);

    return {
      items,
      pagination: {
        page: safePage,
        limit: safeLimit,
        total,
        totalPages: Math.ceil(total / safeLimit) || 1,
      },
    };
  }

  /** Distinct cities and categories that actually exist in the database (for filter dropdowns). */
  async getMeta() {
    const [cities, categories] = await Promise.all([
      prisma.place.groupBy({ by: ['city'], where: { city: { not: null } }, orderBy: { city: 'asc' } }),
      prisma.place.groupBy({ by: ['category'], orderBy: { category: 'asc' } }),
    ]);
    return {
      cities: cities.map((c) => c.city).filter((c): c is string => !!c),
      categories: categories.map((c) => c.category),
    };
  }
}

export default new PlaceService();

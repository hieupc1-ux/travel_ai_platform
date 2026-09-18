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
}

export default new PlaceService();

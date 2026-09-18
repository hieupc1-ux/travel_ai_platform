import { Prisma, TimeSlot } from '@prisma/client';
import prisma from '../prisma';

class TripService {
  private getDayCount(startDate: Date, endDate: Date) {
    const diffMs = endDate.getTime() - startDate.getTime();
    const dayMs = 24 * 60 * 60 * 1000;
    return Math.floor(diffMs / dayMs) + 1;
  }

  async createTrip(userId: string, input: {
    title: string;
    destination: string;
    start_date: string | Date;
    end_date: string | Date;
    total_budget?: number | string | null;
    style_tag?: string | null;
  }) {
    const { title, destination, start_date, end_date, total_budget, style_tag } = input;

    if (!title || !destination) {
      const err: any = new Error('title and destination are required');
      err.status = 400;
      throw err;
    }

    const startDate = new Date(start_date);
    const endDate = new Date(end_date);

    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      const err: any = new Error('start_date and end_date must be valid dates');
      err.status = 400;
      throw err;
    }

    if (endDate < startDate) {
      const err: any = new Error('end_date must be greater than or equal to start_date');
      err.status = 400;
      throw err;
    }

    const trip = await prisma.trip.create({
      data: {
        userId,
        title,
        destination,
        startDate,
        endDate,
        totalBudget: total_budget === undefined || total_budget === null || total_budget === ''
          ? null
          : new Prisma.Decimal(String(total_budget)),
        styleTag: style_tag || null,
      },
    });

    const dayCount = this.getDayCount(startDate, endDate);
    const tripDays = Array.from({ length: dayCount }, (_, index) => ({
      tripId: trip.id,
      dayNumber: index + 1,
      dayTitle: `Day ${index + 1}`,
      totalDayCost: null,
    }));

    await prisma.tripDay.createMany({
      data: tripDays,
    });

    return prisma.trip.findUnique({
      where: { id: trip.id },
      include: {
        days: {
          orderBy: { dayNumber: 'asc' },
          include: {
            activities: {
              orderBy: { orderIndex: 'asc' },
              include: { place: true },
            },
          },
        },
      },
    });
  }

  async getTripsByUser(userId: string) {
    return prisma.trip.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        days: {
          orderBy: { dayNumber: 'asc' },
          include: {
            activities: {
              orderBy: { orderIndex: 'asc' },
              include: { place: true },
            },
          },
        },
      },
    });
  }

  async getTripById(userId: string, tripId: string) {
    const trip = await prisma.trip.findUnique({
      where: { id: tripId },
      include: {
        days: {
          orderBy: { dayNumber: 'asc' },
          include: {
            activities: {
              orderBy: { orderIndex: 'asc' },
              include: { place: true },
            },
          },
        },
      },
    });

    if (!trip) {
      const err: any = new Error('Trip not found');
      err.status = 404;
      throw err;
    }

    if (trip.userId !== userId) {
      const err: any = new Error('You are not allowed to access this trip');
      err.status = 403;
      throw err;
    }

    return trip;
  }

  async saveItinerary(userId: string, tripId: string, input: {
    days: Array<{
      dayNumber: number;
      activities: Array<{
        place_id: string;
        timeSlot: TimeSlot;
        note?: string | null;
        estimatedCost?: number | string | null;
      }>;
    }>;
  }) {
    const trip = await prisma.trip.findUnique({ where: { id: tripId } });
    if (!trip) {
      const err: any = new Error('Trip not found');
      err.status = 404;
      throw err;
    }
    if (trip.userId !== userId) {
      const err: any = new Error('You are not allowed to update this trip');
      err.status = 403;
      throw err;
    }
    if (!Array.isArray(input.days)) {
      const err: any = new Error('days must be an array');
      err.status = 400;
      throw err;
    }
    const validTimeSlots = new Set<TimeSlot>([
      TimeSlot.MORNING,
      TimeSlot.LUNCH,
      TimeSlot.AFTERNOON,
      TimeSlot.EVENING,
    ]);
    for (const day of input.days) {
      if (!Array.isArray(day.activities)) {
        const err: any = new Error('activities must be an array');
        err.status = 400;
        throw err;
      }
      for (const activity of day.activities) {
        if (!validTimeSlots.has(activity.timeSlot)) {
          const err: any = new Error(`Invalid timeSlot: ${activity.timeSlot}`);
          err.status = 400;
          throw err;
        }
      }
    }

    const placeIds = [...new Set(input.days.flatMap((day) =>
      Array.isArray(day.activities) ? day.activities.map((activity) => activity.place_id) : []
    ))];
    const places = await prisma.place.findMany({
      where: { id: { in: placeIds } },
      select: { id: true, priceRange: true },
    });
    const placesById = new Map(places.map((place) => [place.id, place]));
    const validPlaceIds = new Set(placesById.keys());
    const invalidPlaceId = placeIds.find((placeId) => !validPlaceIds.has(placeId));
    if (invalidPlaceId) {
      const err: any = new Error(`Place not found: ${invalidPlaceId}`);
      err.status = 400;
      throw err;
    }

    return prisma.$transaction(async (transaction) => {
      await transaction.tripDay.deleteMany({ where: { tripId } });

      for (const day of input.days) {
        if (!Number.isInteger(day.dayNumber) || day.dayNumber < 1) {
          const err: any = new Error('dayNumber must be a positive integer');
          err.status = 400;
          throw err;
        }

        await transaction.tripDay.create({
          data: {
            tripId,
            dayNumber: day.dayNumber,
            dayTitle: `Day ${day.dayNumber}`,
            activities: {
              create: (day.activities || []).map((activity, index) => ({
                placeId: activity.place_id,
                timeSlot: activity.timeSlot,
                orderIndex: index + 1,
                estimatedCost: placesById.get(activity.place_id)?.priceRange == null
                  ? null
                  : new Prisma.Decimal(
                    String(placesById.get(activity.place_id)?.priceRange)
                  ),
                note: activity.note || null,
              })),
            },
          },
        });
      }

      return transaction.trip.findUniqueOrThrow({
        where: { id: tripId },
        include: {
          days: {
            orderBy: { dayNumber: 'asc' },
            include: {
              activities: {
                orderBy: { orderIndex: 'asc' },
                include: { place: true },
              },
            },
          },
        },
      });
    });
  }

  async updateTrip(userId: string, tripId: string, input: {
    title?: string;
    destination?: string;
    total_budget?: number | string | null;
    start_date?: string | Date;
    end_date?: string | Date;
    style_tag?: string | null;
  }) {
    const trip = await prisma.trip.findUnique({ where: { id: tripId } });
    if (!trip) {
      const err: any = new Error('Trip not found');
      err.status = 404;
      throw err;
    }

    if (trip.userId !== userId) {
      const err: any = new Error('You are not allowed to update this trip');
      err.status = 403;
      throw err;
    }

    if (input.start_date || input.end_date) {
      const startDate = input.start_date ? new Date(input.start_date) : trip.startDate;
      const endDate = input.end_date ? new Date(input.end_date) : trip.endDate;

      if (endDate < startDate) {
        const err: any = new Error('end_date must be greater than or equal to start_date');
        err.status = 400;
        throw err;
      }
    }

    const updateData: any = { ...input };

    if (input.title !== undefined) updateData.title = input.title;
    if (input.destination !== undefined) updateData.destination = input.destination;
    if (input.total_budget !== undefined) {
      updateData.totalBudget = input.total_budget === null || input.total_budget === ''
        ? null 
        : new Prisma.Decimal(String(input.total_budget));
    }
    if (input.start_date !== undefined) updateData.startDate = new Date(input.start_date);
    if (input.end_date !== undefined) updateData.endDate = new Date(input.end_date);
    if (input.style_tag !== undefined) updateData.styleTag = input.style_tag;

    delete updateData.total_budget;
    delete updateData.start_date;
    delete updateData.end_date;
    delete updateData.style_tag;

    return prisma.trip.update({
      where: { id: tripId },
      data: updateData,
      include: {
        days: {
          orderBy: { dayNumber: 'asc' },
          include: {
            activities: {
              orderBy: { orderIndex: 'asc' },
              include: { place: true },
            },
          },
        },
      },
    });
  }

  async deleteTrip(userId: string, tripId: string) {
    const trip = await prisma.trip.findUnique({ where: { id: tripId } });
    if (!trip) {
      const err: any = new Error('Trip not found');
      err.status = 404;
      throw err;
    }

    if (trip.userId !== userId) {
      const err: any = new Error('You are not allowed to delete this trip');
      err.status = 403;
      throw err;
    }

    await prisma.trip.delete({ where: { id: tripId } });
    return { message: 'Trip deleted successfully' };
  }
}

export default new TripService();

import { Request, Response, NextFunction } from 'express';
import tripService from '../services/trip.service';
import aiItineraryService from '../services/ai-itinerary.service';
import profileService from '../services/profile.service';
import itineraryEditService from '../services/itinerary-edit.service';

class TripController {
  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user.id;
      const { title, destination, start_date, end_date, total_budget, style, style_tag } = req.body;

      const trip = await tripService.createTrip(userId, {
        title,
        destination,
        start_date,
        end_date,
        total_budget,
        style_tag: style_tag ?? style,
      });

      return res.status(201).json({ data: trip });
    } catch (err) {
      return next(err);
    }
  }

  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user.id;
      const trips = await tripService.getTripsByUser(userId);
      return res.json({ data: trips });
    } catch (err) {
      return next(err);
    }
  }

  async detail(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user.id;
      const tripId = req.params.id;
      const trip = await tripService.getTripById(userId, tripId);
      return res.json({ data: trip });
    } catch (err) {
      return next(err);
    }
  }

  async saveItinerary(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user.id;
      const trip = await tripService.saveItinerary(userId, req.params.id, req.body);
      return res.json({ data: trip });
    } catch (err) {
      return next(err);
    }
  }

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user.id;
      const tripId = req.params.id;
      const { title, destination, start_date, end_date, total_budget, style_tag } = req.body;

      const trip = await tripService.updateTrip(userId, tripId, {
        title,
        destination,
        start_date,
        end_date,
        total_budget,
        style_tag,
      });

      return res.json({ data: trip });
    } catch (err) {
      return next(err);
    }
  }

  async generate(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user.id;
      const { destination, days, budget, style, title, start_date, end_date } = req.body;

      if (!destination || !style || !Number.isInteger(days) || days < 1 || days > 30) {
        const err: any = new Error('destination, style and days (1-30) are required');
        err.status = 400;
        throw err;
      }
      const numericBudget = Number(budget);
      if (!Number.isFinite(numericBudget) || numericBudget < 0) {
        const err: any = new Error('budget must be a non-negative number');
        err.status = 400;
        throw err;
      }

      // Fetch user preferences as supplementary AI context (best-effort, non-blocking)
      let userProfile: any = null;
      try {
        userProfile = await profileService.getProfile(userId);
      } catch {
        // Preferences unavailable — proceed without them
      }

      const schedule = await aiItineraryService.generate({
        destination,
        days,
        budget: numericBudget,
        style,
        userPreferences: userProfile
          ? {
            travelStyle: (userProfile as any).travelStyle ?? null,
            preferredBudget: (userProfile as any).preferredBudget ?? null,
            interests: (userProfile as any).interests ?? [],
            preferredRegions: (userProfile as any).preferredRegions ?? [],
            preferredTripDuration: (userProfile as any).preferredTripDuration ?? null,
          }
          : undefined,
      });

      // Use client-provided dates/title when present, otherwise auto-compute from days
      const resolvedStartDate = start_date ? new Date(start_date) : (() => {
        const d = new Date(); d.setHours(0, 0, 0, 0); return d;
      })();
      const resolvedEndDate = end_date ? new Date(end_date) : (() => {
        const d = new Date(resolvedStartDate); d.setDate(d.getDate() + days - 1); return d;
      })();
      const resolvedTitle = (title && String(title).trim()) || `${destination} - Lịch trình AI`;

      const trip = await tripService.createTrip(userId, {
        title: resolvedTitle,
        destination,
        start_date: resolvedStartDate,
        end_date: resolvedEndDate,
        total_budget: numericBudget,
        style_tag: style,
      });

      if (!trip) {
        const err: any = new Error('Không thể tạo chuyến đi');
        err.status = 500;
        throw err;
      }

      const savedTrip = await tripService.saveItinerary(userId, trip.id, schedule);
      return res.status(201).json({ data: savedTrip });
    } catch (err) {
      return next(err);
    }
  }

  /** PUT /trips/:id/itinerary — save the edited itinerary (updates activities in place). */
  async syncItinerary(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user.id;
      const trip = await itineraryEditService.syncItinerary(userId, req.params.id, req.body);
      return res.json({ data: trip });
    } catch (err) {
      return next(err);
    }
  }

  /** GET /trips/:id/recommendations?category=&limit= */
  async recommendations(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user.id;
      const { category, limit } = req.query;
      const result = await itineraryEditService.getRecommendations(userId, req.params.id, {
        category: typeof category === 'string' && category ? category : undefined,
        limit: typeof limit === 'string' ? Number(limit) : undefined,
      });
      return res.json({ data: result });
    } catch (err) {
      return next(err);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user.id;
      const tripId = req.params.id;
      const result = await tripService.deleteTrip(userId, tripId);
      return res.json(result);
    } catch (err) {
      return next(err);
    }
  }
}

export default new TripController();

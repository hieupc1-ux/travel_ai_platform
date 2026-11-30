import { Request, Response, NextFunction } from 'express';
import placeService from '../services/place.service';

class PlaceController {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const { search, category, city, page, limit } = req.query;

      const result = await placeService.getPlaces({
        search: typeof search === 'string' ? search : undefined,
        category: typeof category === 'string' ? category : undefined,
        city: typeof city === 'string' ? city : undefined,
        page: typeof page === 'string' ? Number(page) : undefined,
        limit: typeof limit === 'string' ? Number(limit) : undefined,
      });

      return res.json({ data: result });
    } catch (err) {
      return next(err);
    }
  }

  async meta(_req: Request, res: Response, next: NextFunction) {
    try {
      return res.json({ data: await placeService.getMeta() });
    } catch (err) {
      return next(err);
    }
  }
}

export default new PlaceController();

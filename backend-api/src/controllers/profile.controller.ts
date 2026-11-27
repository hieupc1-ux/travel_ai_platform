import { Request, Response, NextFunction } from 'express';
import profileService from '../services/profile.service';

// The user id always comes from the verified JWT (req.user set by authenticate),
// never from the request body or URL.
class ProfileController {
  /** GET /api/v1/profile/me */
  async getProfile(req: Request, res: Response, next: NextFunction) {
    try {
      return res.json({ data: await profileService.getProfile((req as any).user.id) });
    } catch (err) {
      return next(err);
    }
  }

  /** PATCH /api/v1/profile/me */
  async updateProfile(req: Request, res: Response, next: NextFunction) {
    try {
      const { full_name, avatar_url, phone, country, province, bio } = req.body || {};
      const profile = await profileService.updateProfile((req as any).user.id, {
        full_name, avatar_url, phone, country, province, bio,
      });
      return res.json({ data: profile });
    } catch (err) {
      return next(err);
    }
  }

  /** POST /api/v1/profile/me/avatar  (raw image body) */
  async uploadAvatar(req: Request, res: Response, next: NextFunction) {
    try {
      return res.json({ data: await profileService.uploadAvatar((req as any).user.id, req.body) });
    } catch (err) {
      return next(err);
    }
  }

  /** PATCH /api/v1/profile/me/preferences */
  async updatePreferences(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        travel_style, preferred_budget, preferred_transport,
        interests, preferred_regions, preferred_trip_duration,
      } = req.body || {};
      const profile = await profileService.updatePreferences((req as any).user.id, {
        travel_style, preferred_budget, preferred_transport,
        interests, preferred_regions, preferred_trip_duration,
      });
      return res.json({ data: profile });
    } catch (err) {
      return next(err);
    }
  }
}

export default new ProfileController();

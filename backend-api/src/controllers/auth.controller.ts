import { Request, Response, NextFunction } from 'express';
import authService from '../services/auth.service';

class AuthController {
  async register(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, password, full_name } = req.body;
      if (!email || !password) {
        return res.status(400).json({ message: 'email and password are required' });
      }

      const user = await authService.register(email, password, full_name);
      return res.status(201).json({ data: user });
    } catch (err) {
      return next(err);
    }
  }

  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).json({ message: 'email and password are required' });
      }

      const { accessToken, user } = await authService.login(email, password);
      return res.json({ access_token: accessToken, user });
    } catch (err) {
      return next(err);
    }
  }

  async me(req: Request, res: Response, next: NextFunction) {
    try {
      // req.user is attached by auth middleware
      const user = (req as any).user;
      if (!user) return res.status(401).json({ message: 'Not authenticated' });
      return res.json({ data: user });
    } catch (err) {
      return next(err);
    }
  }
}

export default new AuthController();

import { Request, Response, NextFunction } from 'express';
import authService from '../services/auth.service';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

class AuthController {
  async register(req: Request, res: Response, next: NextFunction) {
    try {
      const body = req.body ?? {};
      const rawFullName = body.full_name ?? body.fullName;
      const rawEmail = body.email;
      const rawPassword = body.password;

      if (typeof rawFullName !== 'string' || rawFullName.trim().length === 0) {
        return res.status(400).json({ message: 'full_name is required' });
      }
      const fullName = rawFullName.trim();
      if (fullName.length < 2 || fullName.length > 100) {
        return res.status(400).json({ message: 'full_name must be between 2 and 100 characters' });
      }

      if (typeof rawEmail !== 'string' || rawEmail.trim().length === 0) {
        return res.status(400).json({ message: 'email is required' });
      }
      const email = rawEmail.trim().toLowerCase();
      if (!EMAIL_REGEX.test(email)) {
        return res.status(400).json({ message: 'Invalid email format' });
      }

      if (typeof rawPassword !== 'string' || rawPassword.length === 0) {
        return res.status(400).json({ message: 'password is required' });
      }
      if (rawPassword.length < 6) {
        return res.status(400).json({ message: 'password must be at least 6 characters' });
      }

      const user = await authService.register(email, rawPassword, fullName);
      return res.status(201).json({ data: user });
    } catch (err) {
      return next(err);
    }
  }

  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const body = req.body ?? {};
      const rawEmail = body.email;
      const rawPassword = body.password;

      if (typeof rawEmail !== 'string' || rawEmail.trim().length === 0 || typeof rawPassword !== 'string' || rawPassword.length === 0) {
        return res.status(400).json({ message: 'email and password are required' });
      }

      const email = rawEmail.trim().toLowerCase();
      if (!EMAIL_REGEX.test(email)) {
        return res.status(400).json({ message: 'Invalid email format' });
      }

      const { accessToken, user } = await authService.login(email, rawPassword);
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

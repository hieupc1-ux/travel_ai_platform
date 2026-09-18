import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import authService from '../services/auth.service';

const JWT_SECRET = process.env.JWT_SECRET || 'supersecret';

export async function authenticate(req: Request, res: Response, next: NextFunction) {
  try {
    const authHeader = req.header('Authorization');
    if (!authHeader) return res.status(401).json({ message: 'Authorization header missing' });

    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') return res.status(401).json({ message: 'Invalid authorization format' });

    const token = parts[1];
    let payload: any;
    try {
      payload = jwt.verify(token, JWT_SECRET) as any;
    } catch (err) {
      return res.status(401).json({ message: 'Invalid or expired token' });
    }

    const user = await authService.getUserById(payload.userId);
    if (!user) return res.status(401).json({ message: 'User not found' });

    // attach user to request
    (req as any).user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

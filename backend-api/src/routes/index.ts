import { Router } from 'express';
import authRoutes from './auth.route';
import tripRoutes from './trip.route';
import placeRoutes from './place.route';
import profileRoutes from './profile.route';

const router = Router();

router.use('/auth', authRoutes);
router.use('/trips', tripRoutes);
router.use('/places', placeRoutes);
router.use('/profile', profileRoutes);

export default router;

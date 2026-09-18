import { Router } from 'express';
import authRoutes from './auth.route';
import tripRoutes from './trip.route';
import placeRoutes from './place.route';

const router = Router();

router.use('/auth', authRoutes);
router.use('/trips', tripRoutes);
router.use('/places', placeRoutes);

export default router;

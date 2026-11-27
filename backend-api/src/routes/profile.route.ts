import express, { Router } from 'express';
import profileController from '../controllers/profile.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { AVATAR_MAX_BYTES } from '../services/profile.service';

const router = Router();

// All profile routes require authentication
router.use(authenticate);

router.get('/me', (req, res, next) => profileController.getProfile(req, res, next));
router.patch('/me', (req, res, next) => profileController.updateProfile(req, res, next));
router.patch('/me/preferences', (req, res, next) => profileController.updatePreferences(req, res, next));

// Raw image upload; the global JSON parser ignores image/* so this parser handles the body.
router.post(
  '/me/avatar',
  express.raw({ type: ['image/png', 'image/jpeg', 'image/webp'], limit: AVATAR_MAX_BYTES }),
  (req, res, next) => profileController.uploadAvatar(req, res, next),
);

export default router;

import { Router } from 'express';
import placeController from '../controllers/place.controller';

const router = Router();

router.get('/', (req, res, next) => placeController.list(req, res, next));
router.get('/meta', (req, res, next) => placeController.meta(req, res, next));

export default router;

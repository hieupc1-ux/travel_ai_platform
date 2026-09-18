import { Router } from 'express';
import placeController from '../controllers/place.controller';

const router = Router();

router.get('/', (req, res, next) => placeController.list(req, res, next));

export default router;

import { Router } from 'express';
import tripController from '../controllers/trip.controller';
import { authenticate } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticate);

router.post('/', (req, res, next) => tripController.create(req, res, next));
router.post('/generate', (req, res, next) => tripController.generate(req, res, next));
router.get('/', (req, res, next) => tripController.list(req, res, next));
router.post('/:id/save-itinerary', (req, res, next) => tripController.saveItinerary(req, res, next));
router.put('/:id/itinerary', (req, res, next) => tripController.syncItinerary(req, res, next));
router.get('/:id/recommendations', (req, res, next) => tripController.recommendations(req, res, next));
router.get('/:id', (req, res, next) => tripController.detail(req, res, next));
router.put('/:id', (req, res, next) => tripController.update(req, res, next));
router.delete('/:id', (req, res, next) => tripController.remove(req, res, next));

export default router;

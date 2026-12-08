import { Router } from 'express';
import { listarVitrine, detalheVitrine } from '../controllers/vitrineController.js';

const router = Router();

router.get('/', listarVitrine);
router.get('/:id', detalheVitrine);

export default router;
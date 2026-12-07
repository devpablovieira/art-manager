import { Router } from 'express';
import { listarVitrine, detalheVitrine } from '../controllers/vitrineController.js';

const router = Router();

router.get('/produtos', listarVitrine);
router.get('/produtos/:id', detalheVitrine);

export default router;
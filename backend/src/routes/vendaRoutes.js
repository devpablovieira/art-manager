import { Router } from 'express';
import { listarVendas, registrarVenda } from '../controllers/vendaController.js';
// import { authMiddleware } from '../middlewares/authMiddleware.js';

const router = Router();

// router.use(authMiddleware);

router.get('/', listarVendas);
router.post('/', registrarVenda);

export default router;
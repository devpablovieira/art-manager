import { Router } from 'express';
import {
  listarMateriais,
  buscarMaterialPorId,
  criarMaterial,
  atualizarMaterial,
  excluirMaterial,
  inativarMaterial,
} from '../controllers/materialController.js';
// import { authMiddleware } from '../middlewares/authMiddleware.js';

const router = Router();

// router.use(authMiddleware);

router.get('/', listarMateriais);
router.get('/:id', buscarMaterialPorId);
router.post('/', criarMaterial);
router.put('/:id', atualizarMaterial);
router.delete('/:id', excluirMaterial);
router.patch('/:id/inativar', inativarMaterial);

export default router;
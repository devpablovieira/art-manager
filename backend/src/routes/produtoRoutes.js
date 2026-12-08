import { Router } from 'express';
import {
  listarProdutos,
  buscarProdutoPorId,
  criarProduto,
  atualizarProduto,
  excluirProduto,
  inativarProduto,
} from '../controllers/produtoController.js';
// import { authMiddleware } from '../middlewares/authMiddleware.js';
import { upload } from '../config/upload.js';

const router = Router();

// router.use(authMiddleware);

router.get('/', listarProdutos);
router.get('/:id', buscarProdutoPorId);
router.post('/', upload.array('imagens', 5), criarProduto);
router.put('/:id', upload.array('imagens', 5), atualizarProduto);
router.delete('/:id', excluirProduto);
router.patch('/:id/inativar', inativarProduto);

export default router;
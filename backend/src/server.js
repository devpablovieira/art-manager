import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import multer from 'multer';
import pool from './config/db.js';
import { seedAdmin } from './scripts/seedAdmin.js';

import authRoutes from './routes/authRoutes.js';
import materialRoutes from './routes/materialRoutes.js';
import produtoRoutes from './routes/produtoRoutes.js';
import vendaRoutes from './routes/vendaRoutes.js';
import vitrineRoutes from './routes/vitrineRoutes.js';

const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors());
app.use(express.json());

app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));

app.get('/health', async (req, res) => {
  const { rows } = await pool.query('SELECT NOW() AS agora');
  res.json({ status: 'ok', banco: rows[0].agora });
});

app.use('/api/auth', authRoutes);
app.use('/api/materiais', materialRoutes);
app.use('/api/produtos', produtoRoutes);
app.use('/api/vendas', vendaRoutes);
app.use('/api/vitrine', vitrineRoutes);

app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: `Erro no upload: ${err.message}` });
  }
  if (err.message?.includes('Formato inválido')) {
    return res.status(400).json({ error: err.message });
  }

  console.error(err);
  return res.status(500).json({ error: 'Erro interno do servidor.' });
});

const port = process.env.PORT || 3000;

async function iniciar() {
  try {
    await seedAdmin();
    app.listen(port, () => console.log(`Servidor em http://localhost:${port}`));
  } catch (err) {
    console.error('Falha ao iniciar o servidor:', err);
    process.exit(1);
  }
}

iniciar();
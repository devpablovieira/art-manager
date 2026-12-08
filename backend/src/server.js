import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import path from 'path';
import { fileURLToPath } from 'url';
import multer from 'multer';
import pool from './config/db.js';
import { seedAdmin } from './scripts/seedAdmin.js';

import authRoutes from './routes/authRoutes.js';
import materialRoutes from './routes/materialRoutes.js';
import produtoRoutes from './routes/produtoRoutes.js';
import vendaRoutes from './routes/vendaRoutes.js';
import vitrineRoutes from './routes/vitrineRoutes.js';

const app = express();
const diretorioServidor = path.dirname(fileURLToPath(import.meta.url));
const diretorioFrontend = path.resolve(diretorioServidor, '../../frontend');
const diretorioUploads = path.resolve(diretorioServidor, '../uploads');

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(express.json());

app.use('/uploads', express.static(diretorioUploads));

app.get('/health', async (req, res) => {
  const { rows } = await pool.query('SELECT NOW() AS agora');
  res.json({ status: 'ok', banco: rows[0].agora });
});

app.use('/api/auth', authRoutes);
app.use('/api/materiais', materialRoutes);
app.use('/api/produtos', produtoRoutes);
app.use('/api/vendas', vendaRoutes);
app.use('/api/vitrine', vitrineRoutes);
app.use(express.static(diretorioFrontend));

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
    const obrigatorias = ['DATABASE_URL', 'JWT_SECRET', 'ADMIN_USER', 'ADMIN_PASSWORD'];
    const ausentes = obrigatorias.filter((nome) => !process.env[nome]?.trim());
    if (ausentes.length > 0) {
      throw new Error(`Configure estas variáveis no arquivo backend/.env: ${ausentes.join(', ')}`);
    }

    await seedAdmin();
    app.listen(port, '127.0.0.1', () => {
      console.log(`Servidor local em http://127.0.0.1:${port}`);
    });
  } catch (err) {
    console.error('Falha ao iniciar o servidor:', err);
    process.exit(1);
  }
}

iniciar();

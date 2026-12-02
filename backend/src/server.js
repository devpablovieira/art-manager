import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import pool from './config/db.js';

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json());

app.get('/health', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT NOW() AS agora');
    res.json({ status: 'ok', banco: rows[0].agora });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'erro no banco' });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Servidor em http://localhost:${port}`));
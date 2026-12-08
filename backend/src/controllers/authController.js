import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../config/db.js';

export async function login(req, res) {
  const { usuario, senha } = req.body || {};

  if (!usuario || !senha) {
    return res.status(400).json({ error: 'Informe usuário e senha.' });
  }

  const { rows } = await pool.query(
    'SELECT id, nome, usuario, senha_hash, numero_whatsapp FROM administradores WHERE usuario = $1',
    [usuario]
  );

  const admin = rows[0];
  if (!admin) {
    return res.status(401).json({ error: 'Usuário ou senha inválidos.' });
  }

  const senhaValida = await bcrypt.compare(senha, admin.senha_hash);
  if (!senhaValida) {
    return res.status(401).json({ error: 'Usuário ou senha inválidos.' });
  }

  const token = jwt.sign(
    { id: admin.id, usuario: admin.usuario, nome: admin.nome },
    process.env.JWT_SECRET,
    { expiresIn: '8h' }
  );

  return res.json({
    token,
    admin: {
      id: admin.id,
      nome: admin.nome,
      usuario: admin.usuario,
      numero_whatsapp: admin.numero_whatsapp,
    },
  });
}

export async function me(req, res) {
  const { rows } = await pool.query(
    'SELECT id, nome, usuario, numero_whatsapp FROM administradores WHERE id = $1',
    [req.admin.id]
  );

  if (rows.length === 0) {
    return res.status(404).json({ error: 'Administradora não encontrada.' });
  }

  return res.json(rows[0]);
}

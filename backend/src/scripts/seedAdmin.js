import bcrypt from 'bcryptjs';
import pool from '../config/db.js';

export async function seedAdmin() {
  const nome = process.env.ADMIN_NOME || 'Administradora';
  const usuario = process.env.ADMIN_USER;
  const senha = process.env.ADMIN_PASSWORD;
  const whatsapp = process.env.ADMIN_WHATSAPP || null;

  const { rows } = await pool.query(
    'SELECT id FROM administradores WHERE usuario = $1',
    [usuario]
  );

  if (rows.length === 0) {
    const senhaHash = await bcrypt.hash(senha, 10);
    await pool.query(
      `INSERT INTO administradores (nome, usuario, senha_hash, numero_whatsapp)
       VALUES ($1, $2, $3, $4)`,
      [nome, usuario, senhaHash, whatsapp]
    );
    console.log(`Administradora padrão criada (usuário: ${usuario})`);
  }
}
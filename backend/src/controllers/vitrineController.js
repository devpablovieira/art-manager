import pool from '../config/db.js';

export async function listarVitrine(req, res) {
  const { nome, busca, tipo } = req.query;
  const termo = nome || busca;

  const condicoes = ['ativo = TRUE'];
  const params = [];

  if (termo) {
    params.push(`%${termo.trim()}%`);
    condicoes.push(`nome ILIKE $${params.length}`);
  }

  if (tipo) {
    params.push(tipo.trim());
    condicoes.push(`tipo = $${params.length}`);
  }

  const [produtosRes, tiposRes] = await Promise.all([
    pool.query(
      `SELECT id, nome, descricao, tipo, imagens
       FROM produtos
       WHERE ${condicoes.join(' AND ')}
       ORDER BY id DESC`,
      params
    ),
    pool.query(
      `SELECT DISTINCT tipo
       FROM produtos
       WHERE ativo = TRUE AND tipo IS NOT NULL AND tipo <> ''
       ORDER BY tipo ASC`
    ),
  ]);

  return res.json({
    produtos: produtosRes.rows,
    tipos: tiposRes.rows.map((r) => r.tipo),
  });
}

export async function detalheVitrine(req, res) {
  const { id } = req.params;

  const [produtoRes, adminRes] = await Promise.all([
    pool.query(
      `SELECT id, nome, descricao, tipo, imagens
       FROM produtos
       WHERE id = $1 AND ativo = TRUE`,
      [id]
    ),
    pool.query(
      `SELECT numero_whatsapp
       FROM administradores
       WHERE numero_whatsapp IS NOT NULL AND numero_whatsapp <> ''
       ORDER BY id ASC
       LIMIT 1`
    ),
  ]);

  if (produtoRes.rowCount === 0) {
    return res.status(404).json({ error: 'Produto não encontrado.' });
  }

  const produto = produtoRes.rows[0];
  const numeroBruto = adminRes.rows[0]?.numero_whatsapp || process.env.ADMIN_WHATSAPP || '';
  const numeroLimpo = numeroBruto.replace(/\D/g, '');
  const mensagem = `Olá! Gostaria de saber mais sobre o produto ${produto.nome}`;
  const linkWhatsapp = numeroLimpo
    ? `https://wa.me/${numeroLimpo}?text=${encodeURIComponent(mensagem)}`
    : null;

  return res.json({
    ...produto,
    numero_whatsapp: numeroBruto,
    mensagem_whatsapp: mensagem,
    link_whatsapp: linkWhatsapp,
  });
}
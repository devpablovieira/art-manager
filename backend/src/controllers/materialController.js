import pool from '../config/db.js';

export async function listarMateriais(req, res) {
  const { busca, apenasAtivos } = req.query;
  const condicoes = [];
  const params = [];

  if (busca) {
    params.push(`%${busca.trim()}%`);
    condicoes.push(`nome ILIKE $${params.length}`);
  }

  if (apenasAtivos === 'true') {
    condicoes.push('ativo = TRUE');
  }

  const where = condicoes.length > 0 ? `WHERE ${condicoes.join(' AND ')}` : '';
  const { rows } = await pool.query(
    `SELECT id, nome, quantidade, unidade_medida, estoque_minimo, ativo
     FROM materiais
     ${where}
     ORDER BY ativo DESC, nome ASC`,
    params
  );

  return res.json(rows);
}

export async function buscarMaterialPorId(req, res) {
  const { id } = req.params;
  const { rows } = await pool.query(
    'SELECT id, nome, quantidade, unidade_medida, estoque_minimo, ativo FROM materiais WHERE id = $1',
    [id]
  );

  if (rows.length === 0) {
    return res.status(404).json({ error: 'Material não encontrado.' });
  }

  return res.json(rows[0]);
}

export async function criarMaterial(req, res) {
  const { nome, quantidade = 0, unidade_medida, estoque_minimo = 0 } = req.body;

  if (!nome?.trim() || !unidade_medida?.trim()) {
    return res.status(400).json({ error: 'Nome e unidade de medida são obrigatórios.' });
  }

  const { rows } = await pool.query(
    `INSERT INTO materiais (nome, quantidade, unidade_medida, estoque_minimo)
     VALUES ($1, $2, $3, $4)
     RETURNING id, nome, quantidade, unidade_medida, estoque_minimo, ativo`,
    [nome.trim(), Number(quantidade), unidade_medida.trim(), Number(estoque_minimo)]
  );

  return res.status(201).json(rows[0]);
}

export async function atualizarMaterial(req, res) {
  const { id } = req.params;
  const { nome, quantidade, unidade_medida, estoque_minimo, ativo } = req.body;

  const atual = await pool.query('SELECT * FROM materiais WHERE id = $1', [id]);
  if (atual.rowCount === 0) {
    return res.status(404).json({ error: 'Material não encontrado.' });
  }

  const m = atual.rows[0];
  const { rows } = await pool.query(
    `UPDATE materiais
     SET nome = $1,
         quantidade = $2,
         unidade_medida = $3,
         estoque_minimo = $4,
         ativo = $5
     WHERE id = $6
     RETURNING id, nome, quantidade, unidade_medida, estoque_minimo, ativo`,
    [
      nome !== undefined ? nome.trim() : m.nome,
      quantidade !== undefined ? Number(quantidade) : m.quantidade,
      unidade_medida !== undefined ? unidade_medida.trim() : m.unidade_medida,
      estoque_minimo !== undefined ? Number(estoque_minimo) : m.estoque_minimo,
      ativo !== undefined ? Boolean(ativo) : m.ativo,
      id,
    ]
  );

  return res.json(rows[0]);
}

export async function excluirMaterial(req, res) {
  const { id } = req.params;

  const vinculo = await pool.query(
    'SELECT 1 FROM itens_ficha_tecnica WHERE material_id = $1 LIMIT 1',
    [id]
  );

  if (vinculo.rowCount > 0) {
    return res.status(409).json({
      code: 'MATERIAL_VINCULADO',
      error: 'Este material está vinculado a um ou mais produtos. Deseja inativá-lo?',
    });
  }

  const { rowCount } = await pool.query('DELETE FROM materiais WHERE id = $1', [id]);
  if (rowCount === 0) {
    return res.status(404).json({ error: 'Material não encontrado.' });
  }

  return res.json({ message: 'Material excluído com sucesso.' });
}

export async function inativarMaterial(req, res) {
  const { id } = req.params;

  const { rows } = await pool.query(
    `UPDATE materiais
     SET ativo = FALSE
     WHERE id = $1
     RETURNING id, nome, quantidade, unidade_medida, estoque_minimo, ativo`,
    [id]
  );

  if (rows.length === 0) {
    return res.status(404).json({ error: 'Material não encontrado.' });
  }

  return res.json({ message: 'Material inativado com sucesso.', material: rows[0] });
}
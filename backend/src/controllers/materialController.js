import pool from '../config/db.js';

const MAXIMO_ESTOQUE = 999999999.999;

function idValido(id) {
  const texto = String(id);
  const numero = Number(texto);
  return /^\d+$/.test(texto)
    && Number.isSafeInteger(numero)
    && numero > 0
    && numero <= 2147483647;
}

function numeroEstoqueValido(valor) {
  if (typeof valor !== 'number' && typeof valor !== 'string') return false;
  if (typeof valor === 'string' && valor.trim() === '') return false;

  const texto = String(valor).trim();
  if (!/^\d+(\.\d{1,3})?$/.test(texto)) return false;

  const numero = Number(texto);
  return Number.isFinite(numero)
    && numero >= 0
    && numero <= MAXIMO_ESTOQUE;
}

function textoValido(valor, limite) {
  return typeof valor === 'string' && valor.trim().length > 0 && valor.trim().length <= limite;
}

function booleanoValido(valor) {
  if (valor === true || valor === 'true') return true;
  if (valor === false || valor === 'false') return false;
  return null;
}

function erroCampo(res, mensagem) {
  return res.status(400).json({ error: mensagem });
}

function erroMaterialVinculado(res) {
  return res.status(409).json({
    code: 'MATERIAL_VINCULADO',
    error: 'Este material está vinculado a um ou mais produtos. Deseja inativá-lo?',
  });
}

export async function listarMateriais(req, res) {
  const { busca, apenasAtivos } = req.query;
  const condicoes = [];
  const params = [];

  if (typeof busca === 'string' && busca.trim()) {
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
  if (!idValido(id)) return erroCampo(res, 'Identificador de material inválido.');

  const { rows } = await pool.query(
    'SELECT id, nome, quantidade, unidade_medida, estoque_minimo, ativo FROM materiais WHERE id = $1',
    [Number(id)]
  );

  if (rows.length === 0) {
    return res.status(404).json({ error: 'Material não encontrado.' });
  }

  return res.json(rows[0]);
}

export async function criarMaterial(req, res) {
  const dados = req.body || {};
  const quantidade = dados.quantidade === undefined ? 0 : dados.quantidade;
  const estoqueMinimo = dados.estoque_minimo === undefined ? 0 : dados.estoque_minimo;
  const ativo = dados.ativo === undefined ? true : booleanoValido(dados.ativo);

  if (!textoValido(dados.nome, 150)) {
    return erroCampo(res, 'Informe um nome com até 150 caracteres.');
  }
  if (!textoValido(dados.unidade_medida, 20)) {
    return erroCampo(res, 'Informe uma unidade de medida com até 20 caracteres.');
  }
  if (!numeroEstoqueValido(quantidade)) {
    return erroCampo(res, 'A quantidade deve ser um número não negativo com até 3 casas decimais.');
  }
  if (!numeroEstoqueValido(estoqueMinimo)) {
    return erroCampo(res, 'O estoque mínimo deve ser um número não negativo com até 3 casas decimais.');
  }
  if (ativo === null) {
    return erroCampo(res, 'O status do material deve ser verdadeiro ou falso.');
  }

  const { rows } = await pool.query(
    `INSERT INTO materiais (nome, quantidade, unidade_medida, estoque_minimo, ativo)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, nome, quantidade, unidade_medida, estoque_minimo, ativo`,
    [dados.nome.trim(), Number(quantidade), dados.unidade_medida.trim(), Number(estoqueMinimo), ativo]
  );

  return res.status(201).json(rows[0]);
}

export async function atualizarMaterial(req, res) {
  const { id } = req.params;
  if (!idValido(id)) return erroCampo(res, 'Identificador de material inválido.');

  const dados = req.body || {};
  const camposEditaveis = ['nome', 'quantidade', 'unidade_medida', 'estoque_minimo', 'ativo'];
  if (!camposEditaveis.some((campo) => dados[campo] !== undefined)) {
    return erroCampo(res, 'Informe ao menos um campo para atualizar.');
  }

  if (dados.nome !== undefined && !textoValido(dados.nome, 150)) {
    return erroCampo(res, 'O nome deve ter até 150 caracteres e não pode ficar vazio.');
  }
  if (dados.unidade_medida !== undefined && !textoValido(dados.unidade_medida, 20)) {
    return erroCampo(res, 'A unidade de medida deve ter até 20 caracteres e não pode ficar vazia.');
  }
  if (dados.quantidade !== undefined && !numeroEstoqueValido(dados.quantidade)) {
    return erroCampo(res, 'A quantidade deve ser um número não negativo com até 3 casas decimais.');
  }
  if (dados.estoque_minimo !== undefined && !numeroEstoqueValido(dados.estoque_minimo)) {
    return erroCampo(res, 'O estoque mínimo deve ser um número não negativo com até 3 casas decimais.');
  }

  const ativo = dados.ativo === undefined ? undefined : booleanoValido(dados.ativo);
  if (dados.ativo !== undefined && ativo === null) {
    return erroCampo(res, 'O status do material deve ser verdadeiro ou falso.');
  }

  const atual = await pool.query('SELECT * FROM materiais WHERE id = $1', [Number(id)]);
  if (atual.rowCount === 0) {
    return res.status(404).json({ error: 'Material não encontrado.' });
  }

  const material = atual.rows[0];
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
      dados.nome !== undefined ? dados.nome.trim() : material.nome,
      dados.quantidade !== undefined ? Number(dados.quantidade) : material.quantidade,
      dados.unidade_medida !== undefined ? dados.unidade_medida.trim() : material.unidade_medida,
      dados.estoque_minimo !== undefined ? Number(dados.estoque_minimo) : material.estoque_minimo,
      ativo !== undefined ? ativo : material.ativo,
      Number(id),
    ]
  );

  return res.json(rows[0]);
}

export async function excluirMaterial(req, res) {
  const { id } = req.params;
  if (!idValido(id)) return erroCampo(res, 'Identificador de material inválido.');

  const vinculo = await pool.query(
    'SELECT 1 FROM itens_ficha_tecnica WHERE material_id = $1 LIMIT 1',
    [Number(id)]
  );

  if (vinculo.rowCount > 0) return erroMaterialVinculado(res);

  try {
    const { rowCount } = await pool.query('DELETE FROM materiais WHERE id = $1', [Number(id)]);
    if (rowCount === 0) {
      return res.status(404).json({ error: 'Material não encontrado.' });
    }
  } catch (erro) {
    if (erro.code === '23503') return erroMaterialVinculado(res);
    throw erro;
  }

  return res.json({ message: 'Material excluído com sucesso.' });
}

export async function inativarMaterial(req, res) {
  const { id } = req.params;
  if (!idValido(id)) return erroCampo(res, 'Identificador de material inválido.');

  const { rows } = await pool.query(
    `UPDATE materiais
     SET ativo = FALSE
     WHERE id = $1
     RETURNING id, nome, quantidade, unidade_medida, estoque_minimo, ativo`,
    [Number(id)]
  );

  if (rows.length === 0) {
    return res.status(404).json({ error: 'Material não encontrado.' });
  }

  return res.json({ message: 'Material inativado com sucesso.', material: rows[0] });
}

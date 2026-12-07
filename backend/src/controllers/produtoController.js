import pool from '../config/db.js';

function parseFichaTecnica(raw) {
  let lista = raw;
  if (typeof raw === 'string') {
    try {
      lista = JSON.parse(raw);
    } catch {
      return { error: 'Formato inválido para ficha_tecnica (esperado JSON).' };
    }
  }

  if (!Array.isArray(lista) || lista.length === 0) {
    return { error: 'A ficha técnica deve conter pelo menos 1 material.' };
  }

  const idsVistos = new Set();
  const itensValidos = [];

  for (const item of lista) {
    const materialId = Number(item.material_id);
    const qtd = Number(item.quantidade_por_unidade);

    if (!Number.isInteger(materialId) || materialId <= 0 || !(qtd > 0)) {
      return { error: 'Cada item da ficha técnica precisa de material_id válido e quantidade_por_unidade > 0.' };
    }
    if (idsVistos.has(materialId)) {
      return { error: 'Não repita o mesmo material na ficha técnica.' };
    }

    idsVistos.add(materialId);
    itensValidos.push({ material_id: materialId, quantidade_por_unidade: qtd });
  }

  return { itens: itensValidos };
}

async function anexarFichasTecnicas(produtos) {
  if (produtos.length === 0) return [];

  const ids = produtos.map((p) => p.id);
  const { rows: itens } = await pool.query(
    `SELECT
       ift.produto_id,
       ift.material_id,
       ift.quantidade_por_unidade,
       m.nome AS material_nome,
       m.unidade_medida,
       m.quantidade AS estoque_atual,
       m.ativo AS material_ativo
     FROM itens_ficha_tecnica ift
     JOIN materiais m ON m.id = ift.material_id
     WHERE ift.produto_id = ANY($1::int[])
     ORDER BY m.nome ASC`,
    [ids]
  );

  const mapa = new Map();
  for (const item of itens) {
    if (!mapa.has(item.produto_id)) mapa.set(item.produto_id, []);
    mapa.get(item.produto_id).push(item);
  }

  return produtos.map((p) => ({
    ...p,
    ficha_tecnica: mapa.get(p.id) || [],
  }));
}

export async function listarProdutos(req, res) {
  const { busca, tipo, apenasAtivos } = req.query;
  const condicoes = [];
  const params = [];

  if (busca) {
    params.push(`%${busca.trim()}%`);
    condicoes.push(`(nome ILIKE $${params.length} OR descricao ILIKE $${params.length})`);
  }
  if (tipo) {
    params.push(tipo.trim());
    condicoes.push(`tipo = $${params.length}`);
  }
  if (apenasAtivos === 'true') {
    condicoes.push('ativo = TRUE');
  }

  const where = condicoes.length > 0 ? `WHERE ${condicoes.join(' AND ')}` : '';
  const { rows } = await pool.query(
    `SELECT id, nome, descricao, tipo, imagens, ativo
     FROM produtos
     ${where}
     ORDER BY ativo DESC, id DESC`,
    params
  );

  const completos = await anexarFichasTecnicas(rows);
  return res.json(completos);
}

export async function buscarProdutoPorId(req, res) {
  const { id } = req.params;
  const { rows } = await pool.query(
    'SELECT id, nome, descricao, tipo, imagens, ativo FROM produtos WHERE id = $1',
    [id]
  );

  if (rows.length === 0) {
    return res.status(404).json({ error: 'Produto não encontrado.' });
  }

  const [completo] = await anexarFichasTecnicas(rows);
  return res.json(completo);
}

export async function criarProduto(req, res) {
  const { nome, descricao = '', tipo = '', ativo = true, ficha_tecnica } = req.body;

  if (!nome?.trim()) {
    return res.status(400).json({ error: 'O nome do produto é obrigatório.' });
  }

  const parsed = parseFichaTecnica(ficha_tecnica);
  if (parsed.error) {
    return res.status(400).json({ error: parsed.error });
  }

  const novasImagens = (req.files || []).map((f) => `/uploads/${f.filename}`);
  const statusAtivo = ativo === 'false' || ativo === false ? false : true;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows } = await client.query(
      `INSERT INTO produtos (nome, descricao, tipo, imagens, ativo)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, nome, descricao, tipo, imagens, ativo`,
      [nome.trim(), descricao, tipo.trim(), novasImagens, statusAtivo]
    );
    const produto = rows[0];

    for (const item of parsed.itens) {
      await client.query(
        `INSERT INTO itens_ficha_tecnica (produto_id, material_id, quantidade_por_unidade)
         VALUES ($1, $2, $3)`,
        [produto.id, item.material_id, item.quantidade_por_unidade]
      );
    }

    await client.query('COMMIT');
    const [completo] = await anexarFichasTecnicas([produto]);
    return res.status(201).json(completo);
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23503') {
      return res.status(400).json({ error: 'Um ou mais materiais informados não existem.' });
    }
    throw err;
  } finally {
    client.release();
  }
}

export async function atualizarProduto(req, res) {
  const { id } = req.params;
  const { nome, descricao, tipo, ativo, ficha_tecnica, imagens_mantidas } = req.body;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const atualRes = await client.query('SELECT * FROM produtos WHERE id = $1', [id]);
    if (atualRes.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Produto não encontrado.' });
    }
    const atual = atualRes.rows[0];

    let listaImagens = atual.imagens;
    if (imagens_mantidas !== undefined) {
      listaImagens =
        typeof imagens_mantidas === 'string' ? JSON.parse(imagens_mantidas) : imagens_mantidas;
    }
    const novasImagens = (req.files || []).map((f) => `/uploads/${f.filename}`);
    const imagensFinais = [...listaImagens, ...novasImagens];

    const statusAtivo =
      ativo === undefined ? atual.ativo : !(ativo === 'false' || ativo === false);

    const { rows } = await client.query(
      `UPDATE produtos
       SET nome = $1, descricao = $2, tipo = $3, imagens = $4, ativo = $5
       WHERE id = $6
       RETURNING id, nome, descricao, tipo, imagens, ativo`,
      [
        nome !== undefined ? nome.trim() : atual.nome,
        descricao !== undefined ? descricao : atual.descricao,
        tipo !== undefined ? tipo.trim() : atual.tipo,
        imagensFinais,
        statusAtivo,
        id,
      ]
    );

    if (ficha_tecnica !== undefined) {
      const parsed = parseFichaTecnica(ficha_tecnica);
      if (parsed.error) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: parsed.error });
      }

      await client.query('DELETE FROM itens_ficha_tecnica WHERE produto_id = $1', [id]);
      for (const item of parsed.itens) {
        await client.query(
          `INSERT INTO itens_ficha_tecnica (produto_id, material_id, quantidade_por_unidade)
           VALUES ($1, $2, $3)`,
          [id, item.material_id, item.quantidade_por_unidade]
        );
      }
    }

    await client.query('COMMIT');
    const [completo] = await anexarFichasTecnicas(rows);
    return res.json(completo);
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23503') {
      return res.status(400).json({ error: 'Um ou mais materiais informados não existem.' });
    }
    throw err;
  } finally {
    client.release();
  }
}

export async function excluirProduto(req, res) {
  const { id } = req.params;

  const vinculo = await pool.query(
    'SELECT 1 FROM vendas WHERE produto_id = $1 LIMIT 1',
    [id]
  );

  if (vinculo.rowCount > 0) {
    return res.status(409).json({
      code: 'PRODUTO_COM_VENDAS',
      error: 'Este produto possui histórico de vendas e não pode ser excluído. Deseja inativá-lo?',
    });
  }

  const { rowCount } = await pool.query('DELETE FROM produtos WHERE id = $1', [id]);
  if (rowCount === 0) {
    return res.status(404).json({ error: 'Produto não encontrado.' });
  }

  return res.json({ message: 'Produto excluído com sucesso.' });
}

export async function inativarProduto(req, res) {
  const { id } = req.params;

  const { rows } = await pool.query(
    `UPDATE produtos
     SET ativo = FALSE
     WHERE id = $1
     RETURNING id, nome, descricao, tipo, imagens, ativo`,
    [id]
  );

  if (rows.length === 0) {
    return res.status(404).json({ error: 'Produto não encontrado.' });
  }

  return res.json({ message: 'Produto inativado com sucesso.', produto: rows[0] });
}
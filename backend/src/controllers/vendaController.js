import pool from '../config/db.js';

export async function listarVendas(req, res) {
  const { rows } = await pool.query(
    `SELECT
       v.id,
       v.produto_id,
       p.nome AS produto_nome,
       v.quantidade,
       v.valor,
       v.data
     FROM vendas v
     JOIN produtos p ON p.id = v.produto_id
     ORDER BY v.data DESC, v.id DESC`
  );

  return res.json(rows);
}

export async function registrarVenda(req, res) {
  const {
    produto_id,
    quantidade,
    valor,
    data,
    permitir_saldo_negativo = false,
  } = req.body;

  const prodId = Number(produto_id);
  const qtdVendida = Number(quantidade);
  const valorVenda = Number(valor);

  if (!Number.isInteger(prodId) || prodId <= 0) {
    return res.status(400).json({ error: 'Produto inválido.' });
  }
  if (!Number.isInteger(qtdVendida) || qtdVendida <= 0) {
    return res.status(400).json({ error: 'A quantidade vendida deve ser um inteiro maior que zero.' });
  }
  if (Number.isNaN(valorVenda) || valorVenda < 0) {
    return res.status(400).json({ error: 'O valor da venda deve ser maior ou igual a zero.' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const prodRes = await client.query(
      'SELECT id, nome FROM produtos WHERE id = $1',
      [prodId]
    );
    if (prodRes.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Produto não encontrado.' });
    }

    const { rows: itens } = await client.query(
      `SELECT
         ift.material_id,
         ift.quantidade_por_unidade,
         m.nome AS material_nome,
         m.quantidade AS estoque_atual,
         m.unidade_medida
       FROM itens_ficha_tecnica ift
       JOIN materiais m ON m.id = ift.material_id
       WHERE ift.produto_id = $1
       FOR UPDATE OF m`,
      [prodId]
    );

    const materiaisInsuficientes = [];
    const baixas = [];

    for (const item of itens) {
      const consumo = Number(item.quantidade_por_unidade) * qtdVendida;
      const estoqueAtual = Number(item.estoque_atual);
      const saldoProjetado = estoqueAtual - consumo;

      baixas.push({ material_id: item.material_id, consumo });

      if (saldoProjetado < 0) {
        materiaisInsuficientes.push({
          material_id: item.material_id,
          nome: item.material_nome,
          unidade_medida: item.unidade_medida,
          estoque_atual: estoqueAtual,
          necessario: consumo,
          saldo_projetado: saldoProjetado,
        });
      }
    }

    if (materiaisInsuficientes.length > 0 && !permitir_saldo_negativo) {
      await client.query('ROLLBACK');
      return res.status(409).json({
        code: 'ESTOQUE_INSUFICIENTE',
        error: 'Estoque insuficiente para um ou mais materiais. Deseja prosseguir com saldo negativo?',
        materiais_insuficientes: materiaisInsuficientes,
      });
    }

    const vendaRes = data
      ? await client.query(
          `INSERT INTO vendas (produto_id, quantidade, valor, data)
           VALUES ($1, $2, $3, $4)
           RETURNING id, produto_id, quantidade, valor, data`,
          [prodId, qtdVendida, valorVenda, data]
        )
      : await client.query(
          `INSERT INTO vendas (produto_id, quantidade, valor)
           VALUES ($1, $2, $3)
           RETURNING id, produto_id, quantidade, valor, data`,
          [prodId, qtdVendida, valorVenda]
        );

    for (const b of baixas) {
      await client.query(
        'UPDATE materiais SET quantidade = quantidade - $1 WHERE id = $2',
        [b.consumo, b.material_id]
      );
    }

    await client.query('COMMIT');
    return res.status(201).json({
      message: 'Venda registrada com sucesso e estoque atualizado',
      venda: vendaRes.rows[0],
    });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
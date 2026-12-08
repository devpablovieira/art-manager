import pool from '../config/db.js';

const produtos = [
  ['Quadro teste 1', 'Descrição do quadro 1', 'quadro'],
  ['Caneca teste', 'Descrição da caneca', 'caneca'],
  ['Quadro teste 2', 'Descrição do quadro 2', 'quadro'],
];

for (const [nome, descricao, tipo] of produtos) {
  await pool.query(
    'INSERT INTO produtos (nome, descricao, tipo) VALUES ($1, $2, $3)',
    [nome, descricao, tipo]
  );
}

console.log('Produtos de teste inseridos.');
await pool.end();
const listaVendas = document.getElementById('listaVendas');
const mensagemVendas = document.getElementById('mensagemVendas');
const modalVenda = document.getElementById('modalVenda');
const formVenda = document.getElementById('formVenda');
const produtoVenda = document.getElementById('produtoVenda');
const dataVenda = document.getElementById('dataVenda');
const mensagemFormVenda = document.getElementById('mensagemFormVenda');
const confirmarVenda = document.getElementById('confirmarVenda');

function mostrarMensagem(texto, erro = false) {
  const destino = modalVenda.open ? mensagemFormVenda : mensagemVendas;
  destino.textContent = texto;
  destino.classList.toggle('mensagemErro', erro);
  destino.hidden = false;
}

function limparMensagem() {
  mensagemVendas.hidden = true;
  mensagemVendas.textContent = '';
  limparMensagemFormulario();
}

function limparMensagemFormulario() {
  mensagemFormVenda.hidden = true;
  mensagemFormVenda.textContent = '';
  mensagemFormVenda.classList.remove('mensagemErro');
}

function dataLocalAtual() {
  const agora = new Date();
  agora.setMinutes(agora.getMinutes() - agora.getTimezoneOffset());
  return agora.toISOString().slice(0, 16);
}

function formatarValor(valor) {
  return Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatarData(data) {
  const valor = new Date(data);
  return Number.isNaN(valor.getTime()) ? '-' : valor.toLocaleString('pt-BR');
}

function celula(texto) {
  const td = document.createElement('td');
  td.textContent = texto;
  return td;
}

function criarLinhaVenda(venda) {
  const linha = document.createElement('tr');
  linha.append(
    celula(String(venda.id)),
    celula(venda.produto_nome),
    celula(String(venda.quantidade)),
    celula(formatarValor(venda.valor)),
    celula(formatarData(venda.data))
  );
  return linha;
}

async function carregarVendas() {
  try {
    const resposta = await apiFetch('/api/vendas');
    const corpo = await resposta.json().catch(() => ({}));
    if (!resposta.ok) throw new Error(corpo.error || 'Não foi possível carregar as vendas.');

    if (!Array.isArray(corpo) || corpo.length === 0) {
      const linha = document.createElement('tr');
      const vazio = celula('Nenhuma venda cadastrada.');
      vazio.colSpan = 5;
      vazio.className = 'tabelaVazia';
      linha.appendChild(vazio);
      listaVendas.replaceChildren(linha);
      return;
    }
    listaVendas.replaceChildren(...corpo.map(criarLinhaVenda));
  } catch (erro) {
    console.error(erro);
    mostrarMensagem(erro.message || 'Não foi possível conectar ao servidor.', true);
  }
}

async function carregarProdutos() {
  try {
    const resposta = await apiFetch('/api/produtos?apenasAtivos=true');
    const corpo = await resposta.json().catch(() => ({}));
    if (!resposta.ok) throw new Error(corpo.error || 'Não foi possível carregar os produtos.');

    const produtos = Array.isArray(corpo) ? corpo : [];
    produtoVenda.replaceChildren(new Option('Selecione um produto', ''));
    produtos.forEach((produto) => produtoVenda.add(new Option(produto.nome, produto.id)));
    produtoVenda.disabled = produtos.length === 0;
    confirmarVenda.disabled = produtos.length === 0;
    if (produtos.length === 0) {
      mostrarMensagem('Cadastre um produto ativo antes de registrar uma venda.', true);
    }
  } catch (erro) {
    console.error(erro);
    produtoVenda.disabled = true;
    confirmarVenda.disabled = true;
    mostrarMensagem(erro.message || 'Não foi possível carregar os produtos.', true);
  }
}

function dadosDaVenda(permitirSaldoNegativo = false) {
  const data = new Date(dataVenda.value);
  return {
    produto_id: Number(produtoVenda.value),
    quantidade: Number(formVenda.elements.quantidade.value),
    valor: Number(formVenda.elements.valor.value),
    data: data.toISOString(),
    permitir_saldo_negativo: permitirSaldoNegativo,
  };
}

async function enviarVenda(dados) {
  const resposta = await apiFetch('/api/vendas', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dados),
  });
  const corpo = await resposta.json().catch(() => ({}));
  return { resposta, corpo };
}

function descreverEstoqueInsuficiente(itens = []) {
  const detalhes = itens.map((item) =>
    `${item.nome}: necessário ${item.necessario} ${item.unidade_medida}; disponível ${item.estoque_atual} ${item.unidade_medida}.`
  );
  return [
    'A venda deixará materiais com saldo negativo.',
    ...detalhes,
    'Deseja continuar mesmo assim?',
  ].join('\n');
}

formVenda.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  limparMensagem();
  if (!formVenda.reportValidity()) return;

  confirmarVenda.disabled = true;
  try {
    let resultado = await enviarVenda(dadosDaVenda());
    if (resultado.resposta.status === 409 && resultado.corpo.code === 'ESTOQUE_INSUFICIENTE') {
      const confirmado = await confirmarModal({
        titulo: 'Aviso!',
        mensagem: descreverEstoqueInsuficiente(resultado.corpo.materiais_insuficientes),
        confirmar: 'Continuar',
        cancelar: 'Cancelar',
      });
      if (!confirmado) return;
      resultado = await enviarVenda(dadosDaVenda(true));
    }

    if (!resultado.resposta.ok) {
      mostrarMensagem(resultado.corpo.error || 'Não foi possível registrar a venda.', true);
      return;
    }

    modalVenda.close();
    mostrarMensagem('Venda registrada e estoque atualizado.');
    formVenda.reset();
    dataVenda.value = dataLocalAtual();
    await carregarVendas();
  } catch (erro) {
    console.error(erro);
    mostrarMensagem('Não foi possível conectar ao servidor.', true);
  } finally {
    confirmarVenda.disabled = produtoVenda.options.length <= 1;
  }
});

document.getElementById('novaVenda').addEventListener('click', () => {
  limparMensagem();
  formVenda.reset();
  dataVenda.value = dataLocalAtual();
  modalVenda.showModal();
});
document.getElementById('fecharModalVenda').addEventListener('click', () => modalVenda.close());
document.getElementById('cancelarVenda').addEventListener('click', () => modalVenda.close());
modalVenda.addEventListener('close', limparMensagemFormulario);

dataVenda.value = dataLocalAtual();
Promise.all([carregarProdutos(), carregarVendas()]);

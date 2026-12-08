const formMaterial = document.getElementById('formMaterial');
const tituloFormMaterial = document.getElementById('tituloFormMaterial');
const campoBuscaMaterial = document.getElementById('buscaMaterial');
const filtroMaterial = document.getElementById('filtroMaterial');
const listaMateriais = document.getElementById('listaMateriais');
const mensagemMaterial = document.getElementById('mensagemMaterial');
const resumoEstoque = document.getElementById('resumoEstoque');
const botaoCancelarEdicao = document.getElementById('cancelarEdicaoMaterial');
const modalMaterial = document.getElementById('modalMaterial');
const botaoNovoMaterial = document.getElementById('novoMaterial');
const botaoFecharModal = document.getElementById('fecharModalMaterial');

let materiais = [];
let materialEditandoId = null;

function numero(valor) {
  const resultado = Number(valor);
  return Number.isFinite(resultado) ? resultado : 0;
}

function formatarQuantidade(valor) {
  return numero(valor).toLocaleString('pt-BR', { maximumFractionDigits: 3 });
}

function precisaReposicao(material) {
  const quantidade = numero(material.quantidade);
  const minimo = numero(material.estoque_minimo);
  return quantidade <= 0 || (minimo > 0 && quantidade <= minimo);
}

function mostrarMensagem(texto, erro = false) {
  mensagemMaterial.textContent = texto;
  mensagemMaterial.classList.toggle('mensagemErro', erro);
  mensagemMaterial.hidden = false;
}

function limparMensagem() {
  mensagemMaterial.hidden = true;
  mensagemMaterial.textContent = '';
  mensagemMaterial.classList.remove('mensagemErro');
}

function celula(texto) {
  const td = document.createElement('td');
  td.textContent = texto;
  return td;
}

function botaoAcao(texto, classe, aoClicar) {
  const botao = document.createElement('button');
  botao.type = 'button';
  botao.className = classe;
  botao.textContent = texto;
  botao.addEventListener('click', aoClicar);
  return botao;
}

function criarCelulaSituacao(material) {
  const td = document.createElement('td');
  const grupo = document.createElement('div');
  grupo.className = 'situacaoMaterial';

  const estoque = document.createElement('span');
  if (numero(material.quantidade) <= 0) {
    estoque.className = 'etiquetaEstoque etiquetaSemEstoque';
    estoque.textContent = 'Sem estoque';
  } else if (precisaReposicao(material)) {
    estoque.className = 'etiquetaEstoque etiquetaEstoqueBaixo';
    estoque.textContent = 'Estoque baixo';
  } else {
    estoque.className = 'etiquetaEstoque etiquetaEstoqueOk';
    estoque.textContent = 'Estoque ok';
  }

  const status = document.createElement('span');
  status.className = material.ativo ? 'statusMaterial statusAtivo' : 'statusMaterial statusInativo';
  status.textContent = material.ativo ? 'Ativo' : 'Inativo';
  grupo.append(estoque, status);
  td.appendChild(grupo);
  return td;
}

function materiaisVisiveis() {
  const termo = campoBuscaMaterial.value.trim().toLocaleLowerCase('pt-BR');
  const filtro = filtroMaterial.value;

  return materiais.filter((material) => {
    const nomeCorresponde = material.nome.toLocaleLowerCase('pt-BR').includes(termo);
    const statusCorresponde = filtro === 'todos'
      || (filtro === 'ativos' && material.ativo)
      || (filtro === 'inativos' && !material.ativo)
      || (filtro === 'baixo' && material.ativo && precisaReposicao(material));
    return nomeCorresponde && statusCorresponde;
  });
}

function criarLinha(material) {
  const linha = document.createElement('tr');
  if (material.ativo && precisaReposicao(material)) linha.classList.add('linhaEstoqueBaixo');

  const acoes = document.createElement('td');
  const grupoBotoes = document.createElement('div');
  grupoBotoes.className = 'acoesTabelaMaterial';
  grupoBotoes.append(
    botaoAcao('Editar', 'botaoSecundario', () => iniciarEdicao(material)),
    botaoAcao(
      material.ativo ? 'Inativar' : 'Reativar',
      'botaoSecundario',
      () => alterarStatus(material, !material.ativo)
    ),
    botaoAcao('Excluir', 'botaoPerigo', () => excluirMaterial(material))
  );
  acoes.appendChild(grupoBotoes);

  linha.append(
    celula(String(material.id)),
    celula(material.nome),
    celula(material.unidade_medida),
    celula(formatarQuantidade(material.quantidade)),
    celula(formatarQuantidade(material.estoque_minimo)),
    criarCelulaSituacao(material),
    acoes
  );
  return linha;
}

function renderizarMateriais() {
  const visiveis = materiaisVisiveis();
  if (visiveis.length === 0) {
    const linha = document.createElement('tr');
    const vazio = celula(materiais.length === 0
      ? 'Nenhum material cadastrado ainda.'
      : 'Nenhum material corresponde a essa busca.');
    vazio.colSpan = 7;
    vazio.className = 'tabelaVazia';
    linha.appendChild(vazio);
    listaMateriais.replaceChildren(linha);
    return;
  }

  listaMateriais.replaceChildren(...visiveis.map(criarLinha));
}

function atualizarResumo() {
  const totalBaixo = materiais.filter((material) => material.ativo && precisaReposicao(material)).length;
  resumoEstoque.textContent = totalBaixo === 0
    ? 'Estoque dentro do limite.'
    : totalBaixo === 1
      ? '1 material ativo precisa de reposição.'
      : `${totalBaixo} materiais ativos precisam de reposição.`;
  resumoEstoque.classList.toggle('resumoEstoqueAlerta', totalBaixo > 0);
}

async function carregarMateriais() {
  try {
    const resposta = await apiFetch('/api/materiais');
    const corpo = await resposta.json().catch(() => []);
    if (!resposta.ok) {
      throw new Error(corpo.error || 'Não foi possível carregar os materiais.');
    }

    materiais = Array.isArray(corpo) ? corpo : [];
    atualizarResumo();
    renderizarMateriais();
  } catch (erro) {
    mostrarMensagem(erro.message || 'Não foi possível conectar ao servidor.', true);
  }
}

function resetarFormulario() {
  materialEditandoId = null;
  formMaterial.reset();
  formMaterial.elements.quantidade.value = '0';
  formMaterial.elements.estoque_minimo.value = '0';
  formMaterial.elements.ativo.checked = true;
  tituloFormMaterial.textContent = 'Novo material';
  formMaterial.querySelector('[type="submit"]').textContent = 'Confirmar';
  botaoCancelarEdicao.hidden = true;
}

function abrirNovoMaterial() {
  limparMensagem();
  resetarFormulario();
  modalMaterial.showModal();
}

function iniciarEdicao(material) {
  limparMensagem();
  materialEditandoId = material.id;
  formMaterial.elements.nome.value = material.nome;
  formMaterial.elements.unidade_medida.value = material.unidade_medida;
  formMaterial.elements.quantidade.value = material.quantidade;
  formMaterial.elements.estoque_minimo.value = material.estoque_minimo;
  formMaterial.elements.ativo.checked = material.ativo;
  tituloFormMaterial.textContent = `Editando: ${material.nome}`;
  formMaterial.querySelector('[type="submit"]').textContent = 'Confirmar';
  botaoCancelarEdicao.hidden = false;
  modalMaterial.showModal();
  formMaterial.elements.nome.focus();
}

formMaterial.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  limparMensagem();

  const dados = {
    nome: formMaterial.elements.nome.value.trim(),
    unidade_medida: formMaterial.elements.unidade_medida.value.trim(),
    quantidade: formMaterial.elements.quantidade.value,
    estoque_minimo: formMaterial.elements.estoque_minimo.value,
    ativo: formMaterial.elements.ativo.checked,
  };

  try {
    const resposta = await apiFetch(
      materialEditandoId ? `/api/materiais/${materialEditandoId}` : '/api/materiais',
      {
        method: materialEditandoId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dados),
      }
    );
    const corpo = await resposta.json().catch(() => ({}));
    if (!resposta.ok) {
      mostrarMensagem(corpo.error || 'Não foi possível salvar o material.', true);
      return;
    }

    mostrarMensagem(materialEditandoId ? 'Material atualizado.' : 'Material cadastrado.');
    modalMaterial.close();
    await carregarMateriais();
  } catch {
    mostrarMensagem('Não foi possível conectar ao servidor.', true);
  }
});

async function alterarStatus(material, ativo, confirmar = true) {
  if (confirmar) {
    const acao = ativo ? 'reativar' : 'inativar';
    const confirmado = await confirmarModal({
      titulo: 'Aviso!',
      mensagem: `Deseja ${acao} o material "${material.nome}"?`,
      confirmar: ativo ? 'Reativar' : 'Confirmar',
      cancelar: 'Cancelar',
    });
    if (!confirmado) return;
  }

  try {
    const resposta = ativo
      ? await apiFetch(`/api/materiais/${material.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ativo: true }),
        })
      : await apiFetch(`/api/materiais/${material.id}/inativar`, { method: 'PATCH' });
    const corpo = await resposta.json().catch(() => ({}));
    if (!resposta.ok) {
      mostrarMensagem(corpo.error || 'Não foi possível atualizar o status do material.', true);
      return;
    }

    mostrarMensagem(ativo ? 'Material reativado.' : 'Material inativado.');
    await carregarMateriais();
  } catch {
    mostrarMensagem('Não foi possível conectar ao servidor.', true);
  }
}

async function excluirMaterial(material) {
  const confirmado = await confirmarModal({
    titulo: 'Aviso!',
    mensagem: `Deseja excluir o material "${material.nome}"?`,
    confirmar: 'Excluir',
    cancelar: 'Cancelar',
  });
  if (!confirmado) return;

  try {
    const resposta = await apiFetch(`/api/materiais/${material.id}`, { method: 'DELETE' });
    const corpo = await resposta.json().catch(() => ({}));

    if (resposta.status === 409 && corpo.code === 'MATERIAL_VINCULADO') {
      const inativar = await confirmarModal({
        titulo: 'Aviso!',
        mensagem: corpo.error,
        confirmar: 'Inativar',
        cancelar: 'Cancelar',
      });
      if (inativar) await alterarStatus(material, false, false);
      return;
    }
    if (!resposta.ok) {
      mostrarMensagem(corpo.error || 'Não foi possível excluir o material.', true);
      return;
    }

    mostrarMensagem('Material excluído.');
    await carregarMateriais();
  } catch {
    mostrarMensagem('Não foi possível conectar ao servidor.', true);
  }
}

campoBuscaMaterial.addEventListener('input', renderizarMateriais);
filtroMaterial.addEventListener('change', renderizarMateriais);
botaoNovoMaterial.addEventListener('click', abrirNovoMaterial);
botaoFecharModal.addEventListener('click', () => modalMaterial.close());
botaoCancelarEdicao.addEventListener('click', () => modalMaterial.close());
modalMaterial.addEventListener('close', resetarFormulario);

carregarMateriais();

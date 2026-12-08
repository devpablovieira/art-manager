const form = document.getElementById('formProduto');
const modalProduto = document.getElementById('modalProduto');
const btnNovoProduto = document.getElementById('novoProduto');
const btnFecharModal = document.getElementById('fecharModalProduto');
const tituloForm = document.getElementById('tituloForm');
const itensFicha = document.getElementById('itensFicha');
const btnAddMaterial = document.getElementById('addMaterial');
const avisoMateriais = document.getElementById('avisoMateriais');
const modalNovoMaterial = document.getElementById('modalNovoMaterial');
const formNovoMaterial = document.getElementById('formNovoMaterial');
const mensagemNovoMaterial = document.getElementById('mensagemNovoMaterial');
const confirmarNovoMaterial = document.getElementById('confirmarNovoMaterial');
const imagensAtuais = document.getElementById('imagensAtuais');
const inputImagens = document.getElementById('novasImagens');
const btnCancelar = document.getElementById('cancelar');
const mensagem = document.getElementById('mensagem');
const mensagemForm = document.getElementById('mensagemForm');
const lista = document.getElementById('listaProdutos');

let materiais = [];
let editandoId = null;
let imagensMantidas = [];
let seletorMaterialDestino = null;

function mostrar(texto, erro = false) {
  const destino = modalProduto.open ? mensagemForm : mensagem;
  destino.textContent = texto;
  destino.classList.toggle('mensagemErro', erro);
  destino.hidden = false;
}

async function carregarMateriais() {
  try {
    const res = await apiFetch('/api/materiais');
    if (!res.ok) throw new Error();
    const dados = await res.json();
    materiais = Array.isArray(dados) ? dados : (dados.materiais ?? []);
  } catch (err) {
    console.error('Erro ao carregar materiais:', err);
    materiais = [];
  }
  avisoMateriais.hidden = materiais.length > 0;
}

function preencherMateriais(select) {
  const selecionado = select.value;
  select.replaceChildren(new Option('Selecione o material', ''));
  materiais.forEach((material) => {
    const sufixo = material.ativo === false ? ' - inativo' : '';
    select.add(new Option(`${material.nome} (${material.unidade_medida})${sufixo}`, material.id));
  });
  select.value = selecionado;
}

function abrirCadastroMaterial(select) {
  seletorMaterialDestino = select;
  formNovoMaterial.reset();
  formNovoMaterial.elements.quantidade.value = '0';
  formNovoMaterial.elements.estoque_minimo.value = '0';
  formNovoMaterial.elements.ativo.checked = true;
  mensagemNovoMaterial.hidden = true;
  mensagemNovoMaterial.textContent = '';
  modalNovoMaterial.showModal();
  formNovoMaterial.elements.nome.focus();
}

function chaveNomeMaterial(nome) {
  return nome.trim().toLocaleLowerCase('pt-BR');
}

function selecionarMaterial(select, material) {
  select.value = String(material.id);
}

formNovoMaterial.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  mensagemNovoMaterial.hidden = true;

  const nome = formNovoMaterial.elements.nome.value.trim();
  const unidade = formNovoMaterial.elements.unidade_medida.value.trim();
  if (!nome || !unidade || !formNovoMaterial.reportValidity()) return;

  confirmarNovoMaterial.disabled = true;
  try {
    const respostaLista = await apiFetch('/api/materiais');
    const materiaisAtuais = await respostaLista.json().catch(() => []);
    if (!respostaLista.ok || !Array.isArray(materiaisAtuais)) {
      throw new Error('Não foi possível conferir os materiais cadastrados.');
    }
    materiais = materiaisAtuais;
    avisoMateriais.hidden = materiais.length > 0;
    itensFicha.querySelectorAll('.linhaFicha select').forEach(preencherMateriais);

    const existente = materiais.find(
      (material) => chaveNomeMaterial(material.nome) === chaveNomeMaterial(nome)
    );
    if (existente) {
      if (existente.ativo) {
        selecionarMaterial(seletorMaterialDestino, existente);
        modalNovoMaterial.close();
        mostrar('Esse material já estava cadastrado e foi selecionado na ficha técnica.');
      } else {
        mensagemNovoMaterial.textContent = 'Esse material já existe, mas está inativo. Reative-o em Materiais para usá-lo.';
        mensagemNovoMaterial.hidden = false;
      }
      return;
    }

    const dados = {
      nome,
      unidade_medida: unidade,
      quantidade: formNovoMaterial.elements.quantidade.value,
      estoque_minimo: formNovoMaterial.elements.estoque_minimo.value,
      ativo: formNovoMaterial.elements.ativo.checked,
    };
    const resposta = await apiFetch('/api/materiais', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dados),
    });
    const corpo = await resposta.json().catch(() => ({}));
    if (!resposta.ok) {
      mensagemNovoMaterial.textContent = corpo.error || 'Não foi possível cadastrar o material.';
      mensagemNovoMaterial.hidden = false;
      return;
    }

    materiais.push(corpo);
    itensFicha.querySelectorAll('.linhaFicha select').forEach(preencherMateriais);
    avisoMateriais.hidden = materiais.length > 0;
    selecionarMaterial(seletorMaterialDestino, corpo);
    modalNovoMaterial.close();
    mostrar('Material cadastrado e selecionado na ficha técnica.');
  } catch (erro) {
    console.error(erro);
    mensagemNovoMaterial.textContent = erro.message || 'Não foi possível conectar ao servidor.';
    mensagemNovoMaterial.hidden = false;
  } finally {
    confirmarNovoMaterial.disabled = false;
  }
});

function adicionarLinhaFicha(item = {}) {
  const linha = document.createElement('div');
  linha.className = 'linhaFicha';

  const select = document.createElement('select');
  select.required = true;
  preencherMateriais(select);
  if (item.material_id) select.value = String(item.material_id);

  const qtd = document.createElement('input');
  qtd.type = 'number';
  qtd.min = '0.001';
  qtd.step = '0.001';
  qtd.required = true;
  qtd.placeholder = 'Qtd. por unidade';
  if (item.quantidade_por_unidade) qtd.value = item.quantidade_por_unidade;

  const novoMaterial = document.createElement('button');
  novoMaterial.type = 'button';
  novoMaterial.className = 'botaoSecundario';
  novoMaterial.textContent = 'Criar material';
  novoMaterial.addEventListener('click', () => abrirCadastroMaterial(select));

  const remover = document.createElement('button');
  remover.type = 'button';
  remover.textContent = 'Remover';
  remover.addEventListener('click', () => linha.remove());

  linha.append(select, qtd, novoMaterial, remover);
  itensFicha.appendChild(linha);
}

function lerFicha() {
  const linhas = [...itensFicha.querySelectorAll('.linhaFicha')];
  if (linhas.length === 0) {
    mostrar('Adicione pelo menos 1 material na ficha técnica.', true);
    return null;
  }
  const ficha = linhas.map((l) => ({
    material_id: Number(l.querySelector('select').value),
    quantidade_por_unidade: Number(l.querySelector('input').value),
  }));
  const ids = ficha.map((i) => i.material_id);
  if (new Set(ids).size !== ids.length) {
    mostrar('Não repita o mesmo material na ficha técnica.', true);
    return null;
  }
  return ficha;
}

function renderImagensAtuais() {
  imagensAtuais.replaceChildren(
    ...imagensMantidas.map((src) => {
      const box = document.createElement('div');

      const img = document.createElement('img');
      img.src = urlImagem(src);
      img.alt = '';
      img.width = 70;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = 'Remover';
      btn.addEventListener('click', () => {
        imagensMantidas = imagensMantidas.filter((s) => s !== src);
        renderImagensAtuais();
      });

      box.append(img, btn);
      return box;
    })
  );
}

function resetarForm() {
  editandoId = null;
  imagensMantidas = [];
  form.reset();
  itensFicha.replaceChildren();
  adicionarLinhaFicha();
  renderImagensAtuais();
  tituloForm.textContent = 'Novo produto';
  mensagemForm.hidden = true;
  mensagemForm.textContent = '';
}

function iniciarEdicao(p) {
  editandoId = p.id;
  form.nome.value = p.nome;
  form.tipo.value = p.tipo || '';
  form.descricao.value = p.descricao || '';
  form.ativo.checked = p.ativo;

  itensFicha.replaceChildren();
  (p.ficha_tecnica || []).forEach((item) => adicionarLinhaFicha(item));

  imagensMantidas = [...(p.imagens || [])];
  renderImagensAtuais();
  inputImagens.value = '';

  tituloForm.textContent = `Editando: ${p.nome}`;
  mensagemForm.hidden = true;
  modalProduto.showModal();
  form.nome.focus();
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const ficha = lerFicha();
  if (!ficha) return;

  const arquivos = [...inputImagens.files];
  if (imagensMantidas.length + arquivos.length > 5) {
    return mostrar('Máximo de 5 imagens por produto.', true);
  }

  const dados = new FormData();
  dados.append('nome', form.nome.value);
  dados.append('tipo', form.tipo.value);
  dados.append('descricao', form.descricao.value);
  dados.append('ativo', form.ativo.checked);
  dados.append('ficha_tecnica', JSON.stringify(ficha));
  if (editandoId) dados.append('imagens_mantidas', JSON.stringify(imagensMantidas));
  arquivos.forEach((f) => dados.append('imagens', f));

  try {
    const res = await apiFetch(
      editandoId ? `/api/produtos/${editandoId}` : '/api/produtos',
      { method: editandoId ? 'PUT' : 'POST', body: dados }
    );
    const corpo = await res.json().catch(() => ({}));
    if (!res.ok) return mostrar(corpo.error || 'Erro ao salvar o produto.', true);

    const atualizado = editandoId !== null;
    modalProduto.close();
    mostrar(atualizado ? 'Produto atualizado!' : 'Produto cadastrado!');
    await carregarProdutos();
  } catch (err) {
    console.error(err);
    mostrar('Não foi possível conectar ao servidor.', true);
  }
});

btnAddMaterial.addEventListener('click', () => adicionarLinhaFicha());
btnNovoProduto.addEventListener('click', () => {
  mensagem.hidden = true;
  resetarForm();
  modalProduto.showModal();
  form.nome.focus();
});
btnFecharModal.addEventListener('click', () => modalProduto.close());
btnCancelar.addEventListener('click', () => modalProduto.close());
modalProduto.addEventListener('close', resetarForm);
document.getElementById('fecharModalNovoMaterial').addEventListener('click', () => modalNovoMaterial.close());
document.getElementById('cancelarNovoMaterial').addEventListener('click', () => modalNovoMaterial.close());
modalNovoMaterial.addEventListener('close', () => {
  seletorMaterialDestino = null;
});

async function inativar(p, pedirConfirmacao = true) {
  if (pedirConfirmacao) {
    const confirmado = await confirmarModal({
      titulo: 'Aviso!',
      mensagem: `Deseja inativar o produto "${p.nome}"?`,
      confirmar: 'Confirmar',
      cancelar: 'Cancelar',
    });
    if (!confirmado) return;
  }

  try {
    const res = await apiFetch(`/api/produtos/${p.id}/inativar`, { method: 'PATCH' });
    const corpo = await res.json().catch(() => ({}));
    if (!res.ok) return mostrar(corpo.error || 'Erro ao inativar o produto.', true);
    mostrar(`"${p.nome}" foi inativado.`);
    await carregarProdutos();
  } catch {
    mostrar('Não foi possível conectar ao servidor.', true);
  }
}

async function reativar(p) {
  try {
    const res = await apiFetch(`/api/produtos/${p.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ativo: true }),
    });
    const corpo = await res.json().catch(() => ({}));
    if (!res.ok) return mostrar(corpo.error || 'Erro ao reativar o produto.', true);
    mostrar(`"${p.nome}" foi reativado.`);
    await carregarProdutos();
  } catch {
    mostrar('Não foi possível conectar ao servidor.', true);
  }
}

async function excluir(p) {
  const confirmado = await confirmarModal({
    titulo: 'Aviso!',
    mensagem: `Deseja excluir o produto "${p.nome}"?`,
    confirmar: 'Excluir',
    cancelar: 'Cancelar',
  });
  if (!confirmado) return;

  let res;
  let corpo;
  try {
    res = await apiFetch(`/api/produtos/${p.id}`, { method: 'DELETE' });
    corpo = await res.json().catch(() => ({}));
  } catch {
    mostrar('Não foi possível conectar ao servidor.', true);
    return;
  }

  if (res.status === 409 && corpo.code === 'PRODUTO_COM_VENDAS') {
    const inativarConfirmado = await confirmarModal({
      titulo: 'Aviso!',
      mensagem: corpo.error,
      confirmar: 'Inativar',
      cancelar: 'Cancelar',
    });
    if (inativarConfirmado) await inativar(p, false);
    return;
  }
  if (!res.ok) return mostrar(corpo.error || 'Erro ao excluir.', true);

  mostrar('Produto excluído.');
  carregarProdutos();
}

function criarLinha(p) {
  const tr = document.createElement('tr');

  const celula = (conteudo) => {
    const td = document.createElement('td');
    if (conteudo instanceof Node) td.appendChild(conteudo);
    else td.textContent = conteudo;
    return td;
  };

  const ficha = document.createElement('div');
  (p.ficha_tecnica || []).forEach((i) => {
    const d = document.createElement('div');
    d.textContent = `${i.material_nome}: ${Number(i.quantidade_por_unidade)} ${i.unidade_medida}`;
    ficha.appendChild(d);
  });
  if (!ficha.childElementCount) ficha.textContent = '-';

  const imgs = document.createElement('div');
  (p.imagens || []).forEach((src) => {
    const img = document.createElement('img');
    img.src = urlImagem(src);
    img.alt = p.nome;
    img.width = 40;
    imgs.appendChild(img);
  });
  if (!imgs.childElementCount) imgs.textContent = '-';

  const acoes = document.createElement('div');
  acoes.className = 'acoesTabelaProduto';
  const botao = (texto, fn) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = texto;
    b.addEventListener('click', fn);
    return b;
  };
  acoes.append(
    botao('Editar', () => iniciarEdicao(p)),
    botao(p.ativo ? 'Inativar' : 'Reativar', () => (p.ativo ? inativar(p) : reativar(p))),
    botao('Excluir', () => excluir(p))
  );

  tr.append(
    celula(String(p.id)),
    celula(p.nome),
    celula(p.descricao || '-'),
    celula(p.tipo || '-'),
    celula(ficha),
    celula(imgs),
    celula(p.ativo ? 'Ativo' : 'Inativo'),
    celula(acoes)
  );
  return tr;
}

async function carregarProdutos() {
  try {
    const res = await apiFetch('/api/produtos');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const produtos = await res.json();
    if (produtos.length === 0) {
      const linha = document.createElement('tr');
      const vazio = document.createElement('td');
      vazio.colSpan = 8;
      vazio.className = 'tabelaVazia';
      vazio.textContent = 'Nenhum produto cadastrado.';
      linha.appendChild(vazio);
      lista.replaceChildren(linha);
      return;
    }
    lista.replaceChildren(...produtos.map(criarLinha));
  } catch (err) {
    console.error(err);
    mostrar('Não foi possível carregar os produtos.', true);
  }
}

(async function iniciar() {
  await carregarMateriais();
  resetarForm();
  carregarProdutos();
})();

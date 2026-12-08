const form = document.getElementById('formProduto');
const tituloForm = document.getElementById('tituloForm');
const itensFicha = document.getElementById('itensFicha');
const btnAddMaterial = document.getElementById('addMaterial');
const avisoMateriais = document.getElementById('avisoMateriais');
const imagensAtuais = document.getElementById('imagensAtuais');
const inputImagens = document.getElementById('novasImagens');
const btnCancelar = document.getElementById('cancelar');
const mensagem = document.getElementById('mensagem');
const lista = document.getElementById('listaProdutos');

let materiais = [];
let editandoId = null;
let imagensMantidas = [];

function mostrar(texto, erro = false) {
  mensagem.textContent = texto;
  mensagem.style.color = erro ? 'crimson' : 'green';
  mensagem.hidden = false;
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
  btnAddMaterial.disabled = materiais.length === 0;
}

function adicionarLinhaFicha(item = {}) {
  const linha = document.createElement('div');
  linha.className = 'linhaFicha';

  const select = document.createElement('select');
  select.required = true;
  select.appendChild(new Option('Selecione o material', ''));
  materiais.forEach((m) => {
    const sufixo = m.ativo === false ? ' - inativo' : '';
    select.appendChild(new Option(`${m.nome} (${m.unidade_medida})${sufixo}`, m.id));
  });
  if (item.material_id) select.value = String(item.material_id);

  const qtd = document.createElement('input');
  qtd.type = 'number';
  qtd.min = '0.001';
  qtd.step = '0.001';
  qtd.required = true;
  qtd.placeholder = 'Qtd. por unidade';
  if (item.quantidade_por_unidade) qtd.value = item.quantidade_por_unidade;

  const remover = document.createElement('button');
  remover.type = 'button';
  remover.textContent = 'Remover';
  remover.addEventListener('click', () => linha.remove());

  linha.append(select, qtd, remover);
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
  if (materiais.length > 0) adicionarLinhaFicha();
  renderImagensAtuais();
  tituloForm.textContent = 'Novo produto';
  btnCancelar.hidden = true;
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
  btnCancelar.hidden = false;
  form.scrollIntoView({ behavior: 'smooth' });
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

    mostrar(editandoId ? 'Produto atualizado!' : 'Produto cadastrado!');
    resetarForm();
    carregarProdutos();
  } catch (err) {
    console.error(err);
    mostrar('Não foi possível conectar ao servidor.', true);
  }
});

btnAddMaterial.addEventListener('click', () => adicionarLinhaFicha());
btnCancelar.addEventListener('click', resetarForm);


async function inativar(p) {
  const res = await apiFetch(`/api/produtos/${p.id}/inativar`, { method: 'PATCH' });
  if (!res.ok) return mostrar('Erro ao inativar o produto.', true);
  mostrar(`"${p.nome}" foi inativado.`);
  carregarProdutos();
}

async function reativar(p) {
  const res = await apiFetch(`/api/produtos/${p.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ativo: true }),
  });
  if (!res.ok) return mostrar('Erro ao reativar o produto.', true);
  mostrar(`"${p.nome}" foi reativado.`);
  carregarProdutos();
}

async function excluir(p) {
  if (!confirm(`Excluir "${p.nome}"?`)) return;

  const res = await apiFetch(`/api/produtos/${p.id}`, { method: 'DELETE' });
  const corpo = await res.json().catch(() => ({}));

  if (res.status === 409 && corpo.code === 'PRODUTO_COM_VENDAS') {
    if (confirm(corpo.error)) await inativar(p);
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
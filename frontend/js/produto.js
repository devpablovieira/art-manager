async function carregarProduto() {
  const id = new URLSearchParams(window.location.search).get('id');
  const mensagem = document.getElementById('mensagemProduto');

  try {
    const res = await fetch(`${API}/api/vitrine/${encodeURIComponent(id)}`);
    if (!res.ok) throw new Error();
    const p = await res.json();

    document.title = `${p.nome} | Artmanager`;
    document.getElementById('produtoNome').textContent = p.nome;
    document.getElementById('produtoDescricao').textContent = p.descricao || '';

    const galeria = document.getElementById('produtoImagens');
    const imagens = Array.isArray(p.imagens) && p.imagens.length > 0 ? p.imagens : [null];
    imagens.forEach((src) => {
      const img = document.createElement('img');
      img.src = urlImagem(src);
      img.alt = p.nome;
      galeria.appendChild(img);
    });

    if (p.link_whatsapp) {
      const botao = document.getElementById('botaoWhatsapp');
      botao.href = p.link_whatsapp;
      botao.hidden = false;
    }
  } catch {
    mensagem.textContent = 'Produto não encontrado.';
    mensagem.hidden = false;
  }
}

carregarProduto();

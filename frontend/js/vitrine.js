async function carregarVitrine() {
  const lista = document.getElementById('listaProdutos');
  const mensagem = document.getElementById('mensagemVitrine');

  try {
    const res = await fetch(`${API}/api/vitrine`);
    if (!res.ok) throw new Error();
    const { produtos } = await res.json();

    if (produtos.length === 0) {
      mensagem.textContent = 'Nenhum produto disponível no momento.';
      mensagem.hidden = false;
      return;
    }

    for (let i = 0; i < produtos.length; i += 5) {
      const linha = document.createElement('div');
      linha.className = 'linhaProdutos';

      produtos.slice(i, i + 5).forEach((p) => {
        const card = document.createElement('div');
        card.className = 'produto';
        card.style.cursor = 'pointer';
        card.addEventListener('click', () => {
          window.location.href = `./produto.html?id=${p.id}`;
        });

        const img = document.createElement('img');
        img.src = urlImagem(p.imagens?.[0]);
        img.alt = p.nome;

        card.appendChild(img);
        linha.appendChild(card);
      });

      lista.appendChild(linha);
    }
  } catch {
    mensagem.textContent = 'Não foi possível carregar os produtos.';
    mensagem.hidden = false;
  }
}

carregarVitrine();
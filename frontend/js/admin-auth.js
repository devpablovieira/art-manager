function criarNavegacaoAdmin(admin) {
  const nav = document.createElement('nav');
  nav.className = 'navbar navbarAdmin';

  const marca = document.createElement('a');
  marca.className = 'marcaAdmin';
  marca.href = '/';
  marca.textContent = 'ArtManager';
  nav.appendChild(marca);

  const links = document.createElement('div');
  links.className = 'linksAdmin';
  [
    ['Materiais', '/materiais.html'],
    ['Produtos', '/produtos.html'],
    ['Vendas', '/vendas.html'],
  ].forEach(([texto, href]) => {
    const link = document.createElement('a');
    link.href = href;
    link.textContent = texto;
    links.appendChild(link);
  });
  nav.appendChild(links);

  const sessao = document.createElement('div');
  sessao.className = 'sessaoAdmin';
  const nome = document.createElement('span');
  nome.textContent = admin.nome;

  const sair = document.createElement('button');
  sair.type = 'button';
  sair.textContent = 'Sair';
  sair.addEventListener('click', () => {
    localStorage.removeItem('token');
    window.location.replace('/login.html');
  });

  sessao.append(nome, sair);
  nav.appendChild(sessao);
  document.body.prepend(nav);
}

async function protegerPaginaAdmin() {
  const token = localStorage.getItem('token');
  if (!token) {
    window.location.replace('/login.html');
    return;
  }

  try {
    const resposta = await fetch(`${API}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!resposta.ok) throw new Error('Sessão inválida.');

    const admin = await resposta.json();
    criarNavegacaoAdmin(admin);
    document.body.hidden = false;
  } catch {
    localStorage.removeItem('token');
    window.location.replace('/login.html');
  }
}

protegerPaginaAdmin();

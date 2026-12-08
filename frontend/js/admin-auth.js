function criarNavegacaoAdmin(admin) {
  const cabecalho = document.createElement('header');
  cabecalho.className = 'navbarAdmin';

  const barra = document.createElement('div');
  barra.className = 'navbar adminBarraUnica';

  const marca = document.createElement('a');
  marca.className = 'marcaSite';
  marca.href = '/';
  marca.textContent = 'Artmanager';

  const sair = document.createElement('button');
  sair.className = 'sessaoAdmin';
  sair.type = 'button';
  sair.textContent = 'Sair';
  sair.addEventListener('click', () => {
    localStorage.removeItem('token');
    window.location.replace('/login.html');
  });
  const boasVindas = document.createElement('p');
  boasVindas.className = 'boasVindasAdmin';
  boasVindas.textContent = `Bem-vindo(a), ${admin.nome}`;

  const links = document.createElement('nav');
  links.className = 'linksAdmin';
  [
    ['Gerenciar Produtos', '/produtos.html'],
    ['Gerenciar Materiais', '/materiais.html'],
    ['Gerenciar Vendas', '/vendas.html'],
  ].forEach(([texto, href]) => {
    const link = document.createElement('a');
    link.href = href;
    link.textContent = texto;
    links.appendChild(link);
  });

  barra.append(marca, boasVindas, links, sair);
  cabecalho.appendChild(barra);
  document.body.prepend(cabecalho);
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

const API = window.location.origin;

function urlImagem(imagem) {
  if (!imagem) return './assets/imagemDefault.png';
  if (/^(https?:)?\/\//.test(imagem)) return imagem;
  if (imagem.startsWith('/')) return API + imagem;
  return `${API}/uploads/${imagem}`;
}

async function apiFetch(path, options = {}) {
  const token = localStorage.getItem('token');
  const headers = { ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;

  const resposta = await fetch(`${API}${path}`, { ...options, headers });
  if (resposta.status === 401 && path !== '/api/auth/login') {
    localStorage.removeItem('token');
    if (!window.location.pathname.endsWith('/login.html')) {
      window.location.replace('/login.html');
    }
  }
  return resposta;
}

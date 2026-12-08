const API = 'http://localhost:3000';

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
  return fetch(`${API}${path}`, { ...options, headers });
}
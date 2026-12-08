const API = 'http://localhost:3000';

function urlImagem(imagem) {
  if (!imagem) return './assets/imagemDefault.png';
  if (/^(https?:)?\/\//.test(imagem)) return imagem;
  if (imagem.startsWith('/')) return API + imagem;
  return `${API}/uploads/${imagem}`;
}
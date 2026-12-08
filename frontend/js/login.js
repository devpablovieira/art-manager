const formLogin = document.getElementById('formLogin');
const mensagemLogin = document.getElementById('mensagemLogin');

function mostrarErroLogin(texto) {
  mensagemLogin.textContent = texto;
  mensagemLogin.hidden = false;
}

formLogin.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  mensagemLogin.hidden = true;

  const dados = new FormData(formLogin);
  const usuario = String(dados.get('usuario') || '').trim();
  const senha = String(dados.get('senha') || '');

  try {
    const resposta = await fetch(`${API}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ usuario, senha }),
    });
    const corpo = await resposta.json().catch(() => ({}));

    if (!resposta.ok) {
      mostrarErroLogin(corpo.error || 'Não foi possível entrar. Confira os dados e tente novamente.');
      return;
    }

    localStorage.setItem('token', corpo.token);
    window.location.replace('/produtos.html');
  } catch {
    mostrarErroLogin('Não foi possível conectar ao sistema. Verifique se o servidor está aberto.');
  }
});

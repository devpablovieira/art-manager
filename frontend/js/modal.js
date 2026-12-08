let numeroModal = 0;

function confirmarModal({
  titulo = 'Aviso!',
  mensagem,
  confirmar = 'Confirmar',
  cancelar = 'Cancelar',
} = {}) {
  return new Promise((resolve) => {
    const dialog = document.createElement('dialog');
    numeroModal += 1;
    const idModal = `confirmacao-${numeroModal}`;
    dialog.className = 'modalFigma';
    dialog.setAttribute('role', 'alertdialog');
    dialog.setAttribute('aria-labelledby', `${idModal}-titulo`);
    dialog.setAttribute('aria-describedby', `${idModal}-texto`);

    const heading = document.createElement('h2');
    heading.id = `${idModal}-titulo`;
    heading.textContent = titulo;

    const texto = document.createElement('p');
    texto.id = `${idModal}-texto`;
    texto.textContent = mensagem || '';

    const acoes = document.createElement('div');
    acoes.className = 'botoesModal';

    const botaoCancelar = document.createElement('button');
    botaoCancelar.type = 'button';
    botaoCancelar.textContent = cancelar;

    const botaoConfirmar = document.createElement('button');
    botaoConfirmar.type = 'button';
    botaoConfirmar.textContent = confirmar;

    let encerrado = false;
    const elementoAnterior = document.activeElement;
    const finalizar = (resultado) => {
      if (encerrado) return;
      encerrado = true;
      if (dialog.open) dialog.close();
      dialog.remove();
      if (elementoAnterior instanceof HTMLElement) elementoAnterior.focus();
      resolve(resultado);
    };

    botaoCancelar.addEventListener('click', () => finalizar(false));
    botaoConfirmar.addEventListener('click', () => finalizar(true));
    dialog.addEventListener('cancel', (evento) => {
      evento.preventDefault();
      finalizar(false);
    });
    dialog.addEventListener('click', (evento) => {
      if (evento.target === dialog) finalizar(false);
    });

    acoes.append(botaoCancelar, botaoConfirmar);
    dialog.append(heading, texto, acoes);
    document.body.appendChild(dialog);
    dialog.showModal();
    botaoCancelar.focus();
  });
}

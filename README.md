# ArtManager

Sistema local para gestão de materiais e produtos artesanais, com ficha técnica, vitrine pública e contato por WhatsApp. O sistema não processa pagamentos nem gerencia entregas.

## Executar localmente

### Requisitos

- Node.js e npm
- Docker Desktop com Docker Compose

### Primeira configuração

1. Copie `backend/.env.example` para `backend/.env`. Se esse arquivo já existir, preserve-o e confira se contém as variáveis listadas no exemplo.
2. Em `backend/.env`, defina o usuário e a senha da administradora e troque `JWT_SECRET` por um valor privado.
3. Na pasta raiz do projeto, inicie o banco:

   ```powershell
   docker compose up -d db
   ```

   Em um volume novo, o Docker cria as tabelas automaticamente. Se o volume já existia e ainda não tem tabelas, aplique o esquema uma vez:

   ```powershell
   Get-Content -Raw backend/db/schema.sql | docker compose exec -T db psql -U postgres -d art_manager
   ```

4. Instale as dependências e inicie o servidor:

   ```powershell
   Set-Location backend
   npm install
   npm run dev
   ```

5. Abra `http://127.0.0.1:3000/` para a vitrine ou `http://127.0.0.1:3000/login.html` para entrar no painel.

O primeiro início cria a administradora usando `ADMIN_USER`, `ADMIN_PASSWORD`, `ADMIN_NOME` e `ADMIN_WHATSAPP` do arquivo `backend/.env`. Se o usuário já existir no banco, a senha não é redefinida automaticamente.

## Acesso e dados

- O servidor e a porta do banco ficam acessíveis somente pela própria máquina.
- A vitrine e as rotas `/api/vitrine` são públicas. Materiais, produtos e vendas exigem login.
- As imagens enviadas ficam em `backend/uploads` e os dados do banco permanecem no volume Docker `db_data`.
- Para encerrar, pare o servidor com `Ctrl+C` e execute `docker compose down` na pasta raiz. Isso mantém os dados salvos.

## Projeto

Desenvolvido para a disciplina de Modelagem de Sistemas da Universidade Federal de Juiz de Fora.

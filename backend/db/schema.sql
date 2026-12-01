CREATE TABLE IF NOT EXISTS administradores (
  id               INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nome             VARCHAR(150) NOT NULL,
  usuario          VARCHAR(80)  NOT NULL UNIQUE,
  senha_hash       VARCHAR(255) NOT NULL,
  numero_whatsapp  VARCHAR(20)
);

CREATE TABLE IF NOT EXISTS produtos (
  id         INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nome       VARCHAR(150) NOT NULL,
  descricao  TEXT,
  tipo       VARCHAR(80),
  imagens    TEXT[] NOT NULL DEFAULT '{}',
  ativo      BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS materiais (
  id              INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nome            VARCHAR(150) NOT NULL,
  quantidade      NUMERIC(12,3) NOT NULL DEFAULT 0,
  unidade_medida  VARCHAR(20) NOT NULL,
  estoque_minimo  NUMERIC(12,3) NOT NULL DEFAULT 0,
  ativo           BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS itens_ficha_tecnica (
  id                      INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  produto_id              INT NOT NULL REFERENCES produtos(id) ON DELETE CASCADE,
  material_id             INT NOT NULL REFERENCES materiais(id) ON DELETE RESTRICT,
  quantidade_por_unidade  NUMERIC(12,3) NOT NULL CHECK (quantidade_por_unidade > 0),
  UNIQUE (produto_id, material_id)
);

CREATE TABLE IF NOT EXISTS vendas (
  id          INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  produto_id  INT NOT NULL REFERENCES produtos(id) ON DELETE RESTRICT,
  quantidade  INT NOT NULL CHECK (quantidade > 0),
  valor       NUMERIC(12,2) NOT NULL CHECK (valor >= 0),
  data        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
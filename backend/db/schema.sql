-- =====================================================================
-- schema.sql  ·  PostgreSQL 13+
-- Tablas: roles, users, user_identities  +  datos semilla (roles y admin)
--
-- ADMINISTRADOR INICIAL
--   usuario:    admin
--   contraseña: ChangeMe!2026   (temporal)
--   must_change_password = TRUE: la API obliga a cambiarla en el primer
--   acceso. Cambia también el email 'admin@example.com' por el real.
-- =====================================================================
BEGIN;

CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ---------------------------------------------------------------------
-- roles
-- ---------------------------------------------------------------------
CREATE TABLE roles (
  id           SMALLINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code         VARCHAR(50)  NOT NULL,
  name         VARCHAR(100) NOT NULL,
  description  TEXT,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
  CONSTRAINT roles_code_format CHECK (code ~ '^[A-Z][A-Z0-9_]*$')
);
CREATE UNIQUE INDEX roles_code_uq ON roles (code);

-- ---------------------------------------------------------------------
-- users   (password_hash NULL = usuario que solo entra por SSO)
-- ---------------------------------------------------------------------
CREATE TABLE users (
  id                    BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  username              VARCHAR(320) NOT NULL,
  email                 VARCHAR(320) NOT NULL,
  display_name          VARCHAR(200),
  password_hash         TEXT,
  must_change_password  BOOLEAN      NOT NULL DEFAULT FALSE,
  role_id               SMALLINT     NOT NULL REFERENCES roles (id) ON DELETE RESTRICT,
  is_active             BOOLEAN      NOT NULL DEFAULT TRUE,
  last_login_at         TIMESTAMPTZ,
  created_at            TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX users_username_uq ON users (lower(username));
CREATE UNIQUE INDEX users_email_uq    ON users (lower(email));
CREATE INDEX users_role_id_idx        ON users (role_id);

CREATE TRIGGER users_set_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------------
-- user_identities  (identidades externas: Entra, Google, ...)
-- Clave de búsqueda en el login: (provider, tenant_id, subject_id)
-- Entra: tenant_id = claim "tid", subject_id = claim "oid"
-- ---------------------------------------------------------------------
CREATE TABLE user_identities (
  id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id         BIGINT       NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  provider        VARCHAR(50)  NOT NULL,
  tenant_id       VARCHAR(100) NOT NULL DEFAULT '',
  subject_id      VARCHAR(200) NOT NULL,
  email_snapshot  VARCHAR(320),
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
  last_login_at   TIMESTAMPTZ,
  CONSTRAINT user_identities_provider_format CHECK (provider ~ '^[a-z0-9_-]+$'),
  CONSTRAINT user_identities_external_uq UNIQUE (provider, tenant_id, subject_id)
);
CREATE INDEX user_identities_user_id_idx ON user_identities (user_id);

-- ---------------------------------------------------------------------
-- Datos semilla
-- ---------------------------------------------------------------------
INSERT INTO roles (code, name, description) VALUES
  ('ADMIN', 'Administrador', 'Acceso total: gestión de usuarios, roles e identidades'),
  ('USER',  'Usuario',       'Acceso estándar (rol por defecto en la provisión JIT)');

-- Hash scrypt (N=2^15, r=8, p=3) de la contraseña temporal 'ChangeMe!2026'
INSERT INTO users (username, email, display_name, password_hash, must_change_password, role_id)
SELECT 'admin', 'admin@example.com', 'Administrador',
       'scrypt$32768$8$3$LOySpvGw+iI5e+PeUgokvQ==$/+FpOMRlWkjV5NDJ5kziS8Q1atMbUD6RNQjNQVioR9Y=',
       TRUE, r.id
FROM roles r WHERE r.code = 'ADMIN';

COMMIT;
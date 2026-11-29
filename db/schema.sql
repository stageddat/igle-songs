-- esquema de la base de datos; idempotente, se aplica al arrancar la app y al importar

CREATE TABLE IF NOT EXISTS songs (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name        text        NOT NULL UNIQUE,
  -- urls públicas de las diapositivas en r2, en orden
  links       text[]      NOT NULL,
  upload_date timestamptz,
  created_at  timestamptz NOT NULL DEFAULT now()
);

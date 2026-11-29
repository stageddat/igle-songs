# igle-songs

Web para gestionar las letras de canciones de la iglesia: convierte presentaciones PowerPoint en imágenes, las guarda en Cloudflare R2 y permite buscarlas y copiarlas.

## Variables de entorno

Crea un archivo `.env` en la raíz:

```env
MASTER_PASSWORD=...
R2_ENDPOINT=...
R2_ACCESS_KEY_ID=...
R2_SECRET_ACCESS_KEY=...
R2_BUCKET_NAME=...
R2_PUBLIC_URL=https://iglesia-storage.stageddat.dev
DATABASE_URL=postgres://igle:...@postgres:5432/igle
```

## Base de datos

Las canciones están en PostgreSQL, en la tabla `songs` (`db/schema.sql`). La app aplica el esquema al arrancar, así que no hace falta crear las tablas a mano: solo la base de datos y el usuario.

En el servidor se usa el Postgres compartido: el contenedor se une a la red Docker externa `postgres` y se conecta a `postgres:5432`.

### Importar desde el antiguo `songs.json`

Antes las canciones vivían en `data/songs.json`. Para pasarlas a Postgres:

```bash
# en el servidor, con la app ya levantada
docker compose exec igle node scripts/import-songs.mjs data/songs.json

# en local
DATABASE_URL=postgres://igle:igle@localhost:5433/igle node scripts/import-songs.mjs
```

El script no pisa nada: salta las canciones que ya existen, así que se puede repetir sin problema.

## Despliegue con Docker

La imagen ya incluye LibreOffice, poppler y las fuentes chinas necesarias para convertir las diapositivas.

```bash
# la app corre como usuario 1000 dentro del contenedor
sudo chown -R 1000:1000 data

docker compose up -d --build
```

La web queda en `http://localhost:9999`. La carpeta `data/` (archivos en proceso) se monta como volumen, así que no se pierde al reconstruir el contenedor.

Comandos útiles:

```bash
docker compose logs -f              # ver logs
docker compose up -d --build        # actualizar tras un git pull
docker compose down                 # parar
```

### Migrar desde PM2

```bash
pm2 delete igle && pm2 save
cd /srv/igle && git pull
sudo chown -R 1000:1000 data
docker compose up -d --build
```

## Desarrollo

Requiere Node 22, pnpm 10, Docker, LibreOffice (`soffice`) y poppler (`pdftoppm`).

```bash
docker compose -f compose.dev.yml up -d   # postgres local en localhost:5433
# en .env: DATABASE_URL=postgres://igle:igle@localhost:5433/igle
pnpm install
pnpm dev
pnpm lint
```

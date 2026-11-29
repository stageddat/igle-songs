// importa a postgres las canciones del antiguo data/songs.json
// uso: DATABASE_URL=... node scripts/import-songs.mjs [ruta/a/songs.json]
// no pisa nada: las canciones que ya están en la tabla se saltan, así que se puede repetir

import fs from "node:fs/promises";
import path from "node:path";
import pg from "pg";

const file = process.argv[2] ?? "data/songs.json";
const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DATABASE_URL must be set");
  process.exit(1);
}

const data = JSON.parse(await fs.readFile(file, "utf-8"));
const songs = Object.entries(data?.songs ?? {});
for (const [name, song] of songs) {
  if (!Array.isArray(song?.links) || !song.links.every((link) => typeof link === "string")) {
    console.error(`invalid entry for "${name}", nothing imported`);
    process.exit(1);
  }
}

const client = new pg.Client({ connectionString });
await client.connect();

try {
  await client.query(await fs.readFile(path.join(import.meta.dirname, "../db/schema.sql"), "utf-8"));

  await client.query("BEGIN");
  let inserted = 0;
  for (const [name, song] of songs) {
    const { rowCount } = await client.query(
      `INSERT INTO songs (name, links, upload_date) VALUES ($1, $2, $3)
       ON CONFLICT (name) DO NOTHING`,
      [name, song.links, song.uploadDate ?? null]
    );
    inserted += rowCount;
  }
  await client.query("COMMIT");

  const { rows } = await client.query("SELECT count(*)::int AS total FROM songs");
  console.log(
    `read ${songs.length} songs from ${file}: ${inserted} imported, ` +
      `${songs.length - inserted} already there, ${rows[0].total} in the table`
  );
} catch (error) {
  await client.query("ROLLBACK").catch(() => {});
  console.error("import failed, nothing was imported:", error);
  process.exitCode = 1;
} finally {
  await client.end();
}

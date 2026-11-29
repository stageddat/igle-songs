// canciones en postgres (tabla songs, ver db/schema.sql)
import { getDb } from "@/modules/db/postgres";

const UNIQUE_VIOLATION = "23505";

export class SongExistsError extends Error {
  constructor(name: string) {
    super(`song "${name}" already exists`);
    this.name = "SongExistsError";
  }
}

export async function listSongNames(): Promise<string[]> {
  const db = await getDb();
  const { rows } = await db.query<{ name: string }>("SELECT name FROM songs");
  return rows.map((row) => row.name);
}

export async function getSongLinks(name: string): Promise<string[] | null> {
  const db = await getDb();
  const { rows } = await db.query<{ links: string[] }>(
    "SELECT links FROM songs WHERE name = $1",
    [name]
  );
  return rows[0]?.links ?? null;
}

// "nombre", y si ya existe "nombre-2", "nombre-3"...
export async function findFreeSongName(base: string): Promise<string> {
  const db = await getDb();
  const { rows } = await db.query<{ name: string }>(
    "SELECT name FROM songs WHERE name = $1 OR starts_with(name, $1 || '-')",
    [base]
  );
  const taken = new Set(rows.map((row) => row.name));

  let name = base;
  for (let counter = 2; taken.has(name); counter++) {
    name = `${base}-${counter}`;
  }
  return name;
}

// el nombre es único en la tabla: si otra subida lo ha cogido mientras tanto, falla en vez de pisarla
export async function addSong(name: string, links: string[]): Promise<void> {
  const db = await getDb();
  try {
    await db.query("INSERT INTO songs (name, links, upload_date) VALUES ($1, $2, now())", [
      name,
      links,
    ]);
  } catch (error) {
    if ((error as { code?: string }).code === UNIQUE_VIOLATION) {
      throw new SongExistsError(name);
    }
    throw error;
  }
}

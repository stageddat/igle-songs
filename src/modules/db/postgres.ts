import fs from "node:fs/promises";
import path from "node:path";
import { Pool } from "pg";

// pool compartido en globalThis para que el hot reload de next no abra conexiones de más
const state = globalThis as typeof globalThis & {
  __pgPool?: Pool;
  __pgSchema?: Promise<void>;
};

function getPool() {
  if (!state.__pgPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL must be set");
    }
    state.__pgPool = new Pool({ connectionString, max: 5 });
    state.__pgPool.on("error", (error) => console.error("postgres pool error:", error));
  }
  return state.__pgPool;
}

async function applySchema(pool: Pool) {
  const schema = await fs.readFile(path.join(process.cwd(), "db/schema.sql"), "utf-8");
  await pool.query(schema);
}

// el esquema se aplica una vez por proceso; si falla se reintenta en la siguiente petición
export async function getDb(): Promise<Pool> {
  const pool = getPool();
  state.__pgSchema ??= applySchema(pool).catch((error) => {
    state.__pgSchema = undefined;
    throw error;
  });
  await state.__pgSchema;
  return pool;
}

import { Pool } from "pg";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL belum dikonfigurasi");
}

const pool =
  globalThis.pgPool ||
  new Pool({
    connectionString,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  });

// Simpan pool secara global
if (process.env.NODE_ENV !== "production") {
  globalThis.pgPool = pool;
}

export default pool;

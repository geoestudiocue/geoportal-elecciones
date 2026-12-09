import "server-only";
import { Pool } from "pg";

const globalParaPg = globalThis as unknown as { __poolElecciones?: Pool };

export const pool =
  globalParaPg.__poolElecciones ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 3,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 15_000,
    ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : undefined,
  });

if (process.env.NODE_ENV !== "production") {
  globalParaPg.__poolElecciones = pool;
}

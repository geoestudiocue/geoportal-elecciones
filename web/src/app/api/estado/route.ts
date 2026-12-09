import { pool } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { rows } = await pool.query(`
      SELECT
        (SELECT count(*)::int FROM cantones) AS cantones,
        (SELECT count(*)::int FROM provincias) AS provincias,
        (SELECT max(actualizado_en) FROM cantones) AS actualizado_en
    `);
    return Response.json(rows[0]);
  } catch (error) {
    console.error("Error en /api/estado", error);
    return Response.json({ error: "Sin conexión a la base" }, { status: 500 });
  }
}

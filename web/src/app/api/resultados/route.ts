import { pool } from "@/lib/db";

export const dynamic = "force-dynamic";

const DIGNIDADES = new Set(["ALCALDE", "PREFECTO Y VICEPREFECTO"]);

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const dignidad = searchParams.get("dignidad") ?? "";
  const id = searchParams.get("id") ?? "";

  if (!DIGNIDADES.has(dignidad) || !/^(CAN|PRO)-\d+$/.test(id)) {
    return Response.json({ error: "Parámetros inválidos" }, { status: 400 });
  }

  const nivel = dignidad === "ALCALDE" ? "CANTON" : "PROVINCIA";

  try {
    const { rows } = await pool.query(
      `SELECT puesto, candidato, organizacion, votos, porcentaje::float8 AS porcentaje
       FROM resultados
       WHERE dignidad = $1 AND id = $2 AND nivel = $3
       ORDER BY puesto`,
      [dignidad, id, nivel],
    );
    return Response.json(rows);
  } catch (error) {
    console.error("Error al entregar candidatos", error);
    return Response.json({ error: "No se pudo leer el detalle" }, { status: 500 });
  }
}

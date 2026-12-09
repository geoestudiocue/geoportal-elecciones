import { pool } from "@/lib/db";

export const dynamic = "force-dynamic";

const VISTAS: Record<string, string> = {
  cantones: "vw_cantones_mapa",
  provincias: "vw_provincias_mapa",
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ capa: string }> },
) {
  const { capa } = await params;
  const vista = VISTAS[capa];
  if (!vista) {
    return Response.json({ error: "Capa no encontrada" }, { status: 404 });
  }

  try {
    const { rows } = await pool.query(`
      SELECT jsonb_build_object(
        'type', 'Feature',
        'geometry', extensions.ST_AsGeoJSON(
          extensions.ST_SimplifyPreserveTopology(geom, 0.002)
        )::jsonb,
        'properties', to_jsonb(v) - 'geom'
      ) AS feature
      FROM ${vista} v
      WHERE geom IS NOT NULL
    `);

    return Response.json({
      type: "FeatureCollection",
      features: rows.map((fila) => fila.feature),
    });
  } catch (error) {
    console.error("Error al entregar la capa", capa, error);
    return Response.json({ error: "No se pudo leer la capa" }, { status: 500 });
  }
}

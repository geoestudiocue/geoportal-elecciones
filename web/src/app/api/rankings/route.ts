import { pool } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [alcaldes, prefectos, organizaciones, nacional] = await Promise.all([
      pool.query(`
        SELECT id, territorio, provincia, candidato_1, organizacion_1,
               votos_1::int AS votos_1, porc_1::float8 AS porc_1,
               candidato_2, organizacion_2, porc_2::float8 AS porc_2,
               margen::float8 AS margen, participacion::float8 AS participacion,
               electores::bigint::int AS electores, actas_pendientes::int AS actas_pendientes
        FROM vw_ranking_alcaldes
      `),
      pool.query(`
        SELECT id, territorio, candidato_1, organizacion_1,
               votos_1::int AS votos_1, porc_1::float8 AS porc_1,
               candidato_2, organizacion_2, porc_2::float8 AS porc_2,
               margen::float8 AS margen, participacion::float8 AS participacion,
               electores::bigint::int AS electores, actas_pendientes::int AS actas_pendientes
        FROM vw_ranking_prefectos
      `),
      pool.query(`
        SELECT organizacion, alcaldias, prefecturas,
               votos_alcalde::int AS votos_alcalde,
               votos_prefecto::int AS votos_prefecto,
               votos_totales::bigint::int AS votos_totales
        FROM vw_organizaciones
      `),
      pool.query(`
        SELECT dignidad, territorios, electores::bigint::int AS electores,
               sufragantes::bigint::int AS sufragantes,
               votos_validos::bigint::int AS votos_validos,
               nulos::bigint::int AS nulos, blancos::bigint::int AS blancos,
               participacion::float8 AS participacion
        FROM vw_resumen_nacional
      `),
    ]);

    return Response.json({
      alcaldes: alcaldes.rows,
      prefectos: prefectos.rows,
      organizaciones: organizaciones.rows,
      nacional: nacional.rows,
    });
  } catch (error) {
    console.error("Error al entregar rankings", error);
    return Response.json({ error: "No se pudieron leer los rankings" }, { status: 500 });
  }
}

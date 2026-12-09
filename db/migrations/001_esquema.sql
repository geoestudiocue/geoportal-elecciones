-- 001_esquema.sql
-- Esquema base del geoportal de elecciones seccionales 2026.
-- Ejecutable más de una vez.

SET search_path = public, extensions;

CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS postgis WITH SCHEMA extensions;

CREATE TABLE IF NOT EXISTS schema_migraciones (
    version     text PRIMARY KEY,
    aplicada_en timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS provincias (
    id             text PRIMARY KEY,
    codpro         integer,
    provincia      text NOT NULL,
    geom           geometry(MultiPolygon, 4326) NOT NULL,
    publicado      boolean NOT NULL DEFAULT true,
    actualizado_en timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS cantones (
    id             text PRIMARY KEY,
    codpro         integer,
    provincia      text NOT NULL,
    codcan         integer,
    canton         text NOT NULL,
    geom           geometry(MultiPolygon, 4326) NOT NULL,
    publicado      boolean NOT NULL DEFAULT true,
    actualizado_en timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS parroquias (
    id             text PRIMARY KEY,
    codpro         integer,
    provincia      text NOT NULL,
    codcan         integer,
    canton         text NOT NULL,
    codpar         integer,
    parroquia      text NOT NULL,
    tipo           text,
    geom           geometry(MultiPolygon, 4326) NOT NULL,
    publicado      boolean NOT NULL DEFAULT true,
    actualizado_en timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS resultados (
    cod_dignidad  integer NOT NULL,
    dignidad      text NOT NULL,
    nivel         text NOT NULL,
    id            text NOT NULL,
    territorio    text NOT NULL,
    puesto        integer NOT NULL,
    candidato     text NOT NULL,
    organizacion  text NOT NULL,
    listas        bigint,
    votos         integer NOT NULL,
    porcentaje    numeric(8, 2),
    PRIMARY KEY (id, dignidad, puesto)
);

CREATE TABLE IF NOT EXISTS territorios (
    cod_dignidad      integer,
    dignidad          text NOT NULL,
    nivel             text NOT NULL,
    id                text NOT NULL,
    territorio        text NOT NULL,
    provincia         text,
    canton            text,
    candidato_1       text,
    organizacion_1    text,
    votos_1           bigint,
    porc_1            numeric(8, 2),
    candidato_2       text,
    organizacion_2    text,
    votos_2           double precision,
    porc_2            numeric(8, 2),
    n_opciones        integer,
    votos_validos     bigint,
    nulos             double precision,
    blancos           double precision,
    sufragantes       double precision,
    electores         double precision,
    participacion     double precision,
    actas_validas     integer,
    actas_novedad     integer,
    actas_pendientes  integer,
    corte_cne         text,
    PRIMARY KEY (id, dignidad)
);

CREATE INDEX IF NOT EXISTS idx_provincias_geom ON provincias USING gist (geom);
CREATE INDEX IF NOT EXISTS idx_cantones_geom ON cantones USING gist (geom);
CREATE INDEX IF NOT EXISTS idx_parroquias_geom ON parroquias USING gist (geom);
CREATE INDEX IF NOT EXISTS idx_resultados_dignidad_id ON resultados (dignidad, id);
CREATE INDEX IF NOT EXISTS idx_resultados_org ON resultados (organizacion);
CREATE INDEX IF NOT EXISTS idx_territorios_dignidad_nivel ON territorios (dignidad, nivel);

-- Marca de actualización para QGIS.
CREATE OR REPLACE FUNCTION marcar_actualizacion() RETURNS trigger AS $$
BEGIN
    NEW.actualizado_en := now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_provincias_actualiza ON provincias;
CREATE TRIGGER trg_provincias_actualiza BEFORE UPDATE ON provincias
FOR EACH ROW EXECUTE FUNCTION marcar_actualizacion();

DROP TRIGGER IF EXISTS trg_cantones_actualiza ON cantones;
CREATE TRIGGER trg_cantones_actualiza BEFORE UPDATE ON cantones
FOR EACH ROW EXECUTE FUNCTION marcar_actualizacion();

DROP TRIGGER IF EXISTS trg_parroquias_actualiza ON parroquias;
CREATE TRIGGER trg_parroquias_actualiza BEFORE UPDATE ON parroquias
FOR EACH ROW EXECUTE FUNCTION marcar_actualizacion();

-- Capa de cantones con los indicadores de alcalde ya resueltos.
CREATE OR REPLACE VIEW vw_cantones_mapa AS
SELECT
    c.id,
    c.codpro,
    c.provincia,
    c.canton,
    t.candidato_1,
    t.organizacion_1,
    t.votos_1,
    t.porc_1,
    t.candidato_2,
    t.organizacion_2,
    t.votos_2,
    t.porc_2,
    t.n_opciones,
    t.votos_validos,
    t.electores,
    t.sufragantes,
    t.participacion,
    round((t.porc_1 - t.porc_2)::numeric, 2) AS margen,
    round((t.nulos / NULLIF(t.sufragantes, 0) * 100)::numeric, 2) AS pct_nulo,
    round((t.blancos / NULLIF(t.sufragantes, 0) * 100)::numeric, 2) AS pct_blanco,
    t.actas_validas,
    t.actas_pendientes,
    round((t.actas_pendientes / NULLIF(t.actas_validas + t.actas_pendientes, 0) * 100)::numeric, 2) AS pct_pendientes,
    c.geom
FROM cantones c
LEFT JOIN territorios t
    ON t.id = c.id AND t.dignidad = 'ALCALDE';

-- Capa de provincias con los indicadores de prefecto.
CREATE OR REPLACE VIEW vw_provincias_mapa AS
SELECT
    p.id,
    p.codpro,
    p.provincia,
    t.candidato_1,
    t.organizacion_1,
    t.votos_1,
    t.porc_1,
    t.candidato_2,
    t.organizacion_2,
    t.votos_2,
    t.porc_2,
    t.n_opciones,
    t.votos_validos,
    t.electores,
    t.sufragantes,
    t.participacion,
    round((t.porc_1 - t.porc_2)::numeric, 2) AS margen,
    round((t.nulos / NULLIF(t.sufragantes, 0) * 100)::numeric, 2) AS pct_nulo,
    round((t.blancos / NULLIF(t.sufragantes, 0) * 100)::numeric, 2) AS pct_blanco,
    t.actas_validas,
    t.actas_pendientes,
    round((t.actas_pendientes / NULLIF(t.actas_validas + t.actas_pendientes, 0) * 100)::numeric, 2) AS pct_pendientes,
    p.geom
FROM provincias p
LEFT JOIN territorios t
    ON t.id = p.id
    AND t.dignidad = 'PREFECTO Y VICEPREFECTO'
    AND t.nivel = 'PROVINCIA';

-- Ranking nacional de alcaldes ganadores.
CREATE OR REPLACE VIEW vw_ranking_alcaldes AS
SELECT
    id,
    territorio,
    provincia,
    candidato_1,
    organizacion_1,
    votos_1,
    porc_1,
    candidato_2,
    organizacion_2,
    porc_2,
    round((porc_1 - porc_2)::numeric, 2) AS margen,
    participacion,
    electores,
    actas_pendientes
FROM territorios
WHERE dignidad = 'ALCALDE'
ORDER BY votos_1 DESC;

-- Ranking de prefectos ganadores.
CREATE OR REPLACE VIEW vw_ranking_prefectos AS
SELECT
    id,
    territorio,
    candidato_1,
    organizacion_1,
    votos_1,
    porc_1,
    candidato_2,
    organizacion_2,
    porc_2,
    round((porc_1 - porc_2)::numeric, 2) AS margen,
    participacion,
    electores,
    actas_pendientes
FROM territorios
WHERE dignidad = 'PREFECTO Y VICEPREFECTO'
  AND nivel = 'PROVINCIA'
ORDER BY votos_1 DESC;

-- Alcaldías y prefecturas ganadas por organización, más sus votos totales.
CREATE OR REPLACE VIEW vw_organizaciones AS
WITH votos AS (
    SELECT
        organizacion,
        sum(votos) FILTER (WHERE dignidad = 'ALCALDE') AS votos_alcalde,
        sum(votos) FILTER (WHERE dignidad = 'PREFECTO Y VICEPREFECTO' AND nivel = 'PROVINCIA') AS votos_prefecto
    FROM resultados
    WHERE dignidad IN ('ALCALDE', 'PREFECTO Y VICEPREFECTO')
    GROUP BY organizacion
), alcaldias AS (
    SELECT organizacion_1 AS organizacion, count(*)::integer AS alcaldias
    FROM territorios
    WHERE dignidad = 'ALCALDE'
    GROUP BY organizacion_1
), prefecturas AS (
    SELECT organizacion_1 AS organizacion, count(*)::integer AS prefecturas
    FROM territorios
    WHERE dignidad = 'PREFECTO Y VICEPREFECTO' AND nivel = 'PROVINCIA'
    GROUP BY organizacion_1
)
SELECT
    v.organizacion,
    coalesce(a.alcaldias, 0) AS alcaldias,
    coalesce(p.prefecturas, 0) AS prefecturas,
    coalesce(v.votos_alcalde, 0)::bigint AS votos_alcalde,
    coalesce(v.votos_prefecto, 0)::bigint AS votos_prefecto,
    (coalesce(v.votos_alcalde, 0) + coalesce(v.votos_prefecto, 0))::bigint AS votos_totales
FROM votos v
LEFT JOIN alcaldias a ON a.organizacion = v.organizacion
LEFT JOIN prefecturas p ON p.organizacion = v.organizacion
ORDER BY alcaldias DESC, votos_totales DESC;

-- Totales nacionales para las tarjetas del tablero.
CREATE OR REPLACE VIEW vw_resumen_nacional AS
SELECT
    'ALCALDE'::text AS dignidad,
    count(*)::integer AS territorios,
    sum(electores)::bigint AS electores,
    sum(sufragantes)::bigint AS sufragantes,
    sum(votos_validos)::bigint AS votos_validos,
    sum(nulos)::bigint AS nulos,
    sum(blancos)::bigint AS blancos,
    round((sum(sufragantes) / NULLIF(sum(electores), 0) * 100)::numeric, 2) AS participacion
FROM territorios
WHERE dignidad = 'ALCALDE'
UNION ALL
SELECT
    'PREFECTO'::text,
    count(*)::integer,
    sum(electores)::bigint,
    sum(sufragantes)::bigint,
    sum(votos_validos)::bigint,
    sum(nulos)::bigint,
    sum(blancos)::bigint,
    round((sum(sufragantes) / NULLIF(sum(electores), 0) * 100)::numeric, 2)
FROM territorios
WHERE dignidad = 'PREFECTO Y VICEPREFECTO' AND nivel = 'PROVINCIA';

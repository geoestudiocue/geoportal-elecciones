# Arquitectura

## Visión general

```
GPKG + CSV  ──►  cargar_datos.py  ──►  PostgreSQL/PostGIS (Supabase)
                                              │
                                              ▼
                                   Next.js API Routes (solo lectura)
                                              │
                                              ▼
                                   Dashboard + mapa Leaflet
```

El navegador nunca se conecta a la base. Todas las consultas pasan por rutas API
del servidor de Next.js, que usan `pg` con la cadena `DATABASE_URL`.

## Modelo de datos

### Tablas

| Tabla | Filas | Contenido |
| --- | ---: | --- |
| `provincias` | 24 | Polígonos provinciales (EPSG:4326) |
| `cantones` | 221 | Polígonos cantonales |
| `parroquias` | 1.235 | Polígonos parroquiales |
| `resultados` | 27.690 | Votos por candidato y territorio |
| `territorios` | 2.609 | Agregados por territorio: ganador, participación, actas |

Todas las geometrías se normalizan a `MultiPolygon` en EPSG:4326. Cada tabla
territorial incluye `publicado` y `actualizado_en` (trigger de actualización).

### Vistas

| Vista | Uso |
| --- | --- |
| `vw_cantones_mapa` | Cantones + indicadores de alcalde para el mapa |
| `vw_provincias_mapa` | Provincias + indicadores de prefecto |
| `vw_ranking_alcaldes` | Ranking nacional de alcaldes |
| `vw_ranking_prefectos` | Ranking nacional de prefectos |
| `vw_organizaciones` | Alcaldías, prefecturas y votos por organización |
| `vw_resumen_nacional` | Totales nacionales para las tarjetas |

Los porcentajes derivados (margen, nulos, blancos, actas pendientes) se calculan
en SQL para que el frontend solo formatee valores.

## API

| Ruta | Respuesta |
| --- | --- |
| `GET /api/capas/cantones` | FeatureCollection GeoJSON de cantones |
| `GET /api/capas/provincias` | FeatureCollection GeoJSON de provincias |
| `GET /api/rankings` | Rankings, organizaciones y resumen nacional |
| `GET /api/resultados?dignidad=ALCALDE&id=CAN-260` | Candidaturas de un territorio |
| `GET /api/estado` | Conteos y última actualización |

Las geometrías se simplifican con `ST_SimplifyPreserveTopology(geom, 0.002)` para
reducir el peso de la respuesta sin perder la forma general.

## Frontend

- `src/app/page.tsx`: estado del tablero (dignidad, indicador, organización,
  búsqueda, selección, pestaña activa).
- `src/components/Mapa.tsx`: Leaflet cargado dinámicamente en el cliente, capa
  GeoJSON, popups, leyenda y resaltado por organización.
- `src/components/Detalle.tsx`: ficha del territorio y candidaturas.
- `src/components/Ranking.tsx`: lista ordenada por votos con búsqueda.
- `src/components/Organizaciones.tsx`: barras por organización y filtro del mapa.
- `src/lib/colores.ts`: colores de partidos, escala numérica y formateadores.
- `src/lib/db.ts`: pool de PostgreSQL, marcado como `server-only`.

## Decisiones

1. **Carga idempotente.** El cargador solo llena tablas vacías; `--reload` vacía y
   recarga. Así se evita pisar ediciones manuales de geometrías en QGIS.
2. **Datos derivados en SQL.** Un solo lugar para reglas de cálculo y consistencia
   entre mapa, ranking y tarjetas.
3. **Capa simplificada.** El GeoJSON se simplifica en el servidor; el GPKG original
   conserva la precisión completa.
4. **Colores deterministas.** Las organizaciones sin color de marca reciben un color
   estable derivado de su nombre (`hsl`), para que el mapa de ganadores no quede
   dominado por el gris.
5. **Sin RLS en la API.** El acceso es exclusivamente server-side con el usuario de
   base; no se usa la clave publicable para leer datos.

## Limitaciones conocidas

- `CAN-927` (Sevilla Don Bosco) tiene resultados pero no polígono.
- 6 parroquias rurales nuevas no tienen geometría.
- 38 cantones y 3 provincias del exterior no tienen polígono.
- Nueva Troncal tiene IDs inconsistentes (`PAR-4740` vs `PAR-9997`).
- CPCCS es multirrespuesta; sus porcentajes no son comparables con sufragantes.
- Datos provisionales: 520 actas pendientes en alcaldías.
- Palora presenta votos válidos mayores que sufragantes en el corte analizado.

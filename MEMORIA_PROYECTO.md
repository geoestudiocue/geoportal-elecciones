# Memoria del proyecto · Geoportal Elecciones Seccionales 2026

> **Última actualización:** 2026-12-08
> **Estado:** MVP funcional, probado en local. Repositorio publicado en GitHub
> (privado). Pendiente despliegue en Vercel.
> **Repositorio:** <https://github.com/geoestudiocue/geoportal-elecciones>
> Este archivo se actualiza a medida que avanza el proyecto.

---

## 1. Objetivo

Construir un geoportal básico e interactivo con tablero para visualizar los
resultados preliminares de las elecciones seccionales de Ecuador 2026:

- Alcaldes por cantón.
- Prefectos por provincia.
- Resultados y triunfos por organización política.

Debía probarse primero en local y quedar preparado para subirlo a GitHub más
adelante.

## 2. Alcance acordado

- Mapa coroplético interactivo (cantones y provincias).
- Indicadores: ganador, participación, margen, nulos, blancos y actas pendientes.
- Filtro por organización política.
- Rankings nacionales de alcaldes y prefectos.
- Panel de detalle con todas las candidaturas.
- Tablero con totales nacionales.
- Sin cuentas, permisos ni edición desde el navegador (solo lectura).

## 3. Stack y decisiones técnicas

| Componente | Elección | Motivo |
| --- | --- | --- |
| Frontend | Next.js 16 (App Router) + React 19 + Tailwind 4 | Base moderna, rutas API integradas |
| Mapa | Leaflet + teselas Esri Light Gray | Ligero, sin API key |
| Base de datos | PostgreSQL + PostGIS (Supabase) | Geometrías y agregados en SQL |
| Acceso a datos | `pg` en rutas API, módulo `server-only` | La clave nunca llega al navegador |
| Carga | Python + GeoPandas + psycopg | Insumos GPKG/CSV |
| Despliegue previsto | Vercel + Supabase | Sin servidor propio |

Decisiones importantes:

1. **Carga idempotente.** `cargar_datos.py` solo llena tablas vacías; `--reload`
   vacía y recarga. Así no se pisan ediciones de QGIS.
2. **Indicadores calculados en SQL** mediante vistas, para que mapa, ranking y
   tarjetas usen la misma regla.
3. **GeoJSON simplificado** en el servidor con
   `ST_SimplifyPreserveTopology(geom, 0.002)` (~1,1 MB para cantones).
4. **Colores deterministas.** Las organizaciones sin color de marca reciben un
   color estable derivado de su nombre (HSL), para que el mapa de ganadores no
   quede dominado por el gris.
5. **Sin RLS en la API.** El acceso es exclusivamente del servidor con el usuario
   de base; no se usa la clave publicable para leer datos.

## 4. Estructura del proyecto

```
geoportal-elecciones/
├─ capas/                     # GPKG y CSV (ignorados por Git)
├─ db/migrations/001_esquema.sql
├─ scripts/cargar_datos.py
├─ web/                       # Next.js
│  ├─ src/app/page.tsx        # Tablero
│  ├─ src/app/api/            # Rutas de solo lectura
│  ├─ src/components/         # Mapa, detalle, ranking, organizaciones
│  └─ src/lib/                # DB, tipos, colores, cliente de datos
├─ respaldos/                 # (ignorado)
├─ README.md
├─ ARQUITECTURA.md            # Local, no se publica
└─ MEMORIA_PROYECTO.md        # Este archivo
```

## 5. Base de datos

### Tablas

| Tabla | Filas | Contenido |
| --- | ---: | --- |
| `provincias` | 24 | Polígonos provinciales EPSG:4326 |
| `cantones` | 221 | Polígonos cantonales |
| `parroquias` | 1.235 | Polígonos parroquiales |
| `resultados` | 27.690 | Votos por candidato y territorio |
| `territorios` | 2.609 | Agregados por territorio |

### Vistas

- `vw_cantones_mapa`, `vw_provincias_mapa`: capas del mapa.
- `vw_ranking_alcaldes`, `vw_ranking_prefectos`: rankings.
- `vw_organizaciones`: alcaldías, prefecturas y votos por organización.
- `vw_resumen_nacional`: totales para las tarjetas.

### Rutas API

| Ruta | Uso |
| --- | --- |
| `GET /api/capas/cantones` | GeoJSON de cantones |
| `GET /api/capas/provincias` | GeoJSON de provincias |
| `GET /api/rankings` | Rankings + organizaciones + resumen |
| `GET /api/resultados?dignidad=...&id=...` | Candidaturas de un territorio |
| `GET /api/estado` | Conteos y última actualización |

## 6. Datos y cifras clave

- **Alcalde:** 222 territorios, 13.338.752 electores, 10.660.320 sufragantes
  (79,92 %), 9.109.648 votos válidos, 947.943 nulos (8,89 %), 623.020 blancos
  (5,84 %).
- **Prefecto:** 23 provincias, 13.315.845 electores, 10.458.845 sufragantes
  (78,54 %), 8.156.504 válidos, 1.203.616 nulos, 1.109.476 blancos.
- **ADN:** 24 alcaldías y 7 prefecturas.
- **Cobertura:** 221 de 222 cantones con polígono; 23 provincias con prefectura.
- **Actas pendientes:** 520 en alcaldías al momento del corte.
- **Sin polígono:** Sevilla Don Bosco (`CAN-927`), 6 parroquias rurales nuevas,
  38 cantones y 3 provincias del exterior.
- **Galápagos** no elige prefecto.
- **CPCCS** es multirrespuesta; sus porcentajes no son comparables con
  sufragantes.
- **Nueva Troncal** tiene IDs inconsistentes (`PAR-4740` vs `PAR-9997`).

## 7. Trabajo completado

- [x] Análisis y auditoría de `elecciones_2026.gpkg` y `resultados.csv`.
- [x] Verificación de que el CSV equivale a la tabla `resultados` del GPKG.
- [x] Cálculos nacionales, provinciales y cantonales; ganadores y márgenes.
- [x] Moran's I y LISA de participación y voto nulo (en `Insumos/.../salidas`).
- [x] Informe, mapas y capas enriquecidas en `Insumos/Elecciones/salidas`.
- [x] Proyecto creado en `F:\Cursos\GIS\Geoportales_IA\geoportal-elecciones`.
- [x] Conexión a Supabase/PostGIS verificada.
- [x] Migración `001_esquema.sql` (tablas, índices, triggers, vistas).
- [x] Cargador `scripts/cargar_datos.py` (probado y re-ejecutado sin duplicar).
- [x] API de solo lectura (capas, rankings, resultados, estado).
- [x] Tablero Next.js con mapa, KPIs, filtros, rankings y detalle.
- [x] Ranking con orden configurable (votos, porcentaje, margen, participación) y
      orden explícito en el cliente.
- [x] Organizaciones con orden por votos o triunfos; votos por defecto.
- [x] `npm run build` correcto.
- [x] `npm run lint` correcto (sin errores ni advertencias).
- [x] Pruebas en navegador: 221 cantones / 24 provincias, cambio de dignidad,
      filtros por organización, clic en mapa y detalle de candidaturas.
- [x] Sin errores en consola del navegador.
- [x] `.gitignore`, `.env.example`, `README.md`, `MEMORIA_PROYECTO.md`.
      `ARQUITECTURA.md` se conserva solo en local y está excluido por Git.
- [x] Repositorio Git creado, primer commit y push a GitHub
      (`geoestudiocue/geoportal-elecciones`, rama `main`).

## 8. Cómo ejecutar

Requisitos: Node 20+, Python 3.11+, PostgreSQL/PostGIS.

```powershell
# Dependencias Python
python -m pip install geopandas pyogrio pandas "psycopg[binary]"

# Configuración: copiar .env.example -> .env.supabase (raíz)
#                copiar web/.env.example -> web/.env.local

# Crear tablas y cargar datos
python scripts/cargar_datos.py

# Levantar el sitio
cd web
npm install
npm run dev
```

Abrir <http://localhost:3000>.

Para recargar datos desde cero:

```powershell
python scripts/cargar_datos.py --reload
```

## 9. Seguridad y secretos

- Las credenciales están en `.env.supabase` (raíz) y `web/.env.local`, ambos
  ignorados por Git. **No se copian en este documento.**
- El token de GitHub se guarda en `.env.github` (ignorado). Tampoco se versiona.
- `capas/`, `respaldos/`, `.next/` y `node_modules/` también están ignorados.
- La aplicación usa la conexión de servidor; no expone claves al navegador.
- Recomendación pendiente: rotar la contraseña de Supabase y el token de GitHub
  que se compartieron por chat en algún momento, y crear un token nuevo si se
  usará para publicar.
- Antes de publicar, revisar que `git status` no incluya `.env*`, `.gpkg`, `.csv`
  ni `node_modules`.

### Auditoría del repositorio remoto (2026-12-08)

Se clonó el repositorio desde GitHub en una carpeta temporal y se revisó el
árbol y **todo el historial** (2 commits):

- 37 archivos versionados; solo `.env.example` y `web/.env.example`, con valores
  de ejemplo (`postgresql://usuario:clave@host/...`), sin credenciales reales.
- Ningún archivo de datos (`.gpkg`, `.csv`, `.xlsx`, `.shp`, `.dbf`).
- Se buscaron los valores literales de `.env.supabase`, `web/.env.local` y
  `.env.github` (URL de conexión, contraseña y token) en el árbol y en todos los
  commits: **cero coincidencias**.
- Sin credenciales embebidas en el código: la app lee `DATABASE_URL` del entorno.
- El remoto solo tiene la rama `main`, sin tags ni otras ramas.
- `git config` local no guarda el token: el push se autenticó con un encabezado
  temporal. No hay `~/.git-credentials`.
- **Visibilidad actual del repositorio: pública.** Se creó privado y luego cambió
  a público. No contiene secretos, pero conviene decidir si se mantiene así.

## 10. Pendientes y próximos pasos

1. **Publicación:** hecho. Repositorio en
   <https://github.com/geoestudiocue/geoportal-elecciones>, rama `main`
   (visibilidad pública; se creó privado).
2. **Despliegue:** importar `web/` en Vercel y configurar `DATABASE_URL` (y
   `DATABASE_SSL=true` si el proveedor lo exige).
3. **Revisión visual:** validar tonos, leyendas y textos con el usuario; ajustar
   branding/favicon si se desea.
4. **Datos:** decidir si se agregan geometrías para Sevilla Don Bosco y
   territorios del exterior, y si se actualizará el corte del CNE.
5. **Opcional:** añadir capturas al README, pruebas de API y un dominio propio.
6. **Opcional:** cachear respuestas de capas si el tráfico crece.

## 11. Limitaciones conocidas

- Datos provisionales: los porcentajes pueden cambiar con nuevas actas.
- `CAN-927` (Sevilla Don Bosco) tiene resultados pero no polígono; aparece en el
  ranking, no en el mapa.
- Los territorios del exterior no están en el mapa.
- El mapa usa teselas de Esri; requiere internet.
- No hay autenticación ni edición: es un visor público de solo lectura.

## 12. Bitácora

### 2026-12-08

- Se completó el análisis de insumos y los productos en `salidas/`.
- Se creó el proyecto, la migración, el cargador y la aplicación Next.js.
- Se cargaron 24 provincias, 221 cantones, 1.235 parroquias, 27.690 resultados
  y 2.609 territorios en Supabase.
- Se verificaron APIs, build, lint y flujo completo en navegador.
- Se corrigieron las reglas de lint de React 19 (setState dentro de efectos y
  refs durante el render); `npm run lint` y `npm run build` quedan limpios.
- Se ajustaron escalas de color, se movió la leyenda al extremo superior derecho
  y se corrigieron plurales de actas.
- Se agregó un selector de orden al ranking (votos, porcentaje, margen,
  participación) y un selector votos/triunfos en organizaciones.
- Se inicializó Git y se dejaron los archivos preparados para el primer commit.
- Se creó el repositorio privado `geoestudiocue/geoportal-elecciones` y se subió
  la rama `main` con el primer commit (`06250fd`).
- Se creó este documento de memoria.

# Geoportal de Elecciones Seccionales 2026

Geoportal interactivo para visualizar los resultados preliminares de las elecciones
seccionales de Ecuador 2026: alcaldes por cantón, prefectos por provincia y resultados
por organización política.

Construido con **Next.js 16**, **Leaflet** y **PostgreSQL + PostGIS** (Supabase).

> Memoria, estado de avance y pendientes: [`MEMORIA_PROYECTO.md`](./MEMORIA_PROYECTO.md).

---

## Qué incluye

- Mapa coroplético interactivo de cantones (alcaldes) y provincias (prefectos).
- Indicadores: ganador, participación, margen de victoria, votos nulos, votos en
  blanco y porcentaje de actas pendientes.
- Filtro por organización política para resaltar los territorios que ganó.
- Ranking nacional de alcaldes y prefectos, con búsqueda por territorio, candidato
  u organización.
- Orden del ranking configurable: votos del ganador, porcentaje, margen de
  victoria o participación.
- Organizaciones ordenables por votos o por número de triunfos.
- Panel de detalle por territorio con todas las candidaturas y sus votos.
- Tablero con totales nacionales: electores, sufragantes, participación, nulos y
  blancos.
- API de solo lectura que entrega GeoJSON y agregados desde PostgreSQL.

## Estructura

```
geoportal-elecciones/
├─ capas/                     # Insumos locales (no se versionan)
│  ├─ elecciones_2026.gpkg
│  └─ resultados.csv
├─ db/
│  └─ migrations/
│     └─ 001_esquema.sql      # Tablas, índices, triggers, vistas y rankings
├─ scripts/
│  └─ cargar_datos.py         # Carga idempotente desde GPKG/CSV a PostGIS
├─ web/                       # Aplicación Next.js
│  ├─ src/app/                # Página y rutas API
│  ├─ src/components/         # Mapa, detalle, ranking, organizaciones
│  └─ src/lib/                # Acceso a datos, tipos y escalas de color
├─ respaldos/                 # Respaldos locales (no se versiona)
└─ ARQUITECTURA.md            # Decisiones técnicas y modelo de datos
```

## Requisitos

- Node.js 20 o superior (probado con Node 26).
- Python 3.11 o superior con `geopandas`, `pyogrio`, `pandas`, `psycopg[binary]`.
- Una base PostgreSQL con la extensión PostGIS (Supabase funciona).

Instalación de dependencias de Python:

```powershell
python -m pip install geopandas pyogrio pandas "psycopg[binary]"
```

## Configuración

1. Copia `web/.env.example` a `web/.env.local` y completa la cadena de conexión:

   ```env
   DATABASE_URL=postgresql://usuario:clave@host:6543/postgres
   # DATABASE_SSL=true   # actívalo si tu proveedor exige SSL
   ```

2. Copia `.env.example` a `.env.supabase` en la raíz y usa la misma conexión
   (el cargador la lee de ahí).

   > `DATABASE_URL_SESION` debe apuntar al puerto de sesión (`5432`) para cargas
   > masivas; `DATABASE_URL` puede usar el pooler (`6543`) para la web.

3. Coloca los insumos en `capas/`:

   - `capas/elecciones_2026.gpkg`
   - `capas/resultados.csv`

## Puesta en marcha local

```powershell
# 1. Crear tablas y cargar datos (idempotente)
python scripts/cargar_datos.py

# 2. Levantar el sitio
cd web
npm install
npm run dev
```

Abre <http://localhost:3000>.

Para recargar todo desde cero:

```powershell
python scripts/cargar_datos.py --reload
```

El cargador no sobrescribe datos existentes salvo que se use `--reload`, para
respetar ediciones hechas en QGIS sobre las geometrías.

## Despliegue

- **Base de datos:** Supabase (PostGIS ya habilitado). Ejecuta la migración y el
  cargador apuntando a la base remota.
- **Aplicación:** Vercel. Configura `DATABASE_URL` como variable de entorno del
  proyecto. La conexión se usa solo en el servidor (`src/lib/db.ts`); ninguna
  credencial llega al navegador.

## Datos y alcance

- Resultados **preliminares** del CNE; pueden cambiar mientras se procesan actas.
- 222 cantones con resultados de alcaldía; 221 tienen polígono.
- 23 provincias con prefectura (Galápagos no elige prefecto).
- 520 actas pendientes en alcaldías al momento del corte.
- Los cantones y provincias del exterior no tienen geometría en esta versión.

## Notas de seguridad

- `.env.local`, `.env.supabase`, `capas/` y `respaldos/` están excluidos de Git.
- La aplicación consulta la base con un usuario de servidor; no expone la clave
  ni usa la `service_role`/secret key en el cliente.
- Rota cualquier credencial que se haya compartido por canales inseguros.

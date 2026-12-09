"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Mapa from "@/components/Mapa";
import Detalle from "@/components/Detalle";
import Ranking, { type FilaRanking, type OrdenRanking } from "@/components/Ranking";
import Organizaciones from "@/components/Organizaciones";
import { cargarCapa, cargarRankings } from "@/lib/datos";
import type {
  AtributosMapa,
  CapaMapa,
  Indicador,
  Nivel,
  Rankings,
  RankingAlcalde,
} from "@/lib/tipos";
import { formatoEntero, formatoPorcentaje } from "@/lib/colores";

type VistaPanel = "detalle" | "ranking" | "organizaciones";

const INDICADORES: { valor: Indicador; etiqueta: string }[] = [
  { valor: "ganador", etiqueta: "Ganador" },
  { valor: "participacion", etiqueta: "Participación" },
  { valor: "margen", etiqueta: "Margen" },
  { valor: "pct_nulo", etiqueta: "Nulos" },
  { valor: "pct_blanco", etiqueta: "Blancos" },
  { valor: "pct_pendientes", etiqueta: "Actas pend." },
];

function Tarjeta({
  titulo,
  valor,
  detalle,
  extra,
  cargando,
}: {
  titulo: string;
  valor: string;
  detalle?: string;
  extra?: React.ReactNode;
  cargando?: boolean;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{titulo}</div>
      {cargando ? (
        <div className="mt-2 h-7 w-24 animate-pulse rounded bg-slate-100" />
      ) : (
        <div className="mt-1 text-2xl font-bold tracking-tight text-slate-900">{valor}</div>
      )}
      {detalle && <div className="mt-0.5 text-xs text-slate-500">{detalle}</div>}
      {extra && <div className="mt-2">{extra}</div>}
    </div>
  );
}

export default function Inicio() {
  const [nivel, setNivel] = useState<Nivel>("alcalde");
  const [indicador, setIndicador] = useState<Indicador>("ganador");
  const [organizacion, setOrganizacion] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [ordenRanking, setOrdenRanking] = useState<OrdenRanking>("votos");
  const [vistaPanel, setVistaPanel] = useState<VistaPanel>("ranking");
  const [seleccionado, setSeleccionado] = useState<AtributosMapa | null>(null);
  const [foco, setFoco] = useState<{ id: string; n: number } | null>(null);
  const [datosMapa, setDatosMapa] = useState<CapaMapa | null>(null);
  const [rankings, setRankings] = useState<Rankings | null>(null);
  const [errorMapa, setErrorMapa] = useState<string | null>(null);
  const [errorRankings, setErrorRankings] = useState<string | null>(null);
  const [reintentoMapa, setReintentoMapa] = useState(0);
  const [reintentoRankings, setReintentoRankings] = useState(0);

  useEffect(() => {
    const control = new AbortController();
    cargarRankings(control.signal)
      .then(setRankings)
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setErrorRankings("No se pudieron cargar los rankings.");
      });
    return () => control.abort();
  }, [reintentoRankings]);

  useEffect(() => {
    const control = new AbortController();
    cargarCapa(nivel, control.signal)
      .then(setDatosMapa)
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setErrorMapa("No se pudo cargar la capa del mapa.");
      });
    return () => control.abort();
  }, [nivel, reintentoMapa]);

  const cambiarNivel = useCallback(
    (valor: Nivel) => {
      if (valor === nivel) return;
      setNivel(valor);
      setSeleccionado(null);
      setFoco(null);
      setBusqueda("");
      setOrganizacion("");
      setDatosMapa(null);
      setErrorMapa(null);
    },
    [nivel],
  );

  const filas = useMemo<FilaRanking[]>(() => {
    if (!rankings) return [];
    const fuente = nivel === "alcalde" ? rankings.alcaldes : rankings.prefectos;
    return fuente.map((fila) => {
      const provincia =
        nivel === "alcalde" ? (fila as RankingAlcalde).provincia : undefined;
      return {
        id: fila.id,
        nombre: fila.territorio,
        provincia,
        candidato: fila.candidato_1,
        organizacion: fila.organizacion_1,
        votos: Number(fila.votos_1),
        porc: Number(fila.porc_1),
        margen: Number(fila.margen),
        participacion: Number(fila.participacion),
        actasPendientes: Number(fila.actas_pendientes),
      };
    });
  }, [rankings, nivel]);

  const filasFiltradas = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();
    const valor = (fila: FilaRanking) => {
      switch (ordenRanking) {
        case "porcentaje":
          return fila.porc;
        case "margen":
          return fila.margen;
        case "participacion":
          return fila.participacion;
        default:
          return fila.votos;
      }
    };

    return filas
      .filter((fila) => {
        if (organizacion && fila.organizacion !== organizacion) return false;
        if (!texto) return true;
        return [fila.nombre, fila.provincia ?? "", fila.candidato, fila.organizacion].some(
          (campo) => campo.toLowerCase().includes(texto),
        );
      })
      .sort((a, b) => valor(b) - valor(a) || b.votos - a.votos);
  }, [filas, organizacion, busqueda, ordenRanking]);

  const organizacionesGanadoras = useMemo(() => {
    const conteo = new Map<string, number>();
    for (const fila of filas) {
      conteo.set(fila.organizacion, (conteo.get(fila.organizacion) ?? 0) + 1);
    }
    return [...conteo.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([nombre, total]) => ({ nombre, total }));
  }, [filas]);

  const resumen = useMemo(() => {
    if (!rankings) return null;
    return nivel === "alcalde"
      ? rankings.nacional.find((n) => n.dignidad === "ALCALDE") ?? null
      : rankings.nacional.find((n) => n.dignidad === "PREFECTO") ?? null;
  }, [rankings, nivel]);

  const handleSeleccionMapa = useCallback((p: AtributosMapa) => {
    setSeleccionado(p);
    setVistaPanel("detalle");
  }, []);

  const handleSeleccionRanking = useCallback(
    (fila: FilaRanking) => {
      const feature = datosMapa?.features.find((f) => f.properties.id === fila.id);
      const atributos: AtributosMapa =
        feature?.properties ??
        ({
          id: fila.id,
          provincia: fila.provincia ?? fila.nombre,
          canton: nivel === "alcalde" ? fila.nombre : undefined,
          candidato_1: fila.candidato,
          organizacion_1: fila.organizacion,
          votos_1: fila.votos,
          porc_1: fila.porc,
          candidato_2: null,
          organizacion_2: null,
          votos_2: null,
          porc_2: null,
          n_opciones: null,
          votos_validos: null,
          electores: null,
          sufragantes: null,
          participacion: fila.participacion,
          margen: fila.margen,
          pct_nulo: null,
          pct_blanco: null,
          actas_validas: null,
          actas_pendientes: fila.actasPendientes,
          pct_pendientes: null,
        } satisfies AtributosMapa);
      setSeleccionado(atributos);
      setFoco({ id: fila.id, n: Date.now() });
      setVistaPanel("detalle");
    },
    [datosMapa, nivel],
  );

  const seleccionValida =
    seleccionado &&
    (nivel === "alcalde" ? seleccionado.id.startsWith("CAN-") : seleccionado.id.startsWith("PRO-"))
      ? seleccionado
      : null;

  const pctNulos =
    resumen && Number(resumen.sufragantes) > 0
      ? (Number(resumen.nulos) / Number(resumen.sufragantes)) * 100
      : null;
  const pctBlancos =
    resumen && Number(resumen.sufragantes) > 0
      ? (Number(resumen.blancos) / Number(resumen.sufragantes)) * 100
      : null;

  const nombreNivel = nivel === "alcalde" ? "cantones" : "provincias";
  const tituloTerritorio = nivel === "alcalde" ? "Alcaldías" : "Prefecturas";

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1700px] flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-600 to-indigo-600 text-sm font-bold text-white shadow-sm">
              2026
            </div>
            <div>
              <h1 className="text-lg font-bold leading-tight text-slate-900 sm:text-xl">
                Elecciones Seccionales 2026
              </h1>
              <p className="text-xs text-slate-500 sm:text-sm">
                Geoportal de resultados · Alcaldes y prefectos · Ecuador
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-[11px] font-medium text-amber-700 ring-1 ring-amber-200">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
              Datos provisionales
            </span>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] text-slate-600">
              Fuente: CNE
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1700px] flex-1 space-y-4 px-4 py-5">
        {errorRankings && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-700">
            <span>{errorRankings}</span>
            <button
              type="button"
              onClick={() => {
                setErrorRankings(null);
                setReintentoRankings((n) => n + 1);
              }}
              className="rounded-md border border-rose-300 px-2 py-1 text-xs font-medium hover:bg-rose-100"
            >
              Reintentar
            </button>
          </div>
        )}

        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Tarjeta
            titulo={tituloTerritorio}
            valor={resumen ? formatoEntero(resumen.territorios) : "—"}
            detalle={
              resumen
                ? `${formatoEntero(resumen.territorios)} ${nombreNivel} con resultados`
                : "Cargando…"
            }
            cargando={!rankings}
          />
          <Tarjeta
            titulo="Electores"
            valor={resumen ? formatoEntero(resumen.electores) : "—"}
            detalle={resumen ? `${formatoEntero(resumen.sufragantes)} sufragantes` : "Cargando…"}
            cargando={!rankings}
          />
          <Tarjeta
            titulo="Participación"
            valor={resumen ? formatoPorcentaje(resumen.participacion, 2) : "—"}
            detalle="Sufragantes sobre el padrón electoral"
            cargando={!rankings}
            extra={
              resumen ? (
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-emerald-500"
                    style={{ width: `${Math.min(100, Number(resumen.participacion))}%` }}
                  />
                </div>
              ) : null
            }
          />
          <Tarjeta
            titulo="Votos nulos"
            valor={resumen ? formatoPorcentaje(pctNulos, 2) : "—"}
            detalle={resumen ? `Votos en blanco: ${formatoPorcentaje(pctBlancos, 2)}` : "Cargando…"}
            cargando={!rankings}
            extra={
              resumen ? (
                <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full bg-rose-400"
                    style={{ width: `${Math.min(100, pctNulos ?? 0)}%` }}
                  />
                  <div
                    className="h-full bg-sky-300"
                    style={{ width: `${Math.min(100, pctBlancos ?? 0)}%` }}
                  />
                </div>
              ) : null
            }
          />
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
          <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
            <div>
              <div className="mb-1.5 text-[11px] font-medium uppercase tracking-wide text-slate-500">
                Dignidad
              </div>
              <div className="inline-flex rounded-lg bg-slate-100 p-1">
                {(["alcalde", "prefecto"] as Nivel[]).map((valor) => (
                  <button
                    key={valor}
                    type="button"
                    onClick={() => cambiarNivel(valor)}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                      nivel === valor
                        ? "bg-white text-slate-900 shadow-sm"
                        : "text-slate-500 hover:text-slate-700"
                    }`}
                  >
                    {valor === "alcalde" ? "Alcaldes" : "Prefectos"}
                  </button>
                ))}
              </div>
            </div>

            <div className="min-w-0">
              <div className="mb-1.5 text-[11px] font-medium uppercase tracking-wide text-slate-500">
                Indicador del mapa
              </div>
              <div className="flex flex-wrap gap-1">
                {INDICADORES.map((item) => (
                  <button
                    key={item.valor}
                    type="button"
                    onClick={() => setIndicador(item.valor)}
                    className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      indicador === item.valor
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    {item.etiqueta}
                  </button>
                ))}
              </div>
            </div>

            <div className="ml-auto w-full sm:w-64">
              <label
                htmlFor="filtro-organizacion"
                className="mb-1.5 block text-[11px] font-medium uppercase tracking-wide text-slate-500"
              >
                Organización
              </label>
              <select
                id="filtro-organizacion"
                value={organizacion}
                onChange={(e) => setOrganizacion(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
              >
                <option value="">Todas las organizaciones</option>
                {organizacionesGanadoras.map((org) => (
                  <option key={org.nombre} value={org.nombre}>
                    {org.nombre} ({org.total})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
          <div className="relative h-[62vh] min-h-[480px]">
            <Mapa
              datos={datosMapa}
              nivel={nivel}
              indicador={indicador}
              organizacion={organizacion}
              seleccionado={seleccionValida?.id ?? null}
              foco={foco}
              onSeleccion={handleSeleccionMapa}
            />
            {errorMapa && (
              <div className="absolute left-3 top-3 z-[600] flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 shadow">
                <span>{errorMapa}</span>
                <button
                  type="button"
                  onClick={() => {
                    setErrorMapa(null);
                    setReintentoMapa((n) => n + 1);
                  }}
                  className="rounded border border-rose-300 px-1.5 py-0.5 font-medium hover:bg-rose-100"
                >
                  Reintentar
                </button>
              </div>
            )}
          </div>

          <aside className="flex h-[62vh] min-h-[480px] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex border-b border-slate-200">
              {(
                [
                  ["detalle", "Detalle"],
                  ["ranking", "Ranking"],
                  ["organizaciones", "Organizaciones"],
                ] as [VistaPanel, string][]
              ).map(([valor, etiqueta]) => (
                <button
                  key={valor}
                  type="button"
                  onClick={() => setVistaPanel(valor)}
                  className={`flex-1 border-b-2 px-2 py-2.5 text-xs font-semibold transition-colors ${
                    vistaPanel === valor
                      ? "border-sky-600 text-sky-700"
                      : "border-transparent text-slate-500 hover:bg-slate-50 hover:text-slate-700"
                  }`}
                >
                  {etiqueta}
                </button>
              ))}
            </div>

            <div className="min-h-0 flex-1">
              {vistaPanel === "detalle" && (
                <Detalle
                  seleccionado={seleccionValida}
                  nivel={nivel}
                  onCerrar={() => setSeleccionado(null)}
                />
              )}
              {vistaPanel === "ranking" && (
                <Ranking
                  titulo={nivel === "alcalde" ? "Ranking de alcaldes" : "Ranking de prefectos"}
                  filas={filasFiltradas}
                  seleccionadoId={seleccionValida?.id ?? null}
                  onSeleccion={handleSeleccionRanking}
                  busqueda={busqueda}
                  onBusqueda={setBusqueda}
                  orden={ordenRanking}
                  onOrden={setOrdenRanking}
                  nota={
                    organizacion
                      ? `Filtrando por ${organizacion}.`
                      : "Haz clic en un territorio para ubicarlo en el mapa."
                  }
                />
              )}
              {vistaPanel === "organizaciones" && (
                <Organizaciones
                  organizaciones={rankings?.organizaciones ?? []}
                  nivel={nivel}
                  seleccionada={organizacion}
                  onSeleccion={setOrganizacion}
                />
              )}
            </div>
          </aside>
        </section>

        <section className="grid gap-3 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-600 shadow-sm">
            <div className="mb-1 font-semibold text-slate-800">Cómo leer el mapa</div>
            Elige un indicador y una dignidad. El color del territorio representa al ganador o
            el valor del indicador seleccionado. Haz clic en cualquier cantón o provincia para
            ver el detalle de candidaturas.
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-600 shadow-sm">
            <div className="mb-1 font-semibold text-slate-800">Datos provisionales</div>
            Los resultados son preliminares y pueden cambiar mientras el CNE procesa actas. Los
            territorios con actas pendientes se marcan en el detalle y en el ranking.
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-600 shadow-sm">
            <div className="mb-1 font-semibold text-slate-800">Cobertura</div>
            221 de 222 cantones tienen polígono (Sevilla Don Bosco no cuenta con geometría).
            Galápagos no elige prefecto. Las provincias y cantones del exterior no tienen
            polígono en esta versión.
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1700px] flex-col gap-1 px-4 py-4 text-[11px] text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <span>
            Geoportal de resultados electorales 2026 · Elaborado con Next.js, Leaflet y
            PostgreSQL/PostGIS.
          </span>
          <span>Fuente de datos: Consejo Nacional Electoral (CNE).</span>
        </div>
      </footer>
    </div>
  );
}

"use client";

import { colorPartido, formatoEntero, formatoPorcentaje, formatoPuntos } from "@/lib/colores";

export type FilaRanking = {
  id: string;
  nombre: string;
  provincia?: string;
  candidato: string;
  organizacion: string;
  votos: number;
  porc: number;
  margen: number;
  participacion: number;
  actasPendientes: number;
};

export type OrdenRanking = "votos" | "porcentaje" | "margen" | "participacion";

type Props = {
  titulo: string;
  filas: FilaRanking[];
  seleccionadoId: string | null;
  onSeleccion: (fila: FilaRanking) => void;
  busqueda: string;
  onBusqueda: (valor: string) => void;
  orden: OrdenRanking;
  onOrden: (valor: OrdenRanking) => void;
  nota?: string;
};

export default function Ranking({
  titulo,
  filas,
  seleccionadoId,
  onSeleccion,
  busqueda,
  onBusqueda,
  orden,
  onOrden,
  nota,
}: Props) {
  return (
    <div className="flex h-full flex-col">
      <div className="space-y-2 border-b border-slate-200 px-4 py-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-800">{titulo}</h2>
          <span className="text-[11px] text-slate-400">{filas.length} territorios</span>
        </div>
        <input
          type="search"
          value={busqueda}
          onChange={(e) => onBusqueda(e.target.value)}
          placeholder="Buscar cantón, provincia o candidato…"
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 outline-none placeholder:text-slate-400 focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
        />
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] text-slate-500">Ordenar por</span>
          <select
            aria-label="Ordenar ranking"
            value={orden}
            onChange={(e) => onOrden(e.target.value as OrdenRanking)}
            className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-700 outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
          >
            <option value="votos">Votos del ganador</option>
            <option value="porcentaje">Porcentaje del ganador</option>
            <option value="margen">Margen de victoria</option>
            <option value="participacion">Participación</option>
          </select>
        </div>
        {nota && <p className="text-[11px] text-slate-500">{nota}</p>}
      </div>

      <ol className="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto">
        {filas.map((fila, i) => {
          const activo = fila.id === seleccionadoId;
          return (
            <li key={fila.id}>
              <button
                type="button"
                onClick={() => onSeleccion(fila)}
                className={`flex w-full items-start gap-3 px-4 py-2.5 text-left transition-colors ${
                  activo ? "bg-sky-50" : "hover:bg-slate-50"
                }`}
              >
                <span
                  className={`mt-0.5 w-6 shrink-0 text-right text-xs font-semibold ${
                    activo ? "text-sky-700" : "text-slate-400"
                  }`}
                >
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-sm font-semibold text-slate-800">
                      {fila.nombre}
                    </span>
                    <span className="shrink-0 text-sm font-bold text-slate-900">
                      {formatoPorcentaje(fila.porc, 1)}
                    </span>
                  </span>
                  {fila.provincia && (
                    <span className="block text-[11px] text-slate-500">{fila.provincia}</span>
                  )}
                  <span className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-600">
                    <span
                      className="inline-block h-2.5 w-2.5 shrink-0 rounded-sm border border-black/10"
                      style={{ backgroundColor: colorPartido(fila.organizacion) }}
                    />
                    <span className="truncate">{fila.organizacion}</span>
                  </span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-slate-500">
                    <span>{fila.candidato}</span>
                    <span aria-hidden>·</span>
                    <span>{formatoEntero(fila.votos)} votos</span>
                    <span aria-hidden>·</span>
                    <span>margen {formatoPuntos(fila.margen)}</span>
                    {fila.actasPendientes > 0 && (
                      <span className="rounded-full bg-amber-100 px-1.5 py-0.5 font-medium text-amber-700">
                        {formatoEntero(fila.actasPendientes)}{" "}
                        {fila.actasPendientes === 1 ? "acta pend." : "actas pend."}
                      </span>
                    )}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
        {filas.length === 0 && (
          <li className="px-4 py-8 text-center text-xs text-slate-500">
            No hay territorios que coincidan con el filtro.
          </li>
        )}
      </ol>
    </div>
  );
}

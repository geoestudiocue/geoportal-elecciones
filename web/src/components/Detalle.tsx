"use client";

import { useEffect, useState } from "react";
import type { AtributosMapa, Candidato, Nivel } from "@/lib/tipos";
import { cargarCandidatos } from "@/lib/datos";
import {
  colorPartido,
  formatoEntero,
  formatoPorcentaje,
  formatoPuntos,
} from "@/lib/colores";

type Props = {
  seleccionado: AtributosMapa | null;
  nivel: Nivel;
  onCerrar: () => void;
};

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
      <dt className="text-[11px] uppercase tracking-wide text-slate-500">{etiqueta}</dt>
      <dd className="mt-0.5 text-sm font-semibold text-slate-800">{valor}</dd>
    </div>
  );
}

export default function Detalle({ seleccionado, nivel, onCerrar }: Props) {
  const [estado, setEstado] = useState<{
    id: string;
    filas: Candidato[] | null;
    error: string | null;
  } | null>(null);

  const id = seleccionado?.id ?? null;

  useEffect(() => {
    if (!id) return;

    const control = new AbortController();
    let activo = true;

    cargarCandidatos(nivel, id, control.signal)
      .then((filas) => {
        if (activo) setEstado({ id, filas, error: null });
      })
      .catch((error: unknown) => {
        if (!activo) return;
        if (error instanceof DOMException && error.name === "AbortError") return;
        setEstado({
          id,
          filas: null,
          error: "No se pudo cargar el detalle de candidaturas.",
        });
      });

    return () => {
      activo = false;
      control.abort();
    };
  }, [id, nivel]);

  const coincide = estado?.id === id;
  const candidatos = coincide ? estado.filas : null;
  const cargando = id != null && !coincide;
  const error = coincide ? estado.error : null;

  if (!seleccionado) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 px-6 py-12 text-center">
        <div className="text-3xl">🗺️</div>
        <p className="text-sm font-medium text-slate-700">
          Selecciona un territorio en el mapa o en el ranking
        </p>
        <p className="max-w-xs text-xs text-slate-500">
          Verás el ganador, el margen, la participación y el detalle de todas las
          candidaturas.
        </p>
      </div>
    );
  }

  const titulo = seleccionado.canton ?? seleccionado.provincia;
  const maxPorcentaje = Math.max(
    ...(candidatos ?? []).map((c) => Number(c.porcentaje) || 0),
    1,
  );

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-3">
        <div>
          <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
            {nivel === "alcalde" ? "Cantón" : "Provincia"}
          </div>
          <h2 className="text-lg font-bold leading-tight text-slate-900">{titulo}</h2>
          {seleccionado.canton && (
            <div className="text-xs text-slate-500">{seleccionado.provincia}</div>
          )}
        </div>
        <button
          type="button"
          onClick={onCerrar}
          className="rounded-md border border-slate-200 px-2 py-1 text-xs text-slate-500 hover:bg-slate-100"
          aria-label="Cerrar detalle"
        >
          Cerrar
        </button>
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {seleccionado.candidato_1 ? (
          <div
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
            style={{ borderLeftColor: colorPartido(seleccionado.organizacion_1), borderLeftWidth: 5 }}
          >
            <div className="text-[11px] font-medium uppercase tracking-wide text-emerald-600">
              Ganador preliminar
            </div>
            <div className="mt-1 text-base font-bold leading-tight text-slate-900">
              {seleccionado.candidato_1}
            </div>
            <div className="mt-1 flex items-center gap-2 text-xs text-slate-600">
              <span
                className="inline-block h-3 w-3 rounded-sm border border-black/10"
                style={{ backgroundColor: colorPartido(seleccionado.organizacion_1) }}
              />
              {seleccionado.organizacion_1}
            </div>
            <div className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <span className="text-2xl font-bold text-slate-900">
                {formatoPorcentaje(seleccionado.porc_1, 1)}
              </span>
              <span className="text-sm text-slate-500">
                {formatoEntero(seleccionado.votos_1)} votos
              </span>
            </div>
            {seleccionado.candidato_2 && (
              <div className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                <span className="font-medium">Segundo lugar:</span>{" "}
                {seleccionado.candidato_2} · {formatoPorcentaje(seleccionado.porc_2, 1)}
                <span className="ml-2 rounded-full bg-white px-2 py-0.5 font-semibold text-slate-700 ring-1 ring-slate-200">
                  margen {formatoPuntos(seleccionado.margen)}
                </span>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
            Este territorio aún no tiene resultados publicados para{" "}
            {nivel === "alcalde" ? "alcaldía" : "prefectura"}.
          </div>
        )}

        <dl className="grid grid-cols-2 gap-2">
          <Dato etiqueta="Participación" valor={formatoPorcentaje(seleccionado.participacion, 1)} />
          <Dato etiqueta="Electores" valor={formatoEntero(seleccionado.electores)} />
          <Dato etiqueta="Votos válidos" valor={formatoEntero(seleccionado.votos_validos)} />
          <Dato etiqueta="Sufragantes" valor={formatoEntero(seleccionado.sufragantes)} />
          <Dato etiqueta="Nulos" valor={formatoPorcentaje(seleccionado.pct_nulo, 1)} />
          <Dato etiqueta="Blancos" valor={formatoPorcentaje(seleccionado.pct_blanco, 1)} />
          <Dato etiqueta="Actas pendientes" valor={formatoEntero(seleccionado.actas_pendientes)} />
          <Dato etiqueta="Opciones" valor={formatoEntero(seleccionado.n_opciones)} />
        </dl>

        {seleccionado.actas_pendientes != null && seleccionado.actas_pendientes > 0 && (
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
            Resultados preliminares: quedan {formatoEntero(seleccionado.actas_pendientes)}{" "}
            {seleccionado.actas_pendientes === 1 ? "acta" : "actas"} por procesar. Los
            porcentajes pueden variar.
          </p>
        )}

        <div>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Candidaturas
            </h3>
            <span className="text-[11px] text-slate-400">
              {candidatos?.length ?? 0} opciones
            </span>
          </div>

          {cargando && <p className="text-xs text-slate-500">Cargando candidaturas…</p>}
          {error && <p className="text-xs text-rose-600">{error}</p>}

          <ol className="space-y-2">
            {(candidatos ?? []).map((c, i) => {
              const ancho = Math.max(2, (Number(c.porcentaje) / maxPorcentaje) * 100);
              return (
                <li key={`${c.puesto}-${c.candidato}`} className="text-xs">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate font-medium text-slate-800">
                      <span className="mr-1 inline-block w-4 text-right text-slate-400">
                        {i + 1}.
                      </span>
                      {c.candidato}
                    </span>
                    <span className="shrink-0 font-semibold text-slate-700">
                      {formatoPorcentaje(c.porcentaje, 1)}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${ancho}%`,
                          backgroundColor: colorPartido(c.organizacion),
                        }}
                      />
                    </div>
                    <span className="w-20 shrink-0 truncate text-right text-[10px] text-slate-400">
                      {formatoEntero(c.votos)}
                    </span>
                  </div>
                  <div className="truncate text-[10px] text-slate-500">{c.organizacion}</div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </div>
  );
}

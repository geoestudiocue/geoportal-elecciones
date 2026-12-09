"use client";

import { useState } from "react";
import type { Nivel, Organizacion } from "@/lib/tipos";
import { colorPartido, formatoEntero } from "@/lib/colores";

type Props = {
  organizaciones: Organizacion[];
  nivel: Nivel;
  seleccionada: string;
  onSeleccion: (organizacion: string) => void;
};

export default function Organizaciones({ organizaciones, nivel, seleccionada, onSeleccion }: Props) {
  const [orden, setOrden] = useState<"votos" | "triunfos">("votos");
  const esAlcalde = nivel === "alcalde";
  const filas = organizaciones
    .map((o) => ({
      ...o,
      triunfos: esAlcalde ? o.alcaldias : o.prefecturas,
      votos: esAlcalde ? o.votos_alcalde : o.votos_prefecto,
    }))
    .filter((o) => o.votos > 0)
    .sort((a, b) =>
      orden === "votos"
        ? b.votos - a.votos || b.triunfos - a.triunfos
        : b.triunfos - a.triunfos || b.votos - a.votos,
    );

  const maxVotos = Math.max(...filas.map((f) => f.votos), 1);

  return (
    <div className="flex h-full flex-col">
      <div className="space-y-2 border-b border-slate-200 px-4 py-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-800">Organizaciones políticas</h2>
            <p className="text-[11px] text-slate-500">
              {esAlcalde ? "Alcaldías ganadas y votos" : "Prefecturas ganadas y votos"}
            </p>
          </div>
          {seleccionada && (
            <button
              type="button"
              onClick={() => onSeleccion("")}
              className="rounded-md border border-slate-200 px-2 py-1 text-[11px] text-slate-600 hover:bg-slate-100"
            >
              Quitar filtro
            </button>
          )}
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] text-slate-500">Ordenar por</span>
          <div className="inline-flex rounded-md bg-slate-100 p-0.5">
            <button
              type="button"
              onClick={() => setOrden("votos")}
              className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                orden === "votos"
                  ? "bg-white text-slate-800 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              Votos
            </button>
            <button
              type="button"
              onClick={() => setOrden("triunfos")}
              className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                orden === "triunfos"
                  ? "bg-white text-slate-800 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              Triunfos
            </button>
          </div>
        </div>
      </div>

      <ul className="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto">
        {filas.map((org, i) => {
          const activa = org.organizacion === seleccionada;
          return (
            <li key={org.organizacion}>
              <button
                type="button"
                onClick={() => onSeleccion(activa ? "" : org.organizacion)}
                className={`w-full px-4 py-2.5 text-left transition-colors ${
                  activa ? "bg-sky-50" : "hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="w-5 shrink-0 text-right text-[11px] text-slate-400">
                      {i + 1}
                    </span>
                    <span
                      className="inline-block h-3 w-3 shrink-0 rounded-sm border border-black/10"
                      style={{ backgroundColor: colorPartido(org.organizacion) }}
                    />
                    <span className="truncate text-xs font-semibold text-slate-800">
                      {org.organizacion}
                    </span>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      org.triunfos > 0
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {org.triunfos}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center gap-2 pl-7">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.max(1.5, (org.votos / maxVotos) * 100)}%`,
                        backgroundColor: colorPartido(org.organizacion),
                      }}
                    />
                  </div>
                  <span className="w-20 shrink-0 text-right text-[10px] text-slate-500">
                    {formatoEntero(org.votos)}
                  </span>
                </div>
              </button>
            </li>
          );
        })}
        {filas.length === 0 && (
          <li className="px-4 py-8 text-center text-xs text-slate-500">
            Sin organizaciones para esta dignidad.
          </li>
        )}
      </ul>

      <p className="border-t border-slate-200 px-4 py-2 text-[10px] leading-snug text-slate-400">
        Haz clic en una organización para resaltar en el mapa los territorios que ganó.
      </p>
    </div>
  );
}

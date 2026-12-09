"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type * as Leaflet from "leaflet";
import type { AtributosMapa, CapaMapa, Indicador, Nivel } from "@/lib/tipos";
import {
  ESCALAS,
  colorMapa,
  colorPartido,
  formatoEntero,
  formatoPorcentaje,
  formatoPuntos,
  nombreIndicador,
} from "@/lib/colores";

type Props = {
  datos: CapaMapa | null;
  nivel: Nivel;
  indicador: Indicador;
  organizacion: string;
  seleccionado: string | null;
  foco: { id: string; n: number } | null;
  onSeleccion: (p: AtributosMapa) => void;
};

function crearPopup(p: AtributosMapa): HTMLElement {
  const contenedor = document.createElement("div");
  contenedor.className = "min-w-[220px] text-sm";

  const titulo = document.createElement("div");
  titulo.className = "mb-1 text-base font-semibold text-slate-900";
  titulo.textContent = p.canton ?? p.provincia;
  contenedor.appendChild(titulo);

  if (p.canton) {
    const provincia = document.createElement("div");
    provincia.className = "mb-2 text-xs text-slate-500";
    provincia.textContent = p.provincia;
    contenedor.appendChild(provincia);
  }

  const filas: [string, string][] = [
    ["Ganador", p.candidato_1 ?? "—"],
    ["Organización", p.organizacion_1 ?? "—"],
    ["Votos", `${formatoEntero(p.votos_1)} (${formatoPorcentaje(p.porc_1, 1)})`],
    ["Segundo", `${p.candidato_2 ?? "—"} · ${formatoPorcentaje(p.porc_2, 1)}`],
    ["Participación", formatoPorcentaje(p.participacion, 1)],
    ["Margen", formatoPuntos(p.margen)],
    ["Nulos", formatoPorcentaje(p.pct_nulo, 1)],
    ["Actas pendientes", formatoEntero(p.actas_pendientes)],
  ];

  const tabla = document.createElement("dl");
  tabla.className = "grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs";
  for (const [etiqueta, valor] of filas) {
    const dt = document.createElement("dt");
    dt.className = "text-slate-500";
    dt.textContent = etiqueta;
    const dd = document.createElement("dd");
    dd.className = "text-right font-medium text-slate-800";
    dd.textContent = valor;
    tabla.append(dt, dd);
  }
  contenedor.appendChild(tabla);
  return contenedor;
}

export default function Mapa({
  datos,
  nivel,
  indicador,
  organizacion,
  seleccionado,
  foco,
  onSeleccion,
}: Props) {
  const contenedor = useRef<HTMLDivElement>(null);
  const mapa = useRef<Leaflet.Map | null>(null);
  const capa = useRef<Leaflet.GeoJSON | null>(null);
  const capasPorId = useRef<Map<string, Leaflet.Layer>>(new Map());
  const onSeleccionRef = useRef(onSeleccion);
  const nivelAnterior = useRef<Nivel | null>(null);
  const [listo, setListo] = useState(false);

  useEffect(() => {
    onSeleccionRef.current = onSeleccion;
  }, [onSeleccion]);

  useEffect(() => {
    let cancelado = false;

    (async () => {
      const L = await import("leaflet");
      if (cancelado || !contenedor.current || mapa.current) return;

      const instancia = L.map(contenedor.current, {
        zoomControl: true,
        attributionControl: true,
      }).setView([-1.6, -78.4], 7);

      L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
        {
          attribution: "Teselas &copy; Esri",
          maxZoom: 16,
        },
      ).addTo(instancia);

      L.control.scale({ imperial: false }).addTo(instancia);
      mapa.current = instancia;
      setListo(true);
    })();

    return () => {
      cancelado = true;
      if (mapa.current) {
        mapa.current.remove();
        mapa.current = null;
      }
      capa.current = null;
      setListo(false);
    };
  }, []);

  const estilo = (p: AtributosMapa) => colorMapa(p, indicador, organizacion, seleccionado);
  const estiloRef = useRef(estilo);

  useEffect(() => {
    estiloRef.current = estilo;
  });

  useEffect(() => {
    if (!listo || !mapa.current || !datos) return;

    let cancelado = false;
    (async () => {
      const L = await import("leaflet");
      if (cancelado || !mapa.current) return;

      if (capa.current) {
        mapa.current.removeLayer(capa.current);
        capa.current = null;
      }
      capasPorId.current.clear();

      const nueva = L.geoJSON(datos as GeoJSON.GeoJsonObject, {
        style: (feature) => estiloRef.current((feature?.properties ?? {}) as AtributosMapa),
        onEachFeature: (feature, layer) => {
          const p = feature.properties as AtributosMapa;
          capasPorId.current.set(p.id, layer);
          layer.bindPopup(crearPopup(p), { maxWidth: 320 });
          layer.on("click", () => onSeleccionRef.current(p));
          layer.on("mouseover", () => {
            (layer as Leaflet.Path).setStyle({ color: "#111827", weight: 2 });
          });
          layer.on("mouseout", () => {
            (layer as Leaflet.Path).setStyle(estiloRef.current(p));
          });
        },
      }).addTo(mapa.current);

      capa.current = nueva;

      if (nivelAnterior.current !== nivel) {
        const limites = nueva.getBounds();
        if (limites.isValid()) {
          mapa.current.fitBounds(limites, { padding: [24, 24] });
        }
        nivelAnterior.current = nivel;
      }
    })();

    return () => {
      cancelado = true;
    };
  }, [listo, datos, nivel]);

  useEffect(() => {
    if (!capa.current) return;
    capa.current.eachLayer((layer) => {
      const feature = (layer as Leaflet.GeoJSON).feature as GeoJSON.Feature | undefined;
      if (!feature?.properties) return;
      (layer as Leaflet.Path).setStyle(estiloRef.current(feature.properties as AtributosMapa));
    });
  }, [indicador, organizacion, seleccionado]);

  useEffect(() => {
    if (datos || !capa.current || !mapa.current) return;
    mapa.current.removeLayer(capa.current);
    capa.current = null;
    capasPorId.current.clear();
  }, [datos]);

  useEffect(() => {
    if (!foco || !mapa.current) return;
    const layer = capasPorId.current.get(foco.id);
    if (!layer) return;
    const limites = (layer as Leaflet.Polygon).getBounds();
    if (limites?.isValid()) {
      mapa.current.fitBounds(limites, { maxZoom: 9, padding: [40, 40] });
    }
    layer.openPopup();
  }, [foco]);

  const leyenda = useMemo(() => {
    if (!datos) return null;
    const nota = nivel === "prefecto" ? "Galápagos no elige prefecto." : undefined;
    if (organizacion) {
      return {
        tipo: "organizacion" as const,
        titulo: "Organización resaltada",
        items: [{ color: colorPartido(organizacion), etiqueta: organizacion }],
        nota,
      };
    }
    if (indicador !== "ganador") {
      const escala = ESCALAS[indicador];
      return {
        tipo: "numerico" as const,
        titulo: nombreIndicador(indicador),
        items: escala.etiquetas.map((etiqueta, i) => ({
          color: escala.colores[i],
          etiqueta,
        })),
        nota,
      };
    }

    const conteo = new Map<string, number>();
    for (const f of datos.features) {
      const org = f.properties.organizacion_1;
      if (org) conteo.set(org, (conteo.get(org) ?? 0) + 1);
    }
    const ordenadas = [...conteo.entries()].sort((a, b) => b[1] - a[1]);
    const top = ordenadas.slice(0, 7);
    const resto = ordenadas.slice(7).reduce((suma, [, n]) => suma + n, 0);
    return {
      tipo: "ganador" as const,
      titulo: "Ganador por organización",
      items: [
        ...top.map(([org, n]) => ({ color: colorPartido(org), etiqueta: `${org} (${n})` })),
        ...(resto > 0
          ? [
              {
                color:
                  "linear-gradient(90deg,#ef4444,#f59e0b,#10b981,#3b82f6,#8b5cf6)",
                etiqueta: `Otras ${resto} organizaciones (color propio)`,
              },
            ]
          : []),
      ],
      nota,
    };
  }, [datos, indicador, organizacion, nivel]);

  return (
    <div className="relative h-full min-h-[430px] overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
      <div ref={contenedor} className="h-full min-h-[430px] w-full" />
      {!datos && (
        <div className="absolute inset-0 z-[400] flex items-center justify-center bg-slate-50/80 text-sm text-slate-500">
          Cargando capa…
        </div>
      )}
      {leyenda && (
        <div className="pointer-events-none absolute right-3 top-3 z-[500] max-w-[260px] rounded-lg border border-slate-200 bg-white/95 p-3 text-[11px] shadow-lg backdrop-blur">
          <div className="mb-2 font-semibold text-slate-700">{leyenda.titulo ?? "Leyenda"}</div>
          <ul className="space-y-1">
            {leyenda.items.map((item) => (
              <li key={item.etiqueta} className="flex items-start gap-2">
                <span
                  className="mt-[2px] h-3 w-3 shrink-0 rounded-sm border border-black/10"
                  style={{ background: item.color }}
                />
                <span className="leading-tight text-slate-600">{item.etiqueta}</span>
              </li>
            ))}
          </ul>
          {leyenda.nota && (
            <p className="mt-2 border-t border-slate-200 pt-1.5 text-[10px] leading-snug text-slate-500">
              {leyenda.nota}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

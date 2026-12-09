import type { AtributosMapa, Indicador } from "@/lib/tipos";

export const COLORES_PARTIDO: Record<string, string> = {
  "MOVIMIENTO ACCION DEMOCRATICA NACIONAL, ADN": "#2563eb",
  "MOVIMIENTO DE UNIDAD PLURINACIONAL PACHAKUTIK": "#16a34a",
  "PARTIDO SOCIAL CRISTIANO": "#f59e0b",
  "PARTIDO AVANZA": "#9333ea",
  "MOVIMIENTO CENTRO DEMOCRÁTICO": "#0d9488",
  "PARTIDO SOCIALISTA ECUATORIANO": "#dc2626",
  "PARTIDO SOCIEDAD PATRIÓTICA 21 DE ENERO": "#db2777",
  "PARTIDO UNIDAD POPULAR": "#6b7280",
  "MOVIMIENTO CREO, CREANDO OPORTUNIDADES": "#ea580c",
  'MOVIMIENTO DE INTEGRACIÓN NUEVA GENTE EN ACCIÓN, "MINGA"': "#0891b2",
  "ALIANZA CIUDADANA": "#4f46e5",
  "MOVIMIENTO CAMINANTES": "#65a30d",
  "MOVIMIENTO FUTURO": "#c026d3",
  "MOVIMIENTO CRECER": "#0ea5e9",
  "FRENTE DE LUCHA PENINSULAR": "#ca8a04",
};

export const COLOR_OTROS = "#9ca3af";

/** Color estable para organizaciones sin color de marca definido. */
function colorPorNombre(nombre: string): string {
  let hash = 0;
  for (let i = 0; i < nombre.length; i += 1) {
    hash = (hash * 31 + nombre.charCodeAt(i)) % 360;
  }
  return `hsl(${hash} 62% 44%)`;
}

export function colorPartido(organizacion: string | null | undefined): string {
  if (!organizacion) return "#e5e7eb";
  return COLORES_PARTIDO[organizacion] ?? colorPorNombre(organizacion);
}

type Escala = {
  titulo: string;
  cortes: number[];
  colores: string[];
  etiquetas: string[];
};

export const ESCALAS: Record<Exclude<Indicador, "ganador">, Escala> = {
  participacion: {
    titulo: "Participación (%)",
    cortes: [70, 75, 80, 85, 90],
    colores: ["#d73027", "#fc8d59", "#fee08b", "#d9ef8b", "#91cf60", "#1a9850"],
    etiquetas: ["< 70", "70 – 75", "75 – 80", "80 – 85", "85 – 90", "≥ 90"],
  },
  margen: {
    titulo: "Margen de victoria (pp)",
    cortes: [2, 5, 10, 20, 40],
    colores: ["#ffffcc", "#c7e9b4", "#7fcdbb", "#41b6c4", "#2c7fb8", "#253494"],
    etiquetas: ["< 2", "2 – 5", "5 – 10", "10 – 20", "20 – 40", "≥ 40"],
  },
  pct_nulo: {
    titulo: "Votos nulos (%)",
    cortes: [3, 5, 7, 9, 11],
    colores: ["#fee5d9", "#fcae91", "#fb6a4a", "#de2d26", "#a50f15", "#67000d"],
    etiquetas: ["< 3", "3 – 5", "5 – 7", "7 – 9", "9 – 11", "≥ 11"],
  },
  pct_blanco: {
    titulo: "Votos en blanco (%)",
    cortes: [2, 4, 6, 8, 12],
    colores: ["#eff3ff", "#c6dbef", "#9ecae1", "#6baed6", "#3182bd", "#08519c"],
    etiquetas: ["< 2", "2 – 4", "4 – 6", "6 – 8", "8 – 12", "≥ 12"],
  },
  pct_pendientes: {
    titulo: "Actas pendientes (%)",
    cortes: [0.01, 1, 3, 6, 10],
    colores: ["#fff5eb", "#fee6ce", "#fdae6b", "#fd8d3c", "#e6550d", "#a63603"],
    etiquetas: ["0", "0 – 1", "1 – 3", "3 – 6", "6 – 10", "≥ 10"],
  },
};

export function valorIndicador(p: AtributosMapa, indicador: Indicador): number | null {
  if (indicador === "ganador") return null;
  const valor = p[indicador];
  return typeof valor === "number" ? valor : valor == null ? null : Number(valor);
}

export function colorIndicador(
  valor: number | null,
  indicador: Exclude<Indicador, "ganador">,
): string {
  if (valor == null || Number.isNaN(valor)) return "#e5e7eb";
  const escala = ESCALAS[indicador];
  const indice = escala.cortes.findIndex((corte) => valor < corte);
  return escala.colores[indice === -1 ? escala.colores.length - 1 : indice];
}

export function colorMapa(
  p: AtributosMapa,
  indicador: Indicador,
  organizacion: string,
  seleccionado: string | null,
): { fillColor: string; fillOpacity: number; weight: number; color: string } {
  const base = {
    color: seleccionado === p.id ? "#111827" : "#ffffff",
    weight: seleccionado === p.id ? 3 : 1,
    fillOpacity: 0.86,
  };

  if (organizacion) {
    const coincide = p.organizacion_1 === organizacion;
    return {
      ...base,
      fillColor: coincide ? colorPartido(p.organizacion_1) : "#e5e7eb",
      fillOpacity: coincide ? 0.92 : 0.28,
      weight: coincide ? 2 : base.weight,
    };
  }

  if (indicador === "ganador") {
    return { ...base, fillColor: colorPartido(p.organizacion_1) };
  }

  return { ...base, fillColor: colorIndicador(valorIndicador(p, indicador), indicador) };
}

export const formatoNumero = new Intl.NumberFormat("es-EC");
export const formatoPorcentaje = (valor: number | null | undefined, decimales = 2) =>
  valor == null || Number.isNaN(Number(valor))
    ? "—"
    : `${Number(valor).toFixed(decimales)} %`;
export const formatoEntero = (valor: number | null | undefined) =>
  valor == null || Number.isNaN(Number(valor)) ? "—" : formatoNumero.format(Number(valor));
export const formatoPuntos = (valor: number | null | undefined) =>
  valor == null || Number.isNaN(Number(valor)) ? "—" : `${Number(valor).toFixed(1)} pp`;

export function nombreIndicador(indicador: Indicador): string {
  if (indicador === "ganador") return "Ganador";
  return ESCALAS[indicador].titulo;
}

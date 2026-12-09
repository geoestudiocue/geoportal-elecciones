import type { CapaMapa, Candidato, Nivel, Rankings } from "@/lib/tipos";

async function pedir<T>(url: string, signal?: AbortSignal): Promise<T> {
  const respuesta = await fetch(url, { cache: "no-store", signal });
  if (!respuesta.ok) {
    throw new Error(`No se pudo cargar ${url} (${respuesta.status})`);
  }
  return respuesta.json() as Promise<T>;
}

export function cargarCapa(nivel: Nivel, signal?: AbortSignal): Promise<CapaMapa> {
  return pedir<CapaMapa>(`/api/capas/${nivel === "alcalde" ? "cantones" : "provincias"}`, signal);
}

export function cargarRankings(signal?: AbortSignal): Promise<Rankings> {
  return pedir<Rankings>("/api/rankings", signal);
}

export function cargarCandidatos(
  nivel: Nivel,
  id: string,
  signal?: AbortSignal,
): Promise<Candidato[]> {
  const dignidad = nivel === "alcalde" ? "ALCALDE" : "PREFECTO Y VICEPREFECTO";
  const parametros = new URLSearchParams({ dignidad, id });
  return pedir<Candidato[]>(`/api/resultados?${parametros.toString()}`, signal);
}

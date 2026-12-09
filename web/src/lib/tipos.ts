export type Nivel = "alcalde" | "prefecto";

export type Indicador =
  | "ganador"
  | "participacion"
  | "margen"
  | "pct_nulo"
  | "pct_blanco"
  | "pct_pendientes";

export type AtributosMapa = {
  id: string;
  provincia: string;
  canton?: string;
  candidato_1: string | null;
  organizacion_1: string | null;
  votos_1: number | null;
  porc_1: number | null;
  candidato_2: string | null;
  organizacion_2: string | null;
  votos_2: number | null;
  porc_2: number | null;
  n_opciones: number | null;
  votos_validos: number | null;
  electores: number | null;
  sufragantes: number | null;
  participacion: number | null;
  margen: number | null;
  pct_nulo: number | null;
  pct_blanco: number | null;
  actas_validas: number | null;
  actas_pendientes: number | null;
  pct_pendientes: number | null;
};

export type FeatureMapa = {
  type: "Feature";
  geometry: GeoJSON.Geometry;
  properties: AtributosMapa;
};

export type CapaMapa = {
  type: "FeatureCollection";
  features: FeatureMapa[];
};

export type RankingAlcalde = {
  id: string;
  territorio: string;
  provincia: string;
  candidato_1: string;
  organizacion_1: string;
  votos_1: number;
  porc_1: number;
  candidato_2: string;
  organizacion_2: string;
  porc_2: number;
  margen: number;
  participacion: number;
  electores: number;
  actas_pendientes: number;
};

export type RankingPrefecto = Omit<RankingAlcalde, "provincia">;

export type Organizacion = {
  organizacion: string;
  alcaldias: number;
  prefecturas: number;
  votos_alcalde: number;
  votos_prefecto: number;
  votos_totales: number;
};

export type ResumenNacional = {
  dignidad: "ALCALDE" | "PREFECTO";
  territorios: number;
  electores: number;
  sufragantes: number;
  votos_validos: number;
  nulos: number;
  blancos: number;
  participacion: number;
};

export type Rankings = {
  alcaldes: RankingAlcalde[];
  prefectos: RankingPrefecto[];
  organizaciones: Organizacion[];
  nacional: ResumenNacional[];
};

export type Candidato = {
  puesto: number;
  candidato: string;
  organizacion: string;
  votos: number;
  porcentaje: number;
};

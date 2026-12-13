// Same shape the admin panel publishes in data/<region>/cortes.json and lugares.json.
export type EstadoCorte = 'programado' | 'modificado' | 'cancelado';

export type Corte = {
  id: string;
  region: string; // "cauca"
  municipio: string; // catalog name, "Popayán"
  municipioId: string; // catalog id, "popayan"
  /** Names to show: the catalog's spelling when the place is known, else the file's text. */
  sectores: string[];
  /** Aligned with `sectores`: the catalog id, or null when the place is not in the catalog. */
  sectorIds: (string | null)[];
  inicio: string; // ISO 8601 with offset, e.g. 2026-12-15T08:00:00-05:00
  fin: string;
  motivo: string;
  circuito?: string;
  estado: EstadoCorte;
  fuenteUrl: string;
};

export type Publicacion = {
  revisado: string; // ISO: when the admin last published
  cortes: Corte[];
};

export type TipoLugar = 'barrio' | 'vereda';

export type Lugar = { id: string; nombre: string; tipo: TipoLugar };

export type Municipio = { id: string; nombre: string; sectores: Lugar[] };

export type Catalogo = {
  version: number;
  region: string;
  nombre: string;
  actualizado: string | null;
  municipios: Municipio[];
};

/** What the user picked, with names kept so the app can show them before the catalog loads. */
export type Eleccion = { id: string; nombre: string };

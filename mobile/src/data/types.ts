// Same shape the scraper will publish in data/<region>/cortes.json.
export type EstadoCorte = 'programado' | 'modificado' | 'cancelado';

export type Corte = {
  id: string;
  region: string; // "cauca"
  municipio: string; // "Popayán"
  sectores: string[]; // barrios / veredas afectados
  inicio: string; // ISO 8601 with offset, e.g. 2026-12-15T08:00:00-05:00
  fin: string;
  motivo: string;
  circuito?: string;
  estado: EstadoCorte;
  fuenteUrl: string;
};

export type Publicacion = {
  revisado: string; // ISO: when the scraper last read the source
  cortes: Corte[];
};

export type Municipio = {
  nombre: string;
  barrios: string[];
};

import { Corte, Publicacion } from './types';

// Realistic sample data, generated relative to today so the app always has upcoming outages.
// Replaced by the published cortes.json in phase 4.
const FUENTE = 'https://www.ceoesp.com.co/mantenimientos-programados';

function at(dayOffset: number, hour: number, minute = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

type Seed = Omit<Corte, 'id' | 'region' | 'fuenteUrl' | 'inicio' | 'fin'> & {
  dia: number;
  desde: [number, number?];
  hasta: [number, number?];
};

const SEEDS: Seed[] = [
  { municipio: 'Popayán', dia: 1, desde: [8], hasta: [14], estado: 'programado', circuito: 'Circuito Popayán 12',
    sectores: ['Bello Horizonte', 'La Paz', 'Pandiguando', 'El Recuerdo'],
    motivo: 'Cambio de transformador y mantenimiento de redes de media tensión.' },
  { municipio: 'Popayán', dia: 3, desde: [7], hasta: [16], estado: 'programado', circuito: 'Circuito Popayán 4',
    sectores: ['Centro', 'Bolívar', 'Santa Inés', 'Junín'],
    motivo: 'Poda de árboles cercanos a la red.' },
  { municipio: 'Popayán', dia: 3, desde: [13], hasta: [17, 30], estado: 'modificado', circuito: 'Circuito Popayán 9',
    sectores: ['Lomas de Granada', 'La Esmeralda'],
    motivo: 'Reemplazo de postes. El horario cambió: antes era de 9:00 a. m. a 1:00 p. m.' },
  { municipio: 'Popayán', dia: 5, desde: [6], hasta: [12], estado: 'programado', circuito: 'Circuito Popayán 12',
    sectores: ['Bello Horizonte', 'Pubenza', 'Valencia', 'Modelo', 'Tulcán', 'Camilo Torres'],
    motivo: 'Mantenimiento preventivo de la subestación.' },
  { municipio: 'Popayán', dia: 6, desde: [9], hasta: [15], estado: 'cancelado', circuito: 'Circuito Popayán 7',
    sectores: ['Yanaconas', 'El Uvo'],
    motivo: 'Instalación de reconectador.' },
  { municipio: 'Timbío', dia: 0, desde: [6], hasta: [23], estado: 'programado', circuito: 'Circuito Timbío 1',
    sectores: ['Centro', 'La Paz', 'Las Cruces'],
    motivo: 'Normalización de redes.' },
  { municipio: 'Santander de Quilichao', dia: 2, desde: [8], hasta: [12], estado: 'programado',
    sectores: ['El Porvenir', 'Los Samanes', 'Villa del Sur'],
    motivo: 'Mantenimiento de redes.' },
  { municipio: 'Piendamó', dia: 4, desde: [10], hasta: [15], estado: 'programado',
    sectores: ['Tunía', 'San José'],
    motivo: 'Cambio de aisladores.' },
];

export function mockPublicacion(): Publicacion {
  const revisado = new Date(Date.now() - 12 * 60 * 1000).toISOString();
  return {
    revisado,
    cortes: SEEDS.map(({ dia, desde, hasta, ...rest }, i) => ({
      ...rest,
      id: `cauca-${i + 1}`,
      region: 'cauca',
      inicio: at(dia, desde[0], desde[1] ?? 0),
      fin: at(dia, hasta[0], hasta[1] ?? 0),
      fuenteUrl: FUENTE,
    })),
  };
}

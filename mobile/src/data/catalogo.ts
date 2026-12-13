import { Municipio } from './types';

// Neighborhood catalog. Starts with a subset; the scraper phase will grow it from the published notices.
// Ordered by population so the most likely choice is near the top.
export const MUNICIPIOS: Municipio[] = [
  {
    nombre: 'Popayán',
    barrios: [
      'Alfonso López', 'Bello Horizonte', 'Bolívar', 'Calicanto', 'Camilo Torres', 'Centro',
      'Chapinero', 'El Recuerdo', 'El Uvo', 'José María Obando', 'Junín', 'La Esmeralda',
      'La Ladera', 'La Paz', 'Las Ferias', 'Lomas de Granada', 'Los Hoyos', 'María Occidente',
      'Modelo', 'Moscopán', 'Pandiguando', 'Pubenza', 'Santa Inés', 'Tulcán', 'Valencia', 'Yanaconas',
    ],
  },
  {
    nombre: 'Santander de Quilichao',
    barrios: ['Centro', 'El Porvenir', 'La Esperanza', 'Los Samanes', 'Morales Duque', 'Niño Jesús de Praga', 'San Bernabé', 'Villa del Sur'],
  },
  {
    nombre: 'Puerto Tejada',
    barrios: ['Centro', 'El Jardín', 'La Esperanza', 'Las Dos Aguas', 'Mira Flores', 'Granada'],
  },
  {
    nombre: 'Piendamó',
    barrios: ['Centro', 'El Recreo', 'La Esperanza', 'San José', 'Tunía', 'Villa Nueva'],
  },
  {
    nombre: 'El Tambo',
    barrios: ['Centro', 'El Libertador', 'La Paz', 'San Rafael', 'Villa Hermosa'],
  },
  {
    nombre: 'Timbío',
    barrios: ['Centro', 'El Encanto', 'La Paz', 'Las Cruces', 'San Pedro', 'Urbanización Los Andes'],
  },
  {
    nombre: 'Silvia',
    barrios: ['Centro', 'El Recuerdo', 'La Estrella', 'Santa Lucía', 'Pueblito'],
  },
];

export function barriosDe(municipio: string | null): string[] {
  return MUNICIPIOS.find((m) => m.nombre === municipio)?.barrios ?? [];
}

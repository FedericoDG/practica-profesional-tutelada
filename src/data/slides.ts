/**
 * Single source of truth for slide order, numbering and labels.
 * If a slide is added: add it here (in position) and in src/pages/index.astro.
 */

export type SlideKind = 'panorama' | 'tecnica' | 'producto' | 'idea' | 'cierre';

export interface SlideMeta {
  /** Must match the `id` passed to <Slide /> */
  id: string;
  /** Label shown in the sheet header, the data block and the index */
  title: string;
  /** Slide type: drives the stamp label and colour */
  kind: SlideKind;
}

export const slides: SlideMeta[] = [
  { id: 'portada', title: 'Panorama · MOFI', kind: 'panorama' },
  { id: 'problema', title: 'El problema', kind: 'panorama' },
  { id: 'propuesta', title: 'Qué construimos', kind: 'panorama' },
  { id: 'stack', title: 'Stack y decisiones', kind: 'tecnica' },
  { id: 'arquitectura', title: 'Arquitectura del sistema', kind: 'tecnica' },
  { id: 'capas', title: 'Capas de la API', kind: 'tecnica' },
  { id: 'haversine', title: 'El primer intento: Haversine', kind: 'tecnica' },
  { id: 'datos', title: 'Modelo de datos · PostGIS', kind: 'tecnica' },
  { id: 'identidad', title: 'Identidad y verificación', kind: 'tecnica' },
  { id: 'firebase', title: 'Firebase · identidad sin fricción', kind: 'tecnica' },
  { id: 'flujo', title: 'El circuito del oficio', kind: 'producto' },
  { id: 'chat', title: 'El chat · de la búsqueda a la visita', kind: 'producto' },
  { id: 'visita', title: 'La visita con código', kind: 'idea' },
  { id: 'resena', title: 'La reseña firme', kind: 'idea' },
  { id: 'confianza', title: 'Confianza y moderación', kind: 'producto' },
  { id: 'comercios', title: 'Comercios en el mapa', kind: 'idea' },
  { id: 'negocio', title: 'Suscripción base + extras', kind: 'idea' },
  { id: 'tiendas', title: 'El problema de las tiendas', kind: 'producto' },
  { id: 'cobro', title: 'Cobrar fuera de la app', kind: 'idea' },
  { id: 'operacion', title: 'Operación y panel', kind: 'producto' },
  { id: 'servicios', title: 'Los servicios externos', kind: 'tecnica' },
  { id: 'ci', title: 'CI y despliegue automático', kind: 'tecnica' },
  { id: 'infra', title: 'Infraestructura y entrega', kind: 'tecnica' },
  { id: 'deuda', title: 'Lo que falta', kind: 'cierre' },
  { id: 'cierre', title: 'Cierre', kind: 'cierre' },
];

export const totalSlides = slides.length;

/** Numero de rotulo (1-based) dentro de su tipo: "Decisión técnica · 02". */
export function kickerNumber(id: string): string {
  const kind = slideMeta(id).kind;
  const sameKind = slides.filter((s) => s.kind === kind);
  const n = sameKind.findIndex((s) => s.id === id) + 1;
  return String(n).padStart(2, '0');
}

/** 1-based slide number for an id. */
export function slideNumber(id: string): number {
  const i = slides.findIndex((s) => s.id === id);
  if (i < 0) throw new Error(`Diapositiva desconocida: "${id}". Revisa src/data/slides.ts`);
  return i + 1;
}

export function slideMeta(id: string): SlideMeta {
  const meta = slides.find((s) => s.id === id);
  if (!meta) throw new Error(`Diapositiva desconocida: "${id}". Revisa src/data/slides.ts`);
  return meta;
}

/** Fixed project record: used on the cover, the index and the closing slide. */
export const project = {
  name: 'MOFI',
  longName: 'Mercado de Oficios',
  claim: 'Aplicación para conseguir profesionales que resuelvan problemas del hogar.',
  chair: 'Práctica Profesional Tutelada',
  career: 'Tecnicatura Universitaria en Desarrollo de Software',
  university: 'Universidad de La Punta',
  authors: 'Federico González · Joaquín Gómez',
  version: '1.0',
  platform: 'Android · iOS · web',
  repos: 'servicios-web · servicios-mobile',
} as const;

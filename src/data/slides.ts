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
  { id: 'flujo', title: 'El circuito y el chat', kind: 'producto' },
  { id: 'negocio', title: 'Modelo de negocio', kind: 'idea' },
  { id: 'tiendas', title: 'El problema de las tiendas', kind: 'producto' },
  { id: 'stack', title: 'Stack y decisiones', kind: 'tecnica' },
  { id: 'arquitectura', title: 'Arquitectura del sistema', kind: 'tecnica' },
  { id: 'firebase', title: 'Firebase · identidad sin fricción', kind: 'tecnica' },
  { id: 'haversine', title: 'El primer intento: Haversine', kind: 'tecnica' },
  { id: 'datos', title: 'Modelo de datos · PostGIS', kind: 'tecnica' },
  { id: 'ci', title: 'CI y despliegue automático', kind: 'tecnica' },
  { id: 'deuda', title: 'Lo que falta', kind: 'cierre' },
  { id: 'cierre', title: 'Cierre', kind: 'cierre' },
];

export const annexSlides: SlideMeta[] = [
  { id: 'operacion', title: 'Operación y panel', kind: 'producto' },
  { id: 'capas', title: 'Capas de la API', kind: 'tecnica' },
];

export const totalSlides = slides.length;

function collectionFor(id: string): SlideMeta[] {
  if (slides.some((s) => s.id === id)) return slides;
  if (annexSlides.some((s) => s.id === id)) return annexSlides;
  throw new Error(`Diapositiva desconocida: "${id}". Revisa src/data/slides.ts`);
}

export function isAnnexSlide(id: string): boolean {
  return annexSlides.some((s) => s.id === id);
}

export function slideTotal(id: string): number {
  return collectionFor(id).length;
}

/** Numero de rotulo (1-based) dentro de su tipo: "Decisión técnica · 02". */
export function kickerNumber(id: string): string {
  const list = collectionFor(id);
  const kind = slideMeta(id).kind;
  const sameKind = list.filter((s) => s.kind === kind);
  const n = sameKind.findIndex((s) => s.id === id) + 1;
  return String(n).padStart(2, '0');
}

/** 1-based slide number for an id. */
export function slideNumber(id: string): number {
  const list = collectionFor(id);
  const i = list.findIndex((s) => s.id === id);
  return i + 1;
}

export function slideMeta(id: string): SlideMeta {
  const list = collectionFor(id);
  const meta = list.find((s) => s.id === id);
  if (!meta) throw new Error(`Diapositiva desconocida: "${id}". Revisa src/data/slides.ts`);
  return meta;
}

/** Fixed project record: used on the cover, the index and the closing slide. */
export const project = {
  name: 'MOFI',
  longName: 'Mercado de Oficios',
  claim: 'Aplicación para encontrar profesionales que resuelvan problemas del hogar.',
  chair: 'Práctica Profesional Tutelada',
  professor: 'Lic. Viviana Gasull',
  career: 'Tecnicatura Universitaria en Desarrollo de Software',
  university: 'Universidad de La Punta',
  authors: 'Federico González · Joaquín Gómez',
  version: '1.0',
  platform: 'Android · iOS · web',
  repos: 'servicios-web · servicios-mobile',
} as const;

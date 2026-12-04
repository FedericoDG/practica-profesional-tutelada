# MOFI · Planos de obra

Sitio de presentación **100 % estático** (Astro) de **MOFI — Mercado de Oficios**,
la aplicación para conseguir profesionales que resuelvan problemas del hogar.

Estética de plano técnico en tema claro: retícula, líneas finas, medidas, sellos y
bloque de datos. El contenido es de app móvil (pantallas, flujos, sistema), no de
obra. Se recorre como una presentación: una diapositiva por pantalla.

Contexto: app real, cliente real, desarrollada en el marco de la materia
**Práctica Profesional Tutelada** de la **Tecnicatura Universitaria en Desarrollo
de Software**, **Universidad de La Punta**.

## Uso

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # genera dist/ (HTML, CSS y fuentes locales)
npm run preview  # sirve dist/
```

El contenido de `dist/` se puede publicar en cualquier hosting de archivos: no
necesita servidor, ni API, ni variables de entorno.

## Navegación

| Acción | Tecla |
| --- | --- |
| Diapositiva siguiente | `→` `↓` `PageDown` `Espacio` |
| Diapositiva anterior | `←` `↑` `PageUp` |
| Primera / última | `Inicio` / `Fin` |
| Ir a una diapositiva | clic en la barra lateral derecha |

También hay botones en la barra inferior. La URL guarda la diapositiva: `#/12`.
Para exportar a PDF: `Ctrl/Cmd + P` (una diapositiva por página, A4 horizontal).

## Estructura

```
src/
  data/slides.ts          # orden, numeración y rótulo de las 25 diapositivas (fuente única)
  layouts/Deck.astro      # documento, navegación, progreso, estilos de impresión
  components/
    Slide.astro           # marco + encabezado + bloque de datos
    TitleBlock.astro      # bloque de datos (proyecto, diapositiva, plataforma, autores)
    MobileScreens.astro   # tres pantallas de la app en wireframe (SVG)
    ArchDiagram.astro     # esquema de arquitectura (SVG)
    slides/*.astro        # una diapositiva por componente
  styles/blueprint.css    # tokens y utilidades del sistema "plano técnico"
odd/tasks/mofi-deck.md    # documento de la feature (specs, tareas, bitácora)
```

### Agregar o reordenar diapositivas

1. Editar el arreglo `slides` en `src/data/slides.ts`.
2. Importar y renderizar el componente en `src/pages/index.astro`, en el mismo orden.

La numeración, el rótulo del encabezado y el bloque de datos se derivan de
`slides.ts`: no hay números escritos a mano.

## Verificación visual

`node scripts/shoot.mjs <url> <carpeta> [diapositivas...]` levanta Chrome headless por
CDP, mide cada diapositiva (alto, desborde interno, desborde horizontal) e imprime
capturas.
Con `SHOT_W`/`SHOT_H` se cambia el viewport, por ejemplo `SHOT_W=1366 SHOT_H=768`.

## Contenido

Todo dato proviene de los repositorios de la aplicación
(`servicios-web`, `servicios-mobile`). Lo inferido está marcado como lectura del
equipo o declarado como deuda. Las diapositivas de producto que fueron idea de los
autores llevan el sello **Idea del equipo**.

Los autores se configuran en `src/data/slides.ts` (`project.authors`).

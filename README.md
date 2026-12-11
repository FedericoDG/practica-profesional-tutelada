# MOFI · Planos de obra

Presentación **100 % estática** (Astro) de **MOFI — Mercado de Oficios**, la
aplicación para conseguir profesionales que resuelvan problemas del hogar.

Se recorre como una presentación: una lámina a pantalla completa por diapositiva,
con estética de plano técnico en tema claro (retícula, escalímetro perimetral,
líneas de cota, sellos y cajetín). El contenido es de app móvil —pantallas,
flujos, sistema—, no de obra. Todo dato sale de los repositorios reales de la
aplicación: lo que no está verificado se marca como lectura del equipo o como
deuda.

## Contexto académico

| | |
| --- | --- |
| Materia | Práctica Profesional Tutelada |
| Carrera | Tecnicatura Universitaria en Desarrollo de Software |
| Universidad | Universidad de La Punta |
| Profesora | Lic. Viviana Gasull |
| Autores | Federico González · Joaquín Gómez |
| Cliente | MOFI · cliente real |

La aplicación que se presenta es real y se desarrolló en el marco de esta
materia. La presentación documenta las decisiones técnicas tomadas, con la
alternativa descartada y el motivo de cada una.

## Requisitos

- **Node.js 22.23.4 o superior** (lo exige Astro 7; con `node -v` se verifica).
- **npm 9.6.5 o superior** (viene con Node).
- No hace falta base de datos, servidor, API ni variables de entorno: el sitio es
  estático y las fuentes se sirven desde el propio proyecto.

## Levantar el proyecto

```bash
# 1. Pararse en la carpeta del proyecto
cd diapositivas

# 2. Instalar dependencias (una sola vez, o cuando cambie package.json)
npm install

# 3. Levantar el servidor de desarrollo
npm run dev
```

La terminal muestra la URL, por defecto:

```
http://localhost:4321/
```

Abrir esa dirección en el navegador y recorrer las 24 láminas con las flechas.
El servidor recarga solo al guardar cambios. Para cortarlo: `Ctrl + C`.

### Generar la versión definitiva

```bash
npm run build     # escribe el sitio en dist/
npm run preview   # sirve dist/ para verlo tal como queda publicado
```

`dist/` es HTML, CSS y fuentes locales: se puede subir a cualquier hosting de
archivos (Netlify, Vercel, GitHub Pages, un Apache cualquiera) sin configuración
extra. `npm run build` no necesita red.

### Exportar a PDF

Con el sitio abierto, `Ctrl/Cmd + P` → *Guardar como PDF*. La hoja de estilos de
impresión cambia a A4 horizontal y deja una lámina por página, sin la barra de
navegación.

### Si el puerto está ocupado

```bash
npm run dev -- --port 4400
```

## Navegación

| Acción | Tecla |
| --- | --- |
| Lámina siguiente | `→` `↓` `PageDown` `Espacio` |
| Lámina anterior | `←` `↑` `PageUp` |
| Primera / última | `Inicio` / `Fin` |
| Índice de láminas | `I` |
| Pantalla completa | `F` |
| Cerrar ventana o panel | `Esc` |

También hay botones en la barra inferior, y la barra lateral derecha lleva a
cualquier lámina. La URL guarda la lámina actual: `#/12` abre la número 12.

### Herramientas para la defensa en vivo

| Acción | Tecla |
| --- | --- |
| Puntero láser | `L` (de nuevo para apagar) |
| Cronómetro | `T` (pausa / reanuda) |
| Reiniciar cronómetro | `Shift + T` |
| Ayuda de atajos | `H` o `?` |
| Vista general en grilla | `O` |

Los diagramas se amplían con un clic. Dentro del visor: `+` / `-` / `0` para
zoom y arrastre para desplazar; `Esc` cierra.

## Scripts

| Comando | Qué hace |
| --- | --- |
| `npm install` | Instala dependencias |
| `npm run dev` / `npm start` | Servidor de desarrollo con recarga en caliente |
| `npm run build` | Genera el sitio estático en `dist/` |
| `npm run preview` | Sirve `dist/` localmente |
| `npm run check` | Chequeo de tipos y plantillas de Astro |

## Estructura

```
src/
  data/slides.ts          # orden, numeración y rótulo de las 24 láminas (fuente única)
  layouts/Deck.astro      # documento, navegación, progreso, estilos de impresión
  pages/index.astro       # arma la presentación en el orden de slides.ts
  styles/blueprint.css    # tokens y utilidades del sistema "plano técnico"
  scripts/
    deck-motion.ts        # transiciones entre láminas (GSAP)
    presenter-tools.ts    # láser, cronómetro, ayuda, vista general
    diagram-lightbox.ts   # ampliación de diagramas
  components/
    Slide.astro           # marco + encabezado + cajetín
    TitleBlock.astro      # cajetín de datos (proyecto, lámina, plataforma, autores)
    slides/*.astro        # una lámina por componente
    *.astro               # diagramas y pantallas en SVG
public/                   # archivos servidos tal cual
scripts/shoot.mjs         # verificación visual headless
odd/tasks/mofi-deck.md    # documento de la feature: specs, tareas y bitácora
```

### Agregar o reordenar láminas

1. Editar el arreglo `slides` en `src/data/slides.ts`.
2. Importar y renderizar el componente en `src/pages/index.astro`, en el mismo orden.

La numeración, el rótulo del encabezado y el cajetín se derivan de `slides.ts`:
no hay números escritos a mano.

## Verificación visual

`node scripts/shoot.mjs <url> <carpeta> [láminas...]` levanta Chrome headless por
CDP, mide cada lámina (alto, desborde interno, desborde horizontal) e imprime
capturas.

```bash
npm run build && npm run preview &     # o npm run dev en otra terminal
node scripts/shoot.mjs http://localhost:4321/ /tmp/laminas 8 9 13 23
SHOT_W=1366 SHOT_H=768 node scripts/shoot.mjs http://localhost:4321/ /tmp/laminas 6
```

`SHOT_W` y `SHOT_H` cambian el viewport (por defecto 1600×1000). Conviene medir al
menos en 1600×1000 y 1366×768: el mazo ajusta el tamaño de fuente de cada lámina
para que entre completa.

## Contenido y criterio

Todo dato proviene de los repositorios de la aplicación (`servicios-web`,
`servicios-mobile`). Lo inferido está marcado como lectura del equipo o
declarado como deuda. Las láminas de producto que fueron idea de los autores
llevan el sello **Idea del equipo**.

Los autores, la versión y la plataforma se configuran en `src/data/slides.ts`
(`project`).

## Documentación del trabajo

`odd/tasks/mofi-deck.md` es el documento de la feature: los requisitos citados
textualmente (`## Specs`), el plan de trabajo (`## Tasks`) y la bitácora de
decisiones y correcciones (`## Log`). Sirve para reconstruir por qué cada lámina
dice lo que dice.

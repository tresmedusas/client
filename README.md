# Tres Medusas — landing

Landing inicial de Tres Medusas, hecha con [Essentia](https://github.com/urielri/essentia) (Svelte 5 + Threlte + three.js): lo que se ve se dibuja en la GPU (vidrio, fondo de papel, texto SDF) y el HTML prerenderizado queda para SEO, accesibilidad y como versión sin WebGL.

## Desarrollo

```bash
npm install
```

```bash
npm run dev
```

```bash
npm run build
```

`npm run build` deja el sitio estático en `build/` (adapter-static): se publica en cualquier hosting estático (Vercel, Netlify, Cloudflare Pages). `npm test` corre los tests del layout y `npm run check` el chequeo de tipos.

## Dónde se cambia cada cosa

| Qué | Dónde |
| --- | --- |
| Textos, links, correo, LinkedIn, Calendly, equipo y proyectos | `src/lib/content.ts` (única fuente: la usan el HTML y el canvas; los placeholders están marcados con TODO) |
| Colores, fuentes y logo | `src/lib/tokens.ts`; fuentes (Lato) en `static/fonts/`, logo en `static/brand/` |
| Fondo: papel liso | `src/lib/scene/backdrop.frag.glsl` |
| Comportamiento de las escenas (rueda, arrastre, teclado) | `src/lib/scene/deck.svelte.ts` y `deck-logic.ts` |
| Entrada del contenido (los títulos palabra por palabra, lo demás en bloques): tiempos, cuánto sube y cuándo arranca | `ENTRANCE_LOOK` en `src/lib/scene/entrance.ts`; el reloj de cada escena, `entrance.svelte.ts` y `scene-slot.svelte` |
| Hero: tamaño del titular, separaciones y lugar de la figura | `HERO_LOOK` en `src/lib/scene/hero-look.ts` (lo usa `heroLayout()` en `layout.ts`); tiempos de la rotación, `HEADLINE_TIMING` en `headline.ts`; la figura, `LOOK` en `figures/hero.ts`. Se ajustan en vivo en la pestaña «Hero» del banco de pruebas (`npm run dev`) |
| Cómo trabajamos: cuánto scroll lleva cada etapa y cómo se ve la figura | `HOW_LOOK` en `src/lib/scene/how-work-look.ts`; las piezas y sus etapas, `figures/pieces.ts`; los cuadros de la capa semántica, `static/figures/como-trabajamos-*.webp` (son capturas de la figura: si cambia, hay que volver a exportarlos) |
| Casos de éxito de la home: la fila de casos del showcase, con título y botón | La fila que se dibuja, `src/lib/scene/case-row.svelte` (la misma del showcase); los gestos de costado y dónde se acomoda, `case-row.ts` y `case-row.svelte.ts`; el tamaño de la escena y el vidrio, `CASES_LOOK` en `success-cases.ts` (se ajusta en la pestaña «Casos home» del banco de pruebas, `npm run dev`); el botón, `SUCCESS_CASES.more` en `content.ts`; en el HTML, `src/lib/case-list.svelte` |
| Casos: datos de la card y de la portada, y cuerpo de su página | `SHOWCASE.projects` en `src/lib/content.ts` y `CASES` en `src/lib/cases.ts` (aparte, para que no entre al primer JS); el color del cliente, `CASE_COLOR` en `tokens.ts`; las imágenes, `static/casos/`, y los videos, `static/casos/video/` (no se versionan), los dos con sus versiones para teléfonos (`<nombre>-small`, `-tall` y `-square`); la figura de «Cómo lo hicimos» de cada caso, `src/lib/scene/figures/cases/` |
| Historia de un caso: cuánto scroll lleva cada paso y cómo se mueven las capturas | `STAGE_LOOK` en `src/lib/scene/case-stage.ts` |
| Adónde vuelve la página de un caso (la home o el showcase) | `src/lib/case-origin.svelte.ts`, que fija `src/routes/+layout.svelte` |
| Logo animado del hero, lente del botón, franja de luz y grano | `src/lib/scene/hero-logo.svelte` (anima `static/brand/medusa-s.svg`), `prism-beams.glsl` (los haces), `prism-ring.frag.glsl` (lente del botón, con la flecha y el aro) y `hero-edge.svelte` + `prism-edge.frag.glsl` (franja de arriba y grano) |
| Modal de un fundador: bio y empresas donde trabajó | La bio y las empresas, `ABOUT.founders` y `COMPANIES` en `content.ts`; los íconos, `static/companies/`; el modal, `src/lib/founder-dialog.svelte`, y su haz, `light-beam.ts` |
| Estilo sin WebGL | `src/app.css` |

## Páginas

- `/`: Hero, Cómo trabajamos, Casos de éxito, Nosotros y Contacto.
- `/showcase`: apertura con el índice, un proyecto por escena y cierre.
- `/showcase/{id}`: un caso, en siete escenas: Portada, Resumen, Historia, Proceso, Preguntas, Siguiente caso y cierre (`CASE_SCENES`). El proceso es la escena de «Cómo trabajamos» con los pasos y el color del caso.

## Cómo funciona

1. Cada ruta renderiza su contenido como HTML semántico (prerenderizado en el build): una `<section>` por escena.
2. Si el navegador tiene WebGL 2, ese HTML queda oculto pero accesible, y el layout carga la escena (`src/lib/scene/stage.svelte`) con un `import()` dinámico: three y Essentia no entran al primer JS. El stage vive en el layout, así que pasar de la home al showcase no recrea el contexto WebGL.
3. Cada página es un deck de escenas a pantalla completa. La rueda, el arrastre y el teclado pasan de una a otra con una transición de profundidad: las escenas se cruzan con parallax por capas y el fondo es papel blanco liso, sin partículas. Una escena que no entra en la ventana (en un teléfono) scrollea adentro antes de pasar a la siguiente. La URL sigue a la escena (`/#nosotros`), y Tab recorre los links reales del HTML: la escena lleva su sección a la vista y dibuja el foco.
4. Sin WebGL 2 o si la escena falla, se ve el HTML con `src/app.css`.

Costo por frame: el logo del hero y la luz de su botón se animan solo mientras el hero está en pantalla (y nunca con `prefers-reduced-motion` o con la pestaña oculta). En las demás escenas se redibuja solo durante una transición. Hay dos niveles de captura de vidrio: el contenido (z = 1) y la navbar (z = 10).

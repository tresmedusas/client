# Estándares de diseño — Tres Medusas

Las reglas visuales que todo componente respeta, en la escena 3D y en la capa
semántica. Los valores salen del código: si una regla y el código no coinciden,
manda el código y se corrige este documento.

- Colores, fuentes y logo: [`src/lib/tokens.ts`](src/lib/tokens.ts) (`PALETTE`, `FONT`, `LOGO`).
- Figuras: `FIGURE` en el mismo archivo.
- Lead-in: [`src/lib/lead-in.ts`](src/lib/lead-in.ts), [`scene/lead-in-text.svelte`](src/lib/scene/lead-in-text.svelte) y [`lead-in.svelte`](src/lib/lead-in.svelte).

La identidad todavía no está cerrada. **No hay color de marca definido: por
ahora el brand es el blanco.** No se introduce ningún color, ni azul ni otro,
hasta que la identidad lo defina; los casos llevan el de su cliente, y nada
más que ellos (§1). Los tokens se llaman `brand*` para que ese día
cambie solo `tokens.ts`.

## 1. Identidad

| Token        | Valor     | Uso                                                                 |
| ------------ | --------- | ------------------------------------------------------------------- |
| `paper`      | `#FFFFFF` | El fondo: papel blanco puro y liso, sin grano ni tintes de color.   |
| `paperFooter` | `#FCFCFC` | El fondo del pie, y de nada más (pedido del usuario, 2026-11-30). |
| `ink`        | `#111111` | Títulos, lead-ins, texto que se lee primero.                        |
| `muted`      | `#5C6166` | Cuerpo de párrafo después del lead-in, etiquetas, metadatos.        |
| `brand`      | `#FFFFFF` | La luz: el botón principal y los vidrios destacados. Blanco puro, el mismo del papel: se separa con vidrio, borde o sombra. |
| `brandLight` | `#FFFFFF` | Lentes y medusas: vidrio blanco.                                    |
| `brandInk`   | `#111111` | Texto chico «de la marca» (índices, eyebrows, link activo): la tinta. |
| `brandDeep`  | `#1C1E21` | Superficies oscuras con el isotipo o iniciales en blanco.           |
| `onBrand`    | `#111111` | Texto sobre el brand.                                               |

- **Blanco y negro.** Toda la identidad se resuelve con papel, tinta y luz.
  - La jerarquía sale del contraste de la tinta (`ink` frente a `muted`), del peso y del tamaño, nunca de un color.
- **El brand es luz.** Una superficie `brand` es blanco puro sobre el papel. Siempre se separa con algo más:
  - vidrio, con rim y una sombra suave;
  - en HTML, un borde de 1 px de tinta al 8 %.
  - Nunca un bloque blanco plano sin borde, porque desaparece.
- **Sin color.** No uses hex de color en un componente, ni siquiera "temporal". Si hace falta un acento, es tinta: un trazo más grueso, un peso mayor o una superficie `brandDeep`.
  - Excepción pedida por el usuario (2026-11-19): el haz de luz del modal de los fundadores (`light-beam.ts`) usa el espectro. Desde 2026-12-03 (pedido del usuario) el modal es papel con el texto en tinta, ya no oscuro: el haz se pinta encima del papel con los mismos colores (el canvas es transparente), y su núcleo blanco se funde con el fondo y tapa el nombre gigante en contorno, que va detrás: el nombre se desvanece en la luz, como sobre el fondo oscuro. El color sale solo de ese shader, nunca de un hex en un componente, y no se extiende a otros componentes. (La card del fundador ya no lleva holograma ni huella, desde 2026-11-23.)
  - Excepción pedida por el usuario (2026-11-23): el botón del hero (`scene/prism-cta.svelte`) es una píldora `brandDeep` con una lente circular a la izquierda (el mismo vidrio oscurecido al 80 % y, desde 2026-11-26, translúcido: deja ver el vidrio y los haces de atrás; con una flecha en `white`) y el label en `white` al lado; la lente lleva un aro de vidrio por el que se ven dos haces de luz iridiscentes (`scene/prism-beams.glsl` y `scene/prism-ring.frag.glsl`): cada haz deambula por su cuenta, con su propio rango de colores, lleva el espectro a lo ancho con dispersión, bandas finas y núcleo blanco, y sus colores cambian al azar; el aro hace de lente (aumento, desvío y aberración). Los haces solo se ven en el aro, que va pegado al borde de la lente (la píldora no tiene aro), y la luz no sale de la lente, salvo en el click: los haces destellan y una onda gruesa sale del borde de la lente y cruza la píldora con los colores que tiene el aro en cada dirección (pedido del usuario, 2026-11-23; no se dibuja con movimiento reducido). Con el puntero encima solo brillan más los haces. Los valores salen del banco de pruebas que eligió el usuario y viven en `PRISM_LOOK` (`scene/prism-look.ts`): los haces, el aro, la lente, el click y la píldora. El banco también ajusta el vidrio de la píldora (tinte, refracción, dispersión, bisel, esmerilado…) y los haces en la píldora (pedido del usuario, 2026-11-25): siguen de largo desde la lente, o deambulan por toda la píldora, y van **debajo** del vidrio (2026-11-26), así el vidrio los refracta, los esmerila y los tiñe; la lente, el aro, la onda y el label van encima. Desde 2026-11-26 `PRISM_LOOK` los enciende suaves bajo el tinte `brandDeep` al 80 %. En la navbar el vidrio del botón va a z 11, el nivel del lente del link activo: así sus haces quedan fuera de la captura de los bordes que deforman, que si no los reflejarían. Con `npm run dev` hay un banco de pruebas del botón (`src/lib/lab/prism-lab*`, pedido del usuario, 2026-11-25): un panel a la izquierda que los ajusta en vivo, los guarda en el navegador y copia el look como código para pegar en `prism-look.ts`. Es una herramienta de trabajo y no entra al build, así que no sigue las reglas de esta guía. El espectro sale solo de esos shaders; en la capa semántica el botón es `brandDeep` liso, con la lente y la flecha. Los haces son reutilizables (2026-11-26): sus valores (`BeamLook`) viven en `scene/beam-look.ts`, que `PRISM_LOOK` extiende, y `scene/light-beams.svelte` los dibuja en un rectángulo, o en una franja bajo un borde de arriba (`side="top"`), con sus propios valores (`FieldLook`). Hoy ningún componente fuera del botón los usa; llevarlos a otro es una excepción nueva de esta sección. El botón entero también va en Contacto, con «Contáctanos», que abre WhatsApp (pedidos del usuario, 2026-11-27): el mismo `scene/prism-cta.svelte`, como el principal de su fila de botones (`prism` en `scene/cta-group.svelte`), con su propio reloj, que corre solo mientras Contacto se ve. Como WhatsApp abre otra pestaña, ese link se abre en el click mismo (si no, el navegador puede bloquearlo) y el destello sigue en la página; los links de la misma página esperan la onda, como antes. En la capa semántica es el mismo `brandDeep` con la lente y la flecha que el del hero. El hero ya no lleva franjas de luz en los bordes ni grano (pedido del usuario, 2026-11-24): su papel es liso, como el resto.
  - Excepción pedida por el usuario (2026-11-25): el reflejo de los bordes de arriba y de abajo del showcase (`scene/edge-warp.frag.glsl`, `SHOWCASE_WARP`) toma el color de las previsualizaciones de los casos, con el croma subido. No es un color de la identidad: es el del contenido (capturas e imágenes de cada caso) y sale solo de ese shader; sobre el papel blanco no se ve.
  - Excepción pedida por el usuario (2026-12-30): **cada caso lleva el color de su cliente**, y por ahí entra el color al sitio. Está en `CASE_COLOR` (`tokens.ts`), por `id`, con el texto que lleva encima (`PALETTE.white` o `PALETTE.ink`), y se usa solo en tres lugares: el marco de su card en el showcase (§4), su página (la portada y la historia, a ventana completa, la pieza del proceso que en la home es oscura, y el siguiente caso, en el color del que viene) y el velo de la transición entre las dos (§5). El resto de la identidad sigue en papel y tinta. Sobre el color, un titular inline mantiene sus dos tonos: lo destacado en el color del texto y lo demás mezclado al 70 % (`caseTone`; 3:1 o más, solo para texto grande); el texto chico va entero en el color del texto (4.5:1 o más). Lo comprueba `tokens.test.ts`: un cliente nuevo que no contraste rompe el test.

## 2. Tipografía

Lato, en tres pesos: 400 (`FONT.regular`), 700 (`FONT.bold`) y 900 (`FONT.black`). Lato no tiene 600.

| Rol                 | Peso | Color       | Notas                                         |
| ------------------- | ---- | ----------- | --------------------------------------------- |
| Display (hero, entrada del showcase al mismo tamaño) | 400 / 900 | titular inline | Interletrado −2 % del tamaño. Texto en `muted` 400, lo destacado en `ink` 900. |
| Título de sección (Contacto incluido), paso, proyecto | 400 / 900 | titular inline | Igual que el display, a su tamaño. Contacto usa el tamaño de sección, no el display (pedido del usuario, 2026-11-25). |
| Etiqueta / eyebrow  | 700  | `brandInk` o `muted` | Mayúsculas, 12–14 px, interletrado amplio. |
| Párrafo             | 400  | lead-in     | Siempre con `LeadInText` / `LeadIn`.          |

## 3. Titulares inline y lead-in

**Titular inline (títulos)** — pedido del usuario, 2026-11-25, tomando de
referencia el titular del hero. Todo título (hero, secciones, cierre, pasos de
HowWork, nombres de proyecto) va con el texto en `muted` y 400, y las palabras
que cuentan en `ink` y 900, dentro de la misma frase:

> <span style="color:#5C6166">Primero,</span> **el problema.** <span style="color:#5C6166">Después, la herramienta.</span>

- Lo destacado se marca en `content.ts` con `**…**`. Sin marcas se destaca la primera oración (el lead-in); si tampoco hay, el título entero.
- Títulos animados (el hero y la entrada del showcase): lo que rota es lo destacado, en `ink` 900, y el resto queda en `muted` 400. Al cambiar, la palabra se desvanece y vuelve con la nueva, y el texto fijo se corre suave a su lugar, con los tiempos de `scene/headline.ts`. El del showcase rota una sola palabra (`RotatingTitle`, `scene/rotating-headline.svelte`); su primera variante es el `title` de la sección, el que ve la capa semántica y el que queda quieto con movimiento reducido.
- Destacar poco: uno o dos grupos cortos por título, como en el hero.
- En la escena: `<InlineHeadline text={...} fontSize={...} maxWidth={...} />` desde `$lib/scene/inline-headline.svelte`. troika no mezcla fuentes en un texto, así que cada tramo es un texto aparte acomodado con `flow` (como el hero). `section-head.svelte` ya lo usa.
- En la capa semántica: `<h2><InlineHeadline text={...} /></h2>` desde `$lib/inline-headline.svelte` (`<strong>` para lo destacado).

- Un titular que puede quedar con una palabra sola en la última línea reparte sus líneas parejas (`balance` en `InlineHeadline` y `SectionHead`, `text-wrap: balance` en la capa semántica). Lo usa la página de un caso (2026-12-30).

**Lead-in (párrafos)** — la primera oración va en `ink` y el resto en
`muted`, **con el mismo peso** (400). El contraste lo hace solo el color.

> **Entendemos el problema.** <span style="color:#5C6166">Antes de escribir código, mapeamos cómo trabaja hoy tu equipo.</span>

**Dónde va el lead-in**
- Bajadas de hero y secciones.
- Pasos de HowWork.
- Bios de fundadores.
- Problema y solución de cada proyecto.
- El texto del contacto.

**Dónde no va**
- Etiquetas y eyebrows.
- Botones y chips.
- Los títulos: van con titular inline (arriba).

**Una sola oración**
- Si el párrafo tiene una sola oración, no hay lead-in: va entero en `muted`, o en `ink` si es protagonista.

**Cómo escribir el texto**
- El lead-in es la primera oración, cerrada por `.`, `?`, `!` o `:`.
- Tiene que ser corta, de 2 a 6 palabras: una afirmación que se entienda sola.
- Si pasa de 72 caracteres, el párrafo no se resalta.

**Cómo usarlo**
- En la escena: `<LeadInText text={...} fontSize={...} maxWidth={...} />` desde `$lib/scene/lead-in-text.svelte`.
  - Acepta los mismos props que `MeasuredText`, salvo el color.
  - `section-head.svelte` ya lo usa en la intro.
- En la capa semántica: `<p><LeadIn text={...} /></p>` desde `$lib/lead-in.svelte`.
- No se arma a mano con dos textos. `LeadInText` es un solo texto de troika con tramos de color, así el ajuste de línea es el del párrafo entero.

## 4. Imágenes y figuras: estética Linear

Minimalismo técnico: figuras construidas con línea, no ilustraciones. Los
valores salen de `FIGURE` en `tokens.ts`.

**Línea**
- Trazos de 1 px (`strokeWidth`) en `ink` con opacidad 0.22.
- Solo el elemento que importa lleva 1.5 px y opacidad 0.6.
- Sin contornos negros plenos.

**Color**
- Monocromo en tinta, más **un solo acento** por figura: el punto, la línea o el nodo que cuenta la idea.
- Mientras no haya color de marca, el acento es `FIGURE.accent`: la tinta con el trazo destacado (1.5 px, opacidad 0.6) o un relleno `brandDeep`.

**Superficies**
- Rellenos casi transparentes: tinta al 3 %.
- Sin degradados de color.
- Si hace falta profundidad, un desvanecido de la misma tinta hacia el papel.

**Fondo**
- Grilla o puntos cada 24 px al 6 %, que se intuyen pero no se leen.
- Se desvanecen hacia los bordes de la figura.

**Forma**
- Geometría simple: rectángulos con radio de 16 px, círculos, líneas rectas y conectores en ángulo recto.
- Diagramas de flujo, nodos, capas, interfaces esquemáticas.

**Aire**
- La figura ocupa como máximo el 70 % de su marco.
- Nada toca el borde.

**Materia**
- El único efecto rico es el vidrio de Essentia (`Glass`): una lente o un panel que refracta la figura.
- Sin sombras duras, brillos ni texturas: el papel es liso.

**Imágenes**
- Las capturas de producto van en un marco con radio de 16 px, borde de 1 px de tinta al 10 % y sin sombra.
- Los casos del showcase (pedido del usuario, 2026-11-25) son cards apaisadas, 3:2 (casi cuadradas en un teléfono; pedido del usuario, 2026-11-25: más anchas), con la previsualización del caso, sin texto (ni tipo ni nombre: la información va en la página del caso, que se abre al hacer click en la card; con el foco del teclado en su link, la card lleva un halo de tinta como el de los botones): una captura o una imagen (`scene/case-card.svelte`). Desde 2026-12-30 la card del showcase lleva marco, marca y texto, y puede llevar video (los dos puntos siguientes). Van en fila, separadas por 94 px (16 px en un teléfono), y son tan altas como la ventana entre la navbar y el pie de la escena (pedido del usuario, 2026-11-25), con tope en 860 px de ancho y el 90 % de la ventana (`CASE_LOOK`, valores ajustados por el usuario en el banco de pruebas; 860 px desde 2026-12-02) y la card centrada queda siempre afuera de las franjas de los costados (`caseCard` en `scene/layout.ts`). Como van de una landing a un manual de marca, un logo o una app, cada caso dice cómo encaja (`preview` en `content.ts`): `cover` llena la card y recorta (una captura alta de una landing, anclada arriba con `align: 'top'`), y `contain` la deja entera con aire sobre el papel o `brandDeep` (un logo). Las imágenes van en `static/casos/`, en WebP y 16:10.
- En el showcase, la card de un caso va **en un marco del color de su cliente** (pedido del usuario, 2026-12-30; reemplaza a «sin texto» de arriba; desde 2026-12-31 vale también en la home): la previsualización a 10 px del borde, con radios concéntricos (26 y 16 px), y debajo, sobre el mismo color, una franja de 88 px con la ficha de la marca (44 px), el nombre y una línea, sin etiqueta ni botón (`CASE_FRAME` en `scene/case-card.ts`). Todo va alineado al borde izquierdo de la previsualización (pedido del usuario, 2026-12-30; §6). En un teléfono el marco es de 8 px y la franja de 112: la ficha (32 px) con el nombre al lado, y la línea debajo. La proporción de la card pasó de 1.5 a 1.38 (`CASE_LOOK.aspect`), para que la previsualización quede en 16:10, la de las capturas. En un teléfono el alto es el de la previsualización entera, en 16:10, más el marco y la franja (`compactCardAspect`), en lugar de 4:5: así entra completa sin tocar los bordes de la ventana. Una imagen que ya viene sobre el color del cliente (`background: 'client'`) va sin borde y se funde con el marco.
- La marca de un cliente va en una ficha cuadrada (`scene/case-mark.svelte`; pedido del usuario, 2026-12-30): el logo sobre papel, al 68 % de la ficha, o la inicial del nombre en el color del cliente sobre el del texto si no hay logo.
- Videos de los casos (pedido del usuario, 2026-12-30): van sobre la previsualización, con la imagen como primer cuadro, y si no llegan queda la imagen: no se versionan, así que se pregunta una vez por cada uno antes de montarlo (`scene/case-video.ts`). Corre uno solo a la vez: el de la card centrada del showcase, con el título ya ido, el de la card centrada de los casos de la home mientras su escena está en pantalla (pedido del usuario, 2026-12-31), o el de la portada de un caso mientras se ve. No corren con movimiento reducido, con la pestaña oculta, durante una transición ni si el visitante pidió ahorrar datos.
- **En un teléfono, los casos muestran la versión de teléfono del sitio del cliente** (pedido del usuario, 2026-12-31), no la de escritorio achicada, que quedaba chica y sin leerse.
  - **Las cards** (home y showcase) tienen siempre la misma forma: 80 % de la ventana, con la captura casi cuadrada (6:5) y 12 px de marco. No se estiran para llenar la pantalla: alargadas se veían raras (pedido del usuario, 2026-12-31). Al entrar al showcase se agrandan como mucho hasta el ancho de la columna, y las franjas de los costados ceden.
  - **Las previsualizaciones sueltas** (portada, pasos de la historia y siguiente caso) toman el alto que deja la ventana, sin pasar de 4:5 (`phoneMedia` en `scene/phone.ts`). La portada va siempre entera, sin recorte (`phoneHero`).
  - **Archivos:** cada portada y cada video tienen `<nombre>-tall` (4:5) y `<nombre>-square` (6:5), y los pasos con captura apaisada, su `-tall` (`tall` en `cases.ts`).
- **Margen lateral en un teléfono: 24 px** (`gutter`; pedido del usuario, 2026-12-31; antes 16).
- **En un teléfono, los demás archivos de los casos pesan menos** (2026-12-31): cada imagen tiene su versión de 960 px de ancho, `<nombre>-small`, que es la que se pide (`forScreen` en `scene/phone.ts`, y un `<source>` en la capa semántica). Al sumar una imagen o un video hay que exportar todas.

**Prohibido**
- Fotos de stock e ilustraciones con personajes.
- Clipart 3D y emojis.
- Íconos de varios colores.
- Degradados de arcoíris.
- Mockups de dispositivos recargados.

**Formato**
- Las figuras estáticas van en SVG en `static/figures/`, con `stroke` y `fill` según `FIGURE`, y `vector-effect="non-scaling-stroke"` para que el grosor no cambie al escalar.
- Las figuras dibujadas en la escena usan los mismos tokens.
- Un SVG que la escena carga como textura (`<Image>`) va con el `viewBox` en px CSS y `width`/`height` a 3×, como el logo, y **sin** `vector-effect`: la textura se rasteriza a 3×, y un trazo que no escala quedaría en un tercio de píxel. Así los trazos de 1 y 1,5 px se ven de 1 y 1,5 px.

**Figuras 3D**
- Cuando una figura tiene que cargar la idea (HowWork), va en 3D: vista isométrica ortográfica (azimut 45°, elevación ~32°), armada con el kit de [`scene/figures/kit.ts`](src/lib/scene/figures/kit.ts). Excepción: las figuras del hero van de frente, en vista oblicua (ver §5, la figura del hero).
- Mismas reglas de línea: trazos de 1 px (`LineMaterial`, en px CSS) con la tinta al 22 % ya mezclada con el papel, opacos, para que la profundidad tape las líneas de atrás. El acento, 1.5 px al 60 % o una superficie `brandDeep`.
- Caras: arriba blanco (`brand`, la luz) y los lados un desvanecido de la tinta (5 % y 9 %). Grilla de puntos en el piso y sombras suaves de tinta hacia el papel.
- En HowWork la figura es protagonista y lleva más tinta (pedido del usuario, 2026-11-26, elegido en el banco de pruebas; `HOW_LOOK` en `scene/how-work-look.ts`): trazos al 45 % en lugar del 22 %, los lados de los volúmenes ×1.8 (9 % y 16 %) y el acento como un sólido `brandDeep`: la pieza oscura, con la lupa y los tildes que la acompañan. Sin placa detrás. Desde 2026-11-30 es una sola para las cuatro etapas (§5) y ocupa el ancho de la ventana, entre la navbar y el texto. El resto de las figuras sigue con los valores de `FIGURE`.
- Cada figura se dibuja en su propio render target y entra a la escena como un quad transparente: se funde con su opacidad y los vidrios la refractan. Lo que llega al borde del marco (grilla, sombras) se desvanece en 40 px: nada se corta en seco. Una lente va con el `Glass` de Essentia (preset `lens`), a z 1 como los demás vidrios del contenido. El target de HowWork va en sRGB de 8 bits y se libera cuando la escena no se ve.
- Movimiento lento y en bucle (un vaivén y la acción que cuenta la idea), solo mientras se ve; con movimiento reducido, un cuadro fijo (`REST`).
- La capa semántica muestra ese cuadro fijo exportado en WebP (`static/figures/`), con fondo transparente.

## 5. Vidrio, espacio y movimiento

**Vidrio**
- Sobre el papel, el vidrio puede ser limpio, sin tinte (`tintOpacity` en 0), o con un tinte claro (blanco o gris muy claro).
- En los dos casos, cuánto se aclara o se oscurece contra el papel se ajusta con `brightness`. El tinte no está para eso.
- Ojo con los presets que traen brillo negativo, como `crystal-ui` (`brightness` −0.07, `tintOpacity` 0.2). Sin ajustar, oscurecen el papel y el vidrio se ve gris sucio.
- Sombras suaves: opacidad de 0.1 como máximo.

**Espacio**
- Cada escena tiene una idea.
- Antes de achicar el texto, quitar contenido.
- Márgenes amplios, en múltiplos de 8 px.

**Movimiento**
- Nosotros y el cierre (Contacto) llenan la ventana (pedido del usuario, 2026-11-25): en Nosotros las cards crecen hasta ocupar el alto que deja el encabezado (hasta el ancho de su celda, estirándose como mucho un 15 %); el cierre (Contacto) ocupa solo toda la ventana, con el título y los botones centrados bajo la navbar, y el pie va debajo: se ve al seguir scrolleando (scroll interno de la escena). Si el contenido no entra, también scrollea adentro. Desde 2026-11-27 (pedido del usuario), Contacto es un componente que llena toda la pantalla, desde detrás de la navbar hasta el pie, y el título y el botón van centrados en él, en el centro de la ventana (`fullscreen` en `scene/closing.svelte`): papel liso, sin haces, borde ni figuras (pedido del usuario, 2026-11-27: no quiere figuras en Contacto). Al llegar se desempaña (pedido del usuario, 2026-11-27, elegida entre cuatro propuestas; `scene/contact-look.ts`, `CONTACT_FROST`): mientras la escena sube, un vidrio esmerilado (`Glass` con tinte de papel, sin refracción, rim ni sombra) cubre todo el componente y el contenido llega fuera de foco, con un velo de papel y un 6 % más grande; con el scroll se aclara y queda nítido, en escala 1, justo cuando el componente llena la pantalla. El vidrio va a z 9.9995, en el nivel de captura de la navbar y de los bordes que deforman (Essentia tiene tres niveles: z 1, z 10 y z 11), así la navbar queda nítida. Va con el scroll y no se repite al irse hacia arriba. Con movimiento reducido no hay empañado. En la capa semántica no hay efecto. Contacto queda libre de la regla de movimiento de esta sección (pedido del usuario, 2026-11-27: «tomate la libertad de hacer lo que quieras con las animaciones»). Lleva dos botones, centrados en una fila (pedidos del usuario, 2026-11-27; sin el mail ni LinkedIn desde 2026-11-26): el del hero (§1), «Contáctanos», que abre WhatsApp, y uno secundario, «Conocer nuestros trabajos», que lleva a `/showcase`. Los dos van también en la capa semántica.
- Las secciones de la home (Cómo trabajamos, Casos de éxito, Nosotros, Contacto) no llevan etiqueta sobre el título ni número, y los pasos de HowWork tampoco van numerados (pedidos del usuario, 2026-11-25): la etiqueta repetía la navbar. El título abre la sección.
- El indicador de escenas (`scene/scene-dots.svelte`) usa puntos redondos de 6 px; el de la escena que se ve se estira en una píldora.
- En `/showcase`, la navbar lleva a la derecha de la pastilla de los links el botón del hero, «Agendar reunión» (pedido del usuario, 2026-11-25): el mismo `scene/prism-cta.svelte`, en su propia isla y a la altura de la barra (z 11, el nivel del lente del link activo, sobre los bordes que deforman), con el conjunto (logo, links y botón) centrado. Si no entra al lado de la pastilla entera, como en un teléfono, no se muestra: el link de Contacto lleva al mismo lugar. En la capa semántica va dentro del `header`.
- Los bordes por donde entra y sale el contenido con el scroll lo deforman al pasar (`scene/edge-warp.svelte`, con los valores en `scene/edge-warp.ts`): arriba y abajo en la home, a los costados en el showcase y en los casos de la home (el eje del look, `WarpAxis`). En la home es una franja angosta (45 px) en la que el contenido se dobla como sobre un cilindro. La de abajo se achica con lo que falta de página y al final desaparece: no queda contenido por entrar y el pie, pegado al borde, se lee sin deformar (2026-11-30).
- `/showcase` (rediseño pedido por el usuario, 2026-11-25, en lugar de la galería en un pasillo): una sola escena, por ahora sin cierre (pedido del usuario, 2026-11-25). Entra como el hero de la home: el título al mismo tamaño que el titular del hero (`heroLayout`, sin bajada) y animado como él, con la primera palabra rotando: «**Empresas** / **Marcas** / **Emprendedores** / **Colegios** que confiaron en nosotros.», en dos líneas fijas en escritorio (corta antes de «en») para que no salte al rotar (pedidos del usuario, 2026-11-25), arriba y, en lugar de la figura, los casos, que arrancan al 60 % del alto de la ventana (por debajo de la mitad, para que se vea más el scroll hasta ellos; 60 % desde 2026-12-02, en el banco de pruebas) cortados por el borde de abajo (`showcaseIntro` en `scene/layout.ts`). El scroll primero sube todo: el título se va por arriba (y se apaga mientras sube) y la card queda centrada en la ventana; si es más baja que la ventana (por su tope de ancho o las franjas), igual sube hasta centrarla. Los casos van en fila (pedido del usuario, 2026-11-25: se desplazan de costado y los efectos van invertidos respecto de la home): después, el scroll de la página los corre de derecha a izquierda 1:1, de la primera card centrada a la última (el recorrido horizontal de la escena: `track` en `SceneSlot`); la rueda vertical, el trackpad de costado y el arrastre de costado en un teléfono la mueven (`swipeX` del deck). Los bordes son los protagonistas (`SHOWCASE_WARP`, eje horizontal): las franjas van a los costados (hasta 150 px, como mucho el 22 % del ancho; 60 px en un teléfono) y en ellas las cards vecinas se estiran hacia el borde, como si se lo tragara, y se abren a lo alto, con una aberración marcada (canales separados hasta 18 px), blur y líquido. Las franjas se ajustan a la ventana y la card centrada tiene prioridad (pedido del usuario, 2026-11-25; `showcaseBand` en `scene/layout.ts`): toman lo que la card deja a cada costado, como mucho 150 px y nunca menos de 60 (`minHeight`); recién por debajo de ese mínimo (unos 1004 px de ancho) la card se achica. La card centrada y el título nunca tocan esas franjas, salvo al entrar: la fila arranca agrandada (magnify, un 25 % más grande, desde el centro del borde de arriba de la card; `magnify` en `CASE_LOOK`) y vuelve a su tamaño con el scroll que sube el título, justo antes del carrusel (`introScale` en `scene/layout.ts`); mientras está agrandada, la card puede entrar en las franjas, también en un teléfono (excepción pedida por el usuario, 2026-12-02). Con movimiento reducido no hay magnify. Los bordes (las franjas de los costados y el reflejo) no se ven mientras está el título: crecen desde los bordes en el último tramo del scroll que sube todo y llegan enteros a la fila (pedido del usuario, 2026-12-02; `introBands` en `scene/layout.ts`), así la card agrandada no se estira. En un teléfono a las cards las limita el ancho (las franjas de 60 px), así que no llenan el alto. Los bordes de arriba y de abajo llevan el reflejo de los casos: en una franja (86 px, como mucho el 25 % del alto de la ventana), cada borde hace de espejo curvo y muestra, muy difuminado, estirado a lo largo del borde y con el croma subido, el contenido que tiene cerca (hasta 80 px). No ocupa todo el borde: es un óvalo pegado al centro de cada uno (52 % del ancho de la ventana, más angosto y más suave hacia los costados) que se enciende entero mientras un caso está cerca del centro de la ventana (hasta un 20 % del ancho de la card) y se apaga a lo largo de otro 30 %, hasta nada cuando llega el espacio entre dos cards (`reflectFocus`). Los valores de `SHOWCASE_WARP` los ajustó el usuario en el banco de pruebas (2026-11-25), ya con la fila horizontal. Todos los valores de los bordes (home y showcase) se ajustan en vivo con el banco de pruebas (`src/lib/lab/`, pedido del usuario, 2026-11-25): un panel que aparece solo con `npm run dev`, guarda lo ajustado en el navegador y copia el look como código para pegar en `edge-warp.ts`. Es una herramienta de trabajo y no entra al build, así que no sigue las reglas de esta guía (sus controles van alineados a la izquierda). Sin WebGL, la capa semántica lista los casos uno debajo del otro, cada uno con su link.
- La página de cada caso (`/showcase/{id}`, pedido del usuario, 2026-11-25) es un deck de escenas a ventana completa, como la home (pedido del usuario, 2026-12-30; `CASE_SCENES`), con su indicador, sus anclas y su teclado: portada, resumen, historia, proceso, preguntas, siguiente caso y cierre. Antes, una sola escena con el nombre como título y el contexto sobre papel (`scene/case-detail.svelte`, `caseSection` en `content.ts`). Sin etiqueta ni «Agendar reunión» (pedido del usuario, 2026-11-26). Volver al showcase es un botón redondo con una flecha hacia la izquierda, sin texto, al costado izquierdo del título (pedido del usuario, 2026-11-26; `scene/back-button.svelte`): el vidrio de los botones secundarios, del alto de los botones, centrado en la primera línea del título; el título deja ese lugar a los dos lados para seguir centrado. En la capa semántica es un link «← Volver al showcase» arriba del título. En la navbar queda activo Showcase. Al abrir un caso desde su card, la card se abre en su página (pedido del usuario, 2026-11-27, elegida entre tres demos; `scene/case-transition.ts`, `CASE_TRANSITION`): lo demás se apaga bajo un velo (de papel hasta 2026-12-30; desde entonces, del color del cliente), la card queda, y en la página del caso viaja hasta el lugar de su previsualización mientras el velo se va. Al volver al showcase desde un caso (el botón de volver o el link de la navbar), la misma transición de vuelta (pedido del usuario, 2026-11-27): la previsualización queda sola bajo el velo y viaja hasta su card en el showcase, que arranca en ella. Si el caso se abrió desde los casos de éxito de la home, el botón de volver lleva ahí, a `/#casos`, con la misma transición: la previsualización viaja hasta su card en la home, y el vidrio arranca sobre ella (pedido del usuario, 2026-12-02; `case-origin.svelte.ts`). En la capa semántica, el link dice «← Volver a los casos». Entrando directo a un caso (un link, recargar), vuelve al showcase. La otra demo, «los bordes se tragan el showcase» (la elegida hasta el 2026-11-27: las franjas de los costados se cierran hasta el centro, con el estirado, la separación de canales, el blur y el líquido exagerados, el papel tapa todo al cambiar de página y la página nueva aparece cuando las franjas se retiran, también de vuelta), queda guardada y se puede probar en el banco de pruebas, que también muestra la transición en cámara lenta; la tercera, la zambullida en la card, se descartó. Durante la transición la escena no responde al scroll; con movimiento reducido no hay transición. Atrás del navegador no tiene transición. Al volver de un caso al showcase (con el botón, la navbar o atrás del navegador), el showcase arranca en la card de ese caso, centrada y con el título ya ido (pedido del usuario, 2026-11-26; `startCase` en `scene/showcase-scene.svelte`, `jump` del deck); entrando desde otra página, arranca desde el principio.
- **La portada de un caso** (pedido del usuario, 2026-12-30; reemplaza al encabezado sobre papel de la página de un caso; `scene/case-hero.svelte`, `CASE_HERO`): el color del cliente de lado a lado, desde el borde de arriba de la ventana, detrás de la navbar, hasta el 62 % de la previsualización, que apoya en el papel. Poca información: la ficha de la marca (46 px), el titular en dos tonos al tamaño de las secciones y una línea. La previsualización va en 16:10 y hasta 960 px de ancho. En un teléfono, el botón de volver va en el borde de la columna, a la altura de la marca: al costado del título le sacaría un tercio del ancho. Sobre el color, el vidrio de la navbar lleva más tinte (`NAV_OVER_COLOR`), para que no se tiña. Entra entera en una ventana: la previsualización toma el alto que dejan el título y la línea (`caseHeroLayout`).
- **El cuerpo de un caso** (pedido del usuario, 2026-12-30: que hable el mismo idioma que la home). El color del cliente marca el ritmo: portada, historia y siguiente caso van sobre color; resumen, proceso, preguntas y cierre, sobre papel. El indicador de escenas toma la tinta del color que tiene detrás.
  - **Resumen** (`scene/case-summary.svelte`): una ventana, en dos columnas alineadas a la izquierda (§6): el nombre, el contexto y los tres números, y la ficha en filas con líneas finas. En un teléfono, una columna.
  - **Historia** (`scene/case-story.svelte`; medidas y poses en `STAGE_LOOK`, `scene/case-stage.ts`): quieta, como «Cómo trabajamos», y el scroll la recorre 1:1 en los dos sentidos. Las capturas son planos en profundidad (`scene/case-plane.svelte`): la de adelante se va por arriba volcándose sobre quien mira, y la que asomaba detrás, hundida en el color, avanza a su lugar. Nunca un fundido entre capturas ni un reloj. Una imagen que ya viene sobre el color del cliente se recorta a su objeto (`crop` en `cases.ts`), que se mueve solo. Con movimiento reducido los planos no viajan. Con un solo paso no hay trazos.
  - **Proceso**: la escena de «Cómo trabajamos» (`scene/how-work.svelte`: quieta, con el scroll 1:1, y los mismos textos y trazos de `scene/step-captions.svelte`), pero **cada caso construye lo suyo** (pedido del usuario, 2026-12-31: con la misma figura en todos, y que además era la de la home, la página perdía identidad). La figura de cada uno está en `scene/figures/cases/`, por `id`, y va de piezas sueltas a algo terminado, en el color del cliente: Aplynaut ordena ofertas por puntaje, corta y arma el paquete; Colegio Marín levanta su fachada; Pulso carga una barra; Carpintería Ranch arma un placard del ancho de la pared; Rezuma, el stand de la feria; y Coque, su wordmark. La última pieza se apoya con el final del scroll. Se dibujan con el mismo kit que las demás (línea fina, papel, isométrica); la excepción es Coque, girada unos 30° hacia el frente para que el nombre se lea. Las 32 piezas quedan para la home.
  - **Preguntas** (`scene/case-faq.svelte`): el título a la izquierda y las filas a la derecha, con la primera abierta; en un teléfono, una debajo del otro. Las abre un resorte, y el título no se mueve.
  - **Siguiente caso** (`scene/case-next.svelte`): el que sigue en el showcase, a ventana completa y en su color, con su nombre y su previsualización en grande. Un click en la imagen o en el botón lo abre con la transición de siempre.
  - **Cierre**: el de la home, que llega desempañándose, con el texto del cierre del showcase.
- **La transición a un caso lleva el color del cliente** (pedido del usuario, 2026-12-30): el velo es de su color y no de papel. Al abrirlo, el color llena la ventana y se recoge hasta ser el de la portada (`flood`), mientras la card pierde su marco en camino a la previsualización; al volver al showcase, el velo se va y la card recupera el marco. Si la card estaba en medio de su video, la que viaja entra fundida, para que el cuadro no salte (`cardFade`). Abrir otro caso desde el final de uno usa la misma.
- Las figuras 3D (§4) se mueven en un bucle lento que cuenta la idea, solo mientras la figura se ve.
- «Cómo trabajamos» es **un solo objeto que recorre las cuatro etapas** (pedido del usuario, 2026-11-30: «Piezas», elegida entre cuatro propuestas; reemplaza a las hojas de vidrio; `scene/how-work.svelte`, `scene/how-work-look.ts`, `scene/figures/pieces.ts`). La escena llena la ventana y queda quieta; el scroll es un recorrido (`track` del deck), 1:1 y en los dos sentidos, de unas 3,6 ventanas: se lleva el encabezado (0.3), y cada etapa tiene una pausa para leerla (0.4) y el paso a la siguiente (0.57). 32 piezas sueltas y enredadas con hilos (la operación de hoy) se ordenan en cuatro hitos unidos por un trazo, se abren para que un escáner las verifique (baja en bucle, y lo que pasó queda con volumen y su tilde) y terminan en un bloque de 4 × 4 × 2. La pieza oscura, el único acento, es el problema: la lupa la encuentra en la primera etapa y es la que cierra el bloque; el final del scroll la apoya en su lugar (tu ok) y sale una onda por el piso. Debajo, el título del paso (hasta 44 px), su texto y cuatro trazos, sin números, que muestran el avance. En un teléfono los hitos van en 2 × 2. La lupa es un `Glass` a z 1, sin dispersión (pintaría un borde de color sobre la pieza oscura). Con movimiento reducido las piezas no viajan: la figura cambia de etapa con un fundido y el reloj queda quieto. Con la etapa de los hitos quieta no se redibuja nada. El banco de pruebas (pestaña «Cómo trabajamos», `src/lib/lab/how-lab*`) ajusta el look y guarda las otras: «Capas» (pedido del usuario, 2026-11-30: guardarla; `lab/how-layers.ts`), una vista explotada que se construye hacia arriba, y las hojas de vidrio con sus variantes (`lab/how-sheets/`), lo que tuvo la sección hasta ese día. Ninguna entra al build.
- «Casos de éxito» va en la home entre «Cómo trabajamos» y «Nosotros», y es **la misma fila del showcase** (pedido del usuario, 2026-12-31; reemplaza a la grilla sin texto con lupa de 2026-12-02 y a los cuatro destacados de 2026-12-30):
  - **Qué se ve:** los seis casos, en el orden del showcase, con la misma card (`scene/case-row.svelte`, compartida), las franjas de los costados que estiran a las vecinas, el reflejo y el video de la centrada. Arriba, el título; debajo, el botón secundario «Conocer más trabajos», que lleva al showcase. Todo entra en una ventana: la card es tan alta como la dejan el título y el botón (`casesLayout` en `scene/success-cases.ts`), con 280 px como mínimo en escritorio; por debajo, la escena scrollea adentro. Arranca con la primera centrada, como el showcase.
  - **Scroll:** la rueda y el dedo en vertical siguen siempre para abajo por la página y nunca mueven la fila, tampoco en las puntas. La mueve solo un gesto de costado: trackpad, mayúsculas y rueda, o arrastre. Cada gesto es entero de uno de los dos ejes (`lockWheel`; empatados, gana la página). Al soltar sigue con inercia y se acomoda con una card centrada (`CaseRow` en `scene/case-row.svelte.ts`); en las puntas cede y vuelve. Un gesto corto o una muesca de rueda ya pasan de card.
  - **Click y teclado:** un click en una card del costado la centra; en la centrada, abre el caso con la transición del showcase, y al volver aterriza en ella. El foco del teclado centra la card de su link, que lleva el anillo.
  - **Bordes:** las franjas de los costados son solo de esta escena. Mientras llega, crecen desde los bordes y se achican las de arriba y abajo, y al revés cuando se va (`sideBands`); las dos se componen en la misma pasada (`cross` en `scene/edge-warp.svelte`), sin capturas nuevas ni costura en las esquinas.
  - **Vidrio:** con el puntero sobre la captura de la card centrada aparece un `Glass` a z 1 (no suma capturas), que la agranda un 5 % si no está corriendo su video. Calza justo en la captura, para no tapar el marco del cliente. Se va cuando la fila o la página se mueven, y en un teléfono no hay.
  - **Indicador de escenas:** en esta escena lleva detrás una placa de papel al 85 %: la franja de la derecha cambia de color con cada caso.
  - **Movimiento reducido:** la fila sigue al dedo y se acomoda de una vez, sin video.
  - **Capa semántica:** la misma lista del showcase (`lib/case-list.svelte`), en fila y con scroll de costado.
- El hero es el titular, el botón, una figura y el fondo, sin logo (pedido del usuario, 2026-11-24). El titular, «Construimos **el software** que tu **empresa** necesita.», tiene palabras que rotan (`scene/headline.ts`): qué construimos (artículo y sustantivo, que concuerdan) y para quién, de a un grupo por vez, cada ~3 s; lo que cambia se desvanece y vuelve, y el resto se corre suave a su lugar. Con movimiento reducido queda quieto en la primera combinación. La figura y el botón también corren con el reloj del hero, solo mientras se ve.
- La figura del hero (pedido del usuario, 2026-11-24) va debajo del botón, tan ancha como la columna (hasta 1100 px) y pegada al borde de abajo de la ventana; si no entra con su alto natural, se recorta por abajo, y lo que sobra se reparte entre arriba del titular y entre el botón y la figura. Muestra lo que nombra el titular: una app, un tablero de marca o un lienzo de diseño (`scene/figures/hero.ts`). Va en línea fina con los tokens `FIGURE`, con un solo acento, y se pierde en el papel hacia abajo con un difuminado blanco largo. Es 3D en vista oblicua (pedido del usuario, 2026-11-27, elegida entre cuatro propuestas; excepción a la isométrica de §4): la cámara mira de frente, así que las caras quedan 1:1 (como la figura plana) y lo alto se corre derecho hacia arriba (90°, elegido por el usuario en el banco de pruebas, 2026-11-27), lo que deja ver solo los lados de abajo, con la tinta al 9 % (los que miran a un costado irían al 5 % con otro ángulo); la placa sigue más allá del borde de abajo del marco, así que su volumen no se ve. Tienen volumen la placa, lo que tiene superficie con trazo (cards, botones, fichas) y el acento, que es lo más alto de la figura y sube con él lo que encierra (la fila elegida, el marco elegido); los renglones, los paneles y los trazos sueltos van pegados a lo que tienen debajo. Ningún volumen pasa del 40 % de su lado más corto. Los altos y la oblicua salen de `LOOK` (`plateDepth`, `depth`, `accentDepth`, `obliqueAngle`, `obliqueRatio`) y se ajustan en el banco de pruebas; la cara de arriba de la placa queda donde estaba la figura plana. La capa semántica dibuja la misma oblicua en SVG, con los lados en un solo tono (el de la escena para ese ángulo: 9 % a 90°). Para que no parezca un boceto (pedido del usuario, 2026-11-24) tiene detalle de interfaz real: los renglones de texto son barras redondeadas de tinta al 5, 9 y 16 % (texto suave, texto y títulos) en vez de líneas; las barras laterales y los paneles van un paso más oscuros (5 %); los botones primarios, la herramienta elegida y los tonos fuertes de la paleta van rellenos al 75–82 %. La placa no lleva sombra, tiene rectas las esquinas de abajo (solo las de arriba van redondeadas) y sigue hacia abajo, con sus paneles y divisores, hasta salir del marco, para ocupar todo su alto (pedidos del usuario, 2026-11-27). Los rellenos se mezclan con el papel en sRGB, como en el navegador, para que la escena, la capa semántica y el banco de pruebas se vean igual. Cuando el titular cambia «qué construimos», un panel de vidrio limpio (`Glass`, sin dispersión) cruza la figura: a su izquierda ya está la figura nueva y a su derecha la de antes (`scene/hero-figure.svelte`). La figura solo se mueve en ese cambio, que sigue al titular. Sin lupa (pedido del usuario, 2026-11-24: no se entendía). Con movimiento reducido queda la primera figura, sin cambios. Si el alto no alcanza, no se muestra. Su tamaño (ancho y alto del marco), el difuminado y el panel salen de `LOOK` y del banco de pruebas que eligió el usuario; ahí la placa ocupa el 85 % del ancho del marco, más que el 70 % de §4, y no se desvanece arriba ni a los costados: solo abajo. En la capa semántica va la misma figura en SVG (`lib/hero-figure.svelte`).
- El click del botón del hero destella (haces del aro hasta 3.5 veces más brillantes, apagándose en ~0.6 s) y lanza una onda que cruza la píldora en ~0.7 s; la página espera 650 ms antes de bajar, para que se vea (con movimiento reducido navega enseguida, sin destello).
- El modal de un fundador se abre **desempañándose** (pedido del usuario, 2026-11-27, elegido entre cuatro demos en el banco de pruebas; `founder-open.ts`, `FOUNDER_OPEN`): la página se esmerila (24 px) y se aclara hacia `paper`, el modal llega transparente y se vuelve papel (desde 2026-12-03; antes, tinta), y el contenido entra fuera de foco, un 6 % más grande, y se aclara; el haz se enciende al final. Al cerrar, lo mismo al revés y más rápido (×1.6): primero se apagan el contenido, la cruz y el nombre gigante (en tinta quedaría a la vista mientras se va el fondo; 2026-12-03), y el modal se cierra cuando termina. El haz cruza al 18 % del alto desde abajo (`BEAM_HEIGHT` en `light-beam.ts`, pedido del usuario, 2026-11-27), con el nombre gigante en contorno detrás, a la misma altura. Las otras demos (la card se abre, el haz abre la pantalla, el nombre se dibuja) y el fundido de antes quedan en el banco de pruebas (pestaña «Nosotros»). Con movimiento reducido, se abre y se cierra sin animación.
- **Entrada del contenido** (pedido del usuario, 2026-12-02, elegida entre cinco propuestas: «B + A»; `scene/entrance.ts`, `ENTRANCE_LOOK`): cuando una escena entra a la ventana (le falta menos del 65 % del paso para llegar), su contenido aparece una sola vez por visita, con un reloj y no con el scroll. Los títulos de los encabezados (`section-head.svelte`) entran **palabra por palabra**: cada una sube 10 px y pasa de papel a tinta en 0.52 s, 55 ms después de la anterior. Lo demás entra **en bloques** que suben 14 px y se encienden en 0.7 s, de a uno cada 90 ms: la etiqueta antes del título, la intro cuando la última palabra va por la mitad, y después las cards de Nosotros y los temas de Términos. Lleva los encabezados de Cómo trabajamos, Casos de éxito, Nosotros, la página de cada caso y Términos, y también los titulares que rotan (pedido del usuario, 2026-12-02): el del hero entra palabra por palabra y su figura después, en bloque, cuando la última palabra va por la mitad; el del showcase, palabra por palabra en su orden de lectura. Su rotación espera a que termine la entrada, así no se pisan; el botón del hero no entra (es vidrio) y sus haces siguen con su propio reloj. Una página abierta en una pestaña oculta espera a verse para que su contenido entre. No lo llevan Contacto (se desempaña), los pasos de Cómo trabajamos (ya aparecen con el scroll), la previsualización de un caso (la trae la transición), el botón de volver (es vidrio: `Glass` no tiene opacidad) ni el pie. Cuesta ~1–1.5 s de frames por escena, una vez; sin render targets ni capturas nuevas. Con movimiento reducido el contenido ya está en su lugar. En la capa semántica no hay efecto.
- Todo respeta `prefers-reduced-motion`.

## 6. Alineación: centrado por convención

El contenido de todo componente va **centrado**:
- la columna, centrada en la ventana;
- el texto, alineado al centro (`alignment="center"` y `anchorX={0.5}` en la escena, `text-align: center` en la capa semántica);
- los botones, chips y grupos, centrados en su fila;
- las grillas, centradas como bloque.

**Lectura**
- Un párrafo centrado necesita una medida corta: como máximo unos 60 caracteres por línea (`maxWidth` acorde al tamaño).
- Si no entra, se acorta el texto o se parte en más párrafos, no se alinea a la izquierda.

**Excepciones**
- Alinear a la izquierda (u otra disposición) es una decisión intencional, y **solo se hace si el usuario lo pide explícitamente para ese componente**. No se decide por estética ni por comodidad del layout.
- Cada excepción pedida se anota acá, con el componente y la fecha:

| Componente | Alineación | Pedido |
| ---------- | ---------- | ------ |
| Pie (`scene/footer.svelte`, `footer` del layout) | Una sola fila sobre una franja `paperFooter` a todo el ancho, sin logo propio ni borde. En escritorio, a los costados de la columna: «Powered by Essentia» a la izquierda; copyright y términos a la derecha (16 px, en `muted`), con las letras del logo centradas con las de «Powered by». Mide 90 px y llega al borde de la ventana. En una columna vuelve a centrado y apilado (14 px, 112 px de alto). | 2026-11-23, con el rediseño del pie; una sola fila desde 2026-11-30, pedido del usuario. |
| Botón del hero (`scene/prism-cta.svelte`, también en la navbar del showcase) | La lente con la flecha a la izquierda y el label al lado, no centrado. | Usuario, 2026-11-23: variante «Lente» con icono y aro. |
| Volver al showcase, en la página de un caso (`scene/back-button.svelte`) | El botón va al costado izquierdo del título; el título sigue centrado. | Usuario, 2026-11-26. |
| Franja de la card de un caso, en el showcase y en la home (`scene/case-card.svelte`) | Alineada al borde izquierdo de la captura: la ficha, y a su derecha el nombre y la línea; en un teléfono, la línea va debajo de los dos. | Usuario, 2026-12-30. |
| Resumen, preguntas y siguiente caso, en la página de un caso (`scene/case-summary.svelte`, `case-faq.svelte`, `case-next.svelte`) | Dos columnas alineadas a la izquierda; en un teléfono, una. | Usuario, 2026-12-30. |
| Historia, en la página de un caso (`scene/case-story.svelte`) | El texto y los trazos, a la izquierda, y las capturas a la derecha; en un teléfono, las capturas arriba y el texto debajo, a la izquierda. | Usuario, 2026-12-30. |
| Volver, en la portada de un caso en un teléfono (`scene/case-hero.svelte`) | En el borde izquierdo de la columna, a la altura de la marca; el resto sigue centrado. | 2026-12-30, con la portada de color. |
| Modal de un fundador (`lib/founder-dialog.svelte`) | Se cierra con una cruz, sin texto, en la esquina de arriba a la derecha; el contenido sigue centrado. La cruz entra y sale con el fundido del modal. | Usuario, 2026-11-27. |

## Checklist de un componente

- [ ] Contenido centrado, salvo una excepción pedida y anotada en la sección 6.
- [ ] Colores desde `PALETTE`, sin hex sueltos.
- [ ] Títulos con `InlineHeadline` y párrafos con `LeadInText` en la escena; `InlineHeadline` y `LeadIn` en la capa semántica.
- [ ] Ningún color fuera de la paleta: sin azul ni otro tono hasta que la identidad lo defina. El de un cliente (`CASE_COLOR`), solo en su caso.
- [ ] Las superficies `brand` (blancas) se separan del papel con vidrio, borde o sombra.
- [ ] Figuras con `FIGURE`: monocromo, un acento y línea fina.
- [ ] La capa semántica dice lo mismo que la escena.

/**
 * Contenido del sitio. Es la única fuente: la capa semántica (las rutas, el
 * HTML que indexan los buscadores y que se lee sin WebGL) y la escena del
 * canvas (`lib/scene/*`) dibujan lo mismo desde acá.
 *
 * Reglas de comunicación de Tres Medusas que este texto respeta:
 * - se vende la solución, no la tecnología (la IA y la automatización no son el titular);
 * - nada de «calidad garantizada» ni métricas que no estén medidas;
 * - tono claro y directo, sin jerga.
 *
 * Lo marcado con TODO es provisorio: placeholders hasta tener el contenido real.
 */

import type { RotatingTitle } from './scene/headline.js'

/** Contacto. TODO: dominio, página de empresa y número de WhatsApp reales. */
export const CONTACT = {
  email: 'hola@tresmedusas.com',
  linkedin: 'https://www.linkedin.com/company/tres-medusas',
  /** Número con código de país, solo dígitos (formato de wa.me). TODO: el real. */
  whatsapp: '10000000000',
  /** Mensaje con el que se abre la conversación. */
  whatsappMessage: 'Hola, quiero contarles un proceso que hoy hacemos a mano.',
} as const

export const SITE = {
  name: 'Tres Medusas',
  title: 'Tres Medusas — Software a medida e integraciones',
  description:
    'Resolvemos operaciones manuales y procesos fragmentados con software a medida e integraciones. Cada cambio pasa por tests, revisión y tu aprobación antes de llegar a tu sistema.',
} as const

export interface Link {
  label: string
  href: string
}

/** Escena de una página: su id es el ancla (`#nosotros`) y el `<section>` de la capa semántica. */
export interface Section {
  id: string
  /**
   * Etiqueta sobre el título («Tu proyecto»). Las secciones de la home y la
   * entrada del showcase no la llevan: repetía la navbar (pedido del usuario,
   * 2026-11-25).
   */
  label?: string
  /** Titular inline (DESIGN.md §3): lo que va en tinta y black, entre `**…**`. */
  title: string
  intro?: string
}

export interface Item {
  title: string
  body: string
}

/**
 * El contacto principal: no hay agenda, se escribe por WhatsApp y desde ahí se
 * coordina la llamada.
 */
const WRITE_US: Link = {
  label: 'Escríbenos por WhatsApp',
  href: `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(CONTACT.whatsappMessage)}`,
}

/** Navegación fija. Las anclas de la home funcionan también desde otra página. */
export const NAV: readonly Link[] = [
  { label: 'Cómo trabajamos', href: '/#como-trabajamos' },
  { label: 'Nosotros', href: '/#nosotros' },
  { label: 'Showcase', href: '/showcase' },
  { label: 'Contacto', href: '/#contacto' },
]

// ── Home ─────────────────────────────────────────────────────────

/** Hero: qué hacemos y un botón para agendar una reunión, centrados. */
export const HERO = {
  id: 'inicio',
  /**
   * El titular: «Construimos el software que tu empresa necesita.», con
   * palabras que van rotando (pedido del usuario, 2026-11-24). El texto fijo
   * va en `muted` y regular; las palabras que rotan, en `ink` y black. Arma
   * el texto `scene/headline.ts`.
   */
  headline: {
    before: 'Construimos',
    /** Qué construimos: artículo y sustantivo, que concuerdan. */
    what: [
      ['el', 'software'],
      ['la', 'identidad'],
      ['el', 'diseño'],
    ],
    /** En escritorio, la segunda línea empieza acá. */
    middle: 'que tu',
    /** Para quién. */
    who: ['empresa', 'negocio', 'emprendimiento'],
    after: 'necesita.',
  },
  /**
   * Lo que se busca: agendar una reunión (pedido del usuario, 2026-11-24).
   * Lleva al contacto, desde donde se coordina la llamada; el mismo href que
   * en `NAV`, para que el foco del teclado encuentre el botón.
   */
  primary: { label: 'Agendar reunión', href: '/#contacto' } satisfies Link,
} as const

export const HOW_WORK = {
  section: {
    id: 'como-trabajamos',
    title: 'Primero, **el problema.** Después, la herramienta.',
    intro: 'Cuatro pasos, siempre. Todos los proyectos los recorren, y nada llega a tu sistema sin tu aprobación.',
  } satisfies Section,
  /**
   * Las etapas las recorre un solo objeto 3D line art, con el scroll (DESIGN.md
   * §5, `scene/figures/pieces.ts`). Cuerpos con lead-in. `figure` es el cuadro
   * en reposo de cada etapa, de 640 × 427, para la capa semántica.
   */
  steps: [
    {
      title: 'Entendemos **tu operación**',
      body: 'Primero, escuchamos. Vemos cómo se hace hoy, dónde se pierde el tiempo y con qué sistemas trabajas.',
      figure: '/figures/como-trabajamos-1.webp',
    },
    {
      title: 'Lo dividimos en **hitos**',
      body: 'Hitos claros. Antes de construir, acordamos contigo qué entrega cada hito.',
      figure: '/figures/como-trabajamos-2.webp',
    },
    {
      title: 'Construimos con **verificación**',
      body: 'Nada sin verificar. Cada cambio pasa por tests automáticos y por una revisión independiente.',
      figure: '/figures/como-trabajamos-3.webp',
    },
    {
      title: 'Lo apruebas **tú**',
      body: 'Tú tienes la última palabra. Cada hito llega con un reporte de evidencia, y solo con tu ok pasa a tu sistema.',
      figure: '/figures/como-trabajamos-4.webp',
    },
  ] satisfies (Item & { figure: string })[],
} as const

/**
 * Casos de éxito en la home (pedido del usuario, 2026-12-02: «Lupa», elegida
 * entre varias propuestas): los casos del showcase a la vista, en cards
 * apaisadas en 2 × 2 (una columna en un teléfono), sin texto, y un vidrio con la forma de la card que
 * se pega a la que está bajo el puntero y la agranda hacia donde apunta.
 * Cada card abre la página del caso. Los casos son los destacados del
 * showcase (`FEATURED`).
 */
export const SUCCESS_CASES = {
  section: {
    id: 'casos',
    // TODO: copy definitivo.
    title: 'Así se ve un problema **resuelto.**',
  } satisfies Section,
  /** Debajo de los casos, el resto en el showcase (pedido del usuario, 2026-12-02). */
  more: { label: 'Conocer más trabajos', href: '/showcase' } satisfies Link,
} as const

export interface Person {
  /** Ancla de la persona en la capa semántica y en su modal. */
  id: string
  name: string
  /** Etiqueta sobre el nombre, en la card y en el modal («Fundador», «Fundadora»). */
  label: string
  role: string
  /** Bio corta: de dónde viene y qué hace en Tres Medusas. */
  bio: string
  /** Foto cuadrada en `static/founders/` (512 px, sin metadatos); sin ella se dibujan las iniciales. */
  photo?: string
  /** Dónde trabajó, por `id` de `COMPANIES`, en orden; en el modal, debajo de la bio. */
  companies?: readonly CompanyId[]
}

/** Una empresa en la que trabajó un fundador: su ícono, cuadrado, en `static/companies/`. */
export interface Company {
  name: string
  logo: string
}

/** Las empresas de los fundadores (íconos que pasó el usuario, 2026-12-04). */
export const COMPANIES = {
  'brown-bee': { name: 'Brown Bee', logo: '/companies/brown-bee.png' },
  'wonder-studio': { name: 'Wonder Studio', logo: '/companies/wonder-studio.png' },
  konabos: { name: 'Konabos', logo: '/companies/konabos.png' },
  'mercado-libre': { name: 'Mercado Libre', logo: '/companies/mercado-libre.png' },
  telecom: { name: 'Telecom', logo: '/companies/telecom.png' },
  hydra: { name: 'Hydra', logo: '/companies/hydra.png' },
  frelo: { name: 'Frelo', logo: '/companies/frelo.png' },
} as const satisfies Record<string, Company>

export type CompanyId = keyof typeof COMPANIES

export const ABOUT = {
  section: {
    id: 'nosotros',
    // TODO: copy definitivo.
    title: '**Tres fundadores.** Un equipo que construye **contigo.**',
    // Sin intro (pedido del usuario, 2026-11-27).
  } satisfies Section,
  foundersLabel: 'Fundadores',
  /**
   * El modal de cada fundador. La card no lleva «Conocer a …» (pedido del
   * usuario, 2026-11-27): se abre con un clic en la card o con el nombre,
   * que es el link en la capa semántica.
   */
  card: {
    close: 'Cerrar',
    /** Sobre las empresas de cada fundador (pedido del usuario, 2026-12-04). */
    companies: 'Dejó su huella en',
  },
  // Bios elegidas por el usuario, 2026-12-03. El equipo actual no se muestra por ahora.
  // Cada bio abre con una oración corta (2 a 6 palabras) que hace de lead-in.
  founders: [
    { id: 'sofia-dome', name: 'Sofia Dome', label: 'Fundadora', role: 'Sr Designer', bio: 'Diseño marcas hace siete años. Me gusta que una marca se reconozca antes de leer su nombre.', photo: '/founders/sofia-dome.jpg', companies: ['brown-bee', 'wonder-studio'] },
    { id: 'uriel-rivero', name: 'Uriel Rivero', label: 'Fundador', role: 'Sr Software Engineer', bio: 'Velocidad con control. Lo busco bajando la montaña en bici, y también en cada sistema que construyo.', photo: '/founders/uriel-rivero.jpg', companies: ['konabos', 'mercado-libre', 'telecom', 'frelo'] },
    { id: 'matias-caballero', name: 'Matias Caballero', label: 'Fundador', role: 'Sr Software Engineer', bio: 'Automatizo lo repetitivo. Armo sistemas que responden cada consulta al instante, para que ningún cliente quede esperando.', photo: '/founders/matias-caballero.jpg', companies: ['konabos', 'hydra', 'frelo'] },
  ] satisfies Person[] as readonly Person[],
} as const

export const CONTACT_SECTION = {
  section: {
    id: 'contacto',
    /** Pedido del usuario, 2026-11-27: Tres Medusas hace soluciones integrales, sin foco en WhatsApp ni solo en el software. */
    title: 'Lo que necesites, **lo solucionamos.**',
    intro: 'No hace falta tenerlo claro. Cuéntanos qué te frena y armamos juntos la mejor forma de resolverlo.',
  } satisfies Section,
  /** Por WhatsApp, con el botón del hero (pedido del usuario, 2026-11-27: «Contáctanos»; sin el mail ni LinkedIn). */
  primary: { ...WRITE_US, label: 'Contáctanos' } satisfies Link,
  /** Pedido del usuario, 2026-11-27. */
  secondary: { label: 'Conocer nuestros trabajos', href: '/showcase' } satisfies Link,
} as const

/** Escenas de la home, en orden. */
export const HOME_SCENES = [HERO.id, HOW_WORK.section.id, SUCCESS_CASES.section.id, ABOUT.section.id, CONTACT_SECTION.section.id] as const

// ── Showcase ─────────────────────────────────────────────────────

/**
 * La previsualización de un caso: una captura o una imagen de 16:10 y, si
 * tiene, un video que se mueve sobre ella. Los casos van de una landing a un
 * manual de marca, un logo o una app, así que cada uno dice cómo encaja en
 * su card.
 */
export interface CasePreview {
  /** Imagen en `static/casos/`. Un SVG va con `width`/`height` a 3× de su `viewBox` (DESIGN.md §4). */
  src: string
  /** Qué se ve, para quien no la ve. */
  alt: string
  /**
   * `cover` (por defecto): llena la card y recorta, como una captura de
   * pantalla. `contain`: entra entera, con aire, sobre `background`, como un logo.
   */
  fit?: 'cover' | 'contain'
  /** `top`: una captura alta (una landing entera) se ve desde arriba. @default 'center' */
  align?: 'top' | 'center'
  /**
   * Fondo de la card detrás de la imagen: el papel, `brandDeep` o el color del
   * cliente (`client`), cuando la imagen ya viene sobre él: sin borde, se
   * funde con el marco y con la portada. @default 'paper'
   */
  background?: 'paper' | 'deep' | 'client'
  /**
   * Video en `static/casos/video/`, de la misma proporción que la imagen y con
   * ella como primer cuadro. Si no llega, queda la imagen.
   */
  video?: string
}

/** La marca del cliente, que va en una ficha cuadrada (`scene/case-mark.svelte`). */
export interface CaseLogo {
  /** Imagen en `static/casos/logos/`. Un SVG va con `width`/`height` a 3× (DESIGN.md §4). */
  src: string
  /** Ancho / alto. */
  aspect: number
}

export interface Project {
  id: string
  /** Titular inline (DESIGN.md §3): sin `**…**`, va entero destacado. */
  name: string
  /** Qué es: «Software», «Web», «Marca». */
  kind: string
  /** Qué hicimos, en una línea: en su card del showcase y en la portada de su página. */
  line: string
  /** Titular inline de su página (DESIGN.md §3). */
  headline: string
  /** Sin logo, la ficha lleva la inicial. */
  logo?: CaseLogo
  /** Va también en los casos de éxito de la home (`FEATURED`). */
  featured?: boolean
  preview: CasePreview
}

export const SHOWCASE = {
  section: {
    id: 'showcase',
    /** La primera variante de `headline` (la capa semántica y el movimiento reducido). */
    title: '**Empresas** que confiaron en nosotros.',
    // Sin bajada: el título y los casos (pedido del usuario, 2026-11-25).
  } satisfies Section,
  /**
   * El título, animado como el del hero (pedido del usuario, 2026-11-25): la
   * primera palabra rota entre quienes confiaron en el estudio.
   */
  headline: {
    before: '',
    words: ['Empresas', 'Marcas', 'Emprendedores', 'Colegios'],
    /** En escritorio, la segunda línea empieza en «en» (como los cortes del hero). */
    after: 'que confiaron\nen nosotros.',
  } satisfies RotatingTitle,
  /**
   * En la navbar, a la derecha de los links, el mismo botón del hero (pedido
   * del usuario, 2026-11-25): «Agendar reunión», con su estilo y su destino.
   */
  primary: HERO.primary,
  title: 'Showcase — Tres Medusas',
  description: 'Landings, identidades, logos y aplicaciones construidos por Tres Medusas.',
  /**
   * Los casos, en fila (pedido del usuario, 2026-11-25): cada card es la
   * previsualización en un marco del color del cliente, con su marca, su
   * nombre y una línea (pedido del usuario, 2026-12-30), y abre la página del
   * caso (`/showcase/{id}`). El color está en `CASE_COLOR` (`tokens.ts`) y el
   * cuerpo de la página, en `cases.ts`.
   */
  projects: [
    {
      id: 'aplynaut',
      name: 'Aplynaut',
      kind: 'Software',
      line: 'Tu búsqueda de trabajo, revisada cada mañana',
      headline: 'Buscas trabajo, **llega el paquete armado.**',
      logo: { src: '/casos/logos/aplynaut.svg', aspect: 1 },
      featured: true,
      preview: { src: '/casos/aplynaut.webp', alt: 'Portada de Aplynaut, con sus astronautas.', video: '/casos/video/aplynaut.mp4' },
    },
    {
      id: 'colegio-marin',
      name: 'Colegio Marín',
      kind: 'Web',
      line: 'El sitio de un colegio de Beccar fundado en 1912',
      headline: 'Un colegio entero, **en un solo sitio.**',
      logo: { src: '/casos/logos/colegio-marin.webp', aspect: 2134 / 2481 },
      featured: true,
      preview: { src: '/casos/colegio-marin.webp', alt: 'Portada del sitio, con el frente del colegio.', video: '/casos/video/colegio-marin.mp4' },
    },
    {
      id: 'pulso',
      name: 'Pulso',
      kind: 'Software',
      line: 'App de entrenamiento para un coach y sus alumnos',
      headline: 'Un coach, **todos sus alumnos a la vista.**',
      featured: true,
      preview: { src: '/casos/pulso.webp', alt: 'Tres pantallas de la app del alumno.', background: 'client', video: '/casos/video/pulso.mp4' },
    },
    {
      id: 'carpinteria-ranch',
      name: 'Carpintería Ranch',
      kind: 'Web',
      line: 'Cocinas, placards y muebles de living en Caballito',
      headline: 'Un mueble a medida, **del ancho de tu pared.**',
      logo: { src: '/casos/logos/carpinteria-ranch.svg', aspect: 720 / 356 },
      featured: true,
      preview: { src: '/casos/carpinteria-ranch.webp', alt: 'Portada del sitio, con una cocina y su medida.', video: '/casos/video/carpinteria-ranch.mp4' },
    },
    {
      id: 'rezuma',
      name: 'Rezuma',
      kind: 'Marca',
      line: 'Marca y packaging para sopas caseras congeladas',
      headline: 'Unas sopas caseras, **con marca propia.**',
      preview: { src: '/casos/rezuma.webp', alt: 'Las bolsas de sopa, el folleto y el stand de la marca.', background: 'client' },
    },
    {
      id: 'coque',
      name: 'Coque',
      kind: 'Marca',
      line: 'Identidad, manual de marca y flyers',
      headline: 'Una marca con voz, **en cada pieza.**',
      logo: { src: '/casos/logos/coque.svg', aspect: 1 },
      preview: { src: '/casos/coque.webp', alt: 'El flyer y el wordmark naranja sobre negro.', background: 'client' },
    },
  ] satisfies Project[] as readonly Project[],
  /** El cierre: por ahora no se muestra (pedido del usuario, 2026-11-25). */
  closing: {
    section: {
      id: 'siguiente',
      label: 'Tu proyecto',
      title: '¿El próximo es **el tuyo?** Empecemos por tu proceso.',
      intro: 'Hablemos primero. Cuéntanos qué proceso te quita tiempo.',
    } satisfies Section,
    primary: WRITE_US,
    secondary: { label: 'Volver al inicio', href: '/' } satisfies Link,
  },
} as const

/** Los casos de éxito de la home: los destacados del showcase, en su orden (pedido del usuario, 2026-12-30). */
export const FEATURED: readonly Project[] = SHOWCASE.projects.filter((p) => p.featured)

/**
 * Escenas del showcase: la entrada con los casos (una sola escena, que
 * scrollea adentro). Por ahora sin el cierre (`SHOWCASE.closing`; pedido del
 * usuario, 2026-11-25).
 */
export const SHOWCASE_SCENES = [SHOWCASE.section.id] as const

// ── Términos y condiciones ───────────────────────────────────────

/** TODO: página de ejemplo; el texto legal definitivo está por escribirse. */
export const TERMS = {
  section: {
    id: 'terminos',
    label: 'Legal',
    title: 'Términos y condiciones.',
    intro: 'Página de ejemplo. El texto definitivo está en preparación.',
  } satisfies Section,
  title: 'Términos y condiciones — Tres Medusas',
  description: 'Términos y condiciones de uso del sitio y de los servicios de Tres Medusas.',
  items: [
    {
      title: 'Uso del sitio',
      body: 'Texto de ejemplo. Aquí van las condiciones para usar este sitio y su contenido.',
    },
    {
      title: 'Servicios',
      body: 'Texto de ejemplo. Aquí va el alcance de los servicios y cómo se acuerda cada proyecto.',
    },
    {
      title: 'Privacidad',
      body: 'Texto de ejemplo. Aquí va cómo tratamos los datos que nos compartes al escribirnos.',
    },
  ] satisfies Item[] as readonly Item[],
} as const

/** Escenas de la página de términos: una sola. */
export const TERMS_SCENES = [TERMS.section.id] as const

// ── Página de cada caso ──────────────────────────────────────────
/** La ruta de la página de un caso. */
export const caseHref = (id: string) => `/showcase/${id}`

/**
 * La página de un caso, que abre su card en el showcase (pedido del usuario,
 * 2026-11-25): la portada sobre el color del cliente (la marca, el titular,
 * una línea y la previsualización, entre el color y el papel; pedido del
 * usuario, 2026-12-30), con el botón de volver al costado, y después el cuerpo
 * (`cases.ts`), una escena por parte (`CASE_SCENES`). Sin etiqueta y sin «Agendar reunión» (pedido del usuario,
 * 2026-11-26).
 */
export const CASE_PAGE = {
  /** Volver al showcase: en la escena es un botón con una flecha, sin texto (el label es para la capa semántica). */
  back: { label: 'Volver al showcase', href: '/showcase' } satisfies Link,
  /**
   * Volver a los casos de la home, si el caso se abrió desde ahí (pedido del
   * usuario, 2026-12-02): el mismo botón, a otro destino (`case-origin.svelte.ts`).
   */
  backHome: { label: 'Volver a los casos', href: `/#${SUCCESS_CASES.section.id}` } satisfies Link,
  /**
   * El cierre, después del siguiente caso (pedido del usuario, 2026-12-30): el
   * de la home, con el texto del showcase y sus mismos botones.
   */
  closing: {
    section: {
      id: CONTACT_SECTION.section.id,
      title: SHOWCASE.closing.section.title,
      intro: SHOWCASE.closing.section.intro,
    } satisfies Section,
    links: [CONTACT_SECTION.primary, CONTACT_SECTION.secondary] satisfies Link[] as readonly Link[],
  },
} as const

/** El encabezado de la página de un caso: una sección como las demás, sin etiqueta. */
export function caseSection(project: Project): Section {
  return { id: 'caso', title: project.headline, intro: project.line }
}

/**
 * Escenas de la página de un caso, en orden (pedido del usuario, 2026-12-30:
 * un deck como el de la home): la portada, el resumen, la historia, el
 * proceso, las preguntas, el siguiente caso y el cierre.
 */
export const CASE_SCENES = ['caso', 'resumen', 'historia', 'proceso', 'preguntas', 'siguiente-caso', CASE_PAGE.closing.section.id] as const

/** El caso de una ruta `/showcase/{id}`, si existe. */
export function caseOf(path: string): Project | undefined {
  const match = /^\/showcase\/([^/]+)\/?$/.exec(path)
  return match ? SHOWCASE.projects.find((p) => p.id === match[1]) : undefined
}

export type Page = 'home' | 'showcase' | 'case' | 'terms'

/** Qué página del deck es una ruta. */
export function pageOf(path: string): Page {
  const clean = path.replace(/\/$/, '')
  if (clean === '/showcase') return 'showcase'
  if (caseOf(clean)) return 'case'
  return clean === '/terminos' ? 'terms' : 'home'
}

/** Escenas de cada página, por ruta. */
export function scenesOf(path: string): readonly string[] {
  return { home: HOME_SCENES, showcase: SHOWCASE_SCENES, case: CASE_SCENES, terms: TERMS_SCENES }[pageOf(path)]
}

/**
 * El lugar de un caso en las cards de una página: en la home, entre los
 * destacados; en las demás, en el showcase. -1 si no está.
 */
export function caseIndex(page: Page, project: Project): number {
  return (page === 'home' ? FEATURED : SHOWCASE.projects).indexOf(project)
}

/** Pie de todas las páginas: «Powered by Essentia», copyright y términos. */
export const FOOTER = {
  terms: { label: 'Términos y condiciones.', href: '/terminos' } satisfies Link,
  /** El año sale del build: el sitio se prerenderiza. */
  copyright: (year: number) => `Copyright© ${year}`,
  poweredBy: 'Powered by',
  essentia: 'Essentia',
} as const

/** Iniciales de un nombre, para el avatar sin foto: «Fundador Uno» → «FU». */
export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('')
}

/**
 * El cuerpo de la página de cada caso: lo que va debajo de su portada. Vive
 * aparte de `content.ts` porque ese módulo entra al primer JS (lo importa el
 * layout) y esto solo hace falta en `/showcase/{id}`. Lo leen la capa
 * semántica y la escena, como todo el contenido.
 *
 * Solo datos comprobables: sin citas, plazos ni aprobaciones que no tengan
 * respaldo.
 */

/** Un número del resumen: algo que se puede contar en lo que se entregó. */
export interface CaseNumber {
  value: number
  label: string
}

/** Un dato de la ficha. */
export interface CaseFact {
  label: string
  value: string
}

/** Un paso de la historia: una imagen y su texto debajo. */
export interface CaseStep {
  /** Titular inline (DESIGN.md §3). */
  title: string
  body: string
  /** En `static/casos/`, 16:10. */
  media: {
    src: string
    alt: string
    /** `client`: la imagen ya viene sobre el color del cliente y llena su lugar, sin margen. */
    background?: 'client'
  }
}

/** Una etapa de cómo se hizo, en el orden de `HOW_WORK`. */
export interface CaseStage {
  title: string
  body: string
  /** Lo que quedó de la etapa: hasta tres. */
  facts: readonly string[]
}

export interface CaseQuestion {
  question: string
  answer: string
}

export interface CaseBody {
  /** El contexto, con lead-in. */
  summary: string
  numbers: readonly CaseNumber[]
  facts: readonly CaseFact[]
  story: readonly CaseStep[]
  process: readonly CaseStage[]
  faq: readonly CaseQuestion[]
}

/** El cuerpo de cada caso, por su `id` en `SHOWCASE.projects`. */
export const CASES: Readonly<Record<string, CaseBody>> = {
  aplynaut: {
    summary: 'Un producto propio. Aplynaut lee fuentes de empleo para perfiles de desarrollo, puntúa cada oferta contra tu CV y prepara el CV, la carta y las respuestas. Tú decides qué se aprueba.',
    numbers: [
      { value: 12, label: 'fuentes de ofertas integradas' },
      { value: 6, label: 'vistas en el panel' },
      { value: 466, label: 'archivos de pruebas automáticas' },
    ],
    facts: [
      { label: 'Cliente', value: 'Producto propio' },
      { label: 'Rubro', value: 'Búsqueda de empleo' },
      { label: 'Tipo de trabajo', value: 'Producto de software' },
      { label: 'Servicios', value: 'Diseño de producto, desarrollo e identidad' },
      { label: 'Tecnología', value: 'TypeScript, Next.js, React y SQLite' },
      { label: 'Año', value: '2026' },
    ],
    story: [
      {
        title: 'Cada mañana, **lo que encaja.**',
        body: 'Todo llega puntuado. Las ofertas que pasan el corte vienen con su CV, su carta y sus respuestas.',
        media: { src: '/casos/aplynaut-ofertas.webp', alt: 'Cinco ofertas del día, cada una con su puntaje' },
      },
      {
        title: 'Un paquete, **listo para aprobar.**',
        body: 'La decisión es tuya. Cada paquete se aprueba, se edita o se descarta con un clic.',
        media: { src: '/casos/aplynaut-paquetes.webp', alt: 'Panel con tres paquetes para aprobar hoy' },
      },
      {
        title: 'Nada se **inventa.**',
        body: 'Cada dato tiene origen. El CV solo dice lo que está en tu perfil, y lo demás se bloquea antes de armar el paquete.',
        media: { src: '/casos/aplynaut-app.webp', alt: 'Revisión diaria: la lista de ofertas y el CV preparado' },
      },
    ],
    process: [
      {
        title: 'Entendimos **la rutina.**',
        body: 'Primero, el recorrido. Definimos qué hace cada mañana una persona que busca trabajo y qué datos puede usar el sistema.',
        facts: ['Un perfil por persona', 'Fuentes de ofertas configurables', 'Los datos, en la computadora de cada uno'],
      },
      {
        title: 'Lo dividimos **en partes.**',
        body: 'Cambios chicos. El trabajo se organizó en tickets que se revisan de a uno.',
        facts: ['Plan escrito desde el primer día', 'Lectura, puntaje y paquete por separado'],
      },
      {
        title: 'Construimos **con pruebas.**',
        body: 'Todo se comprueba. Cada paquete pasa controles antes de mostrarse.',
        facts: ['466 archivos de pruebas', 'Control que bloquea datos inventados', 'Revisión del PDF del CV'],
      },
      {
        title: 'La decisión **es tuya.**',
        body: 'Nada sale solo. Postular sin aprobación viene apagado.',
        facts: ['Aprobar, editar o descartar', 'Un freno para todas las corridas'],
      },
    ],
    faq: [
      {
        question: '¿Mis datos salen de mi computadora?',
        answer: 'Tus datos y paquetes se guardan en tu computadora. Para escribir y puntuar, Aplynaut envía a Claude la oferta y las partes de tus datos que la tarea necesita.',
      },
      {
        question: '¿Se envía algo sin mi aprobación?',
        answer: 'No por defecto. La postulación automática viene apagada y solo la puedes activar tú, después de cumplir condiciones de revisión.',
      },
      {
        question: '¿Inventa experiencia en el CV?',
        answer: 'No. El CV usa solo lo que está en tus datos.',
      },
    ],
  },
  'colegio-marin': {
    summary: 'Un sitio institucional. El Colegio Carmen Arriola de Marín, de Beccar, reúne allí sus niveles, los ingresos, el acceso a los campus virtuales y la vida del colegio.',
    numbers: [
      { value: 3, label: 'niveles con sección propia' },
      { value: 17, label: 'páginas publicadas' },
      { value: 1912, label: 'año de fundación del colegio' },
    ],
    facts: [
      { label: 'Cliente', value: 'Grupo Educativo Marín' },
      { label: 'Rubro', value: 'Educación' },
      { label: 'Ubicación', value: 'Beccar, Buenos Aires' },
      { label: 'Tipo de trabajo', value: 'Sitio institucional' },
      { label: 'Servicios', value: 'Diseño y desarrollo web' },
      { label: 'Tecnología', value: 'Next.js, en Vercel' },
    ],
    story: [
      {
        title: 'Cada nivel, **con su lugar.**',
        body: 'Tres secciones claras. Inicial, Primaria y Secundaria tienen su propia página, con sus propuestas.',
        media: { src: '/casos/colegio-marin-niveles.webp', alt: 'Los tres niveles del colegio, cada uno con su foto' },
      },
      {
        title: 'Los accesos, **a mano.**',
        body: 'Desde una sola página. Las familias llegan a la inscripción, los campus virtuales y las novedades.',
        media: { src: '/casos/colegio-marin-accesos.webp', alt: 'Página de accesos rápidos del colegio' },
      },
      {
        title: 'Un colegio que **se deja ver.**',
        body: 'Fotos e historia. La galería muestra el edificio, los actos y el deporte.',
        media: { src: '/casos/colegio-marin-galeria.webp', alt: 'Galería de fotos del colegio' },
      },
    ],
    process: [
      {
        title: 'Entendimos **el colegio.**',
        body: 'Primero, el contenido. Ordenamos lo que el colegio necesita comunicar.',
        facts: ['Tres niveles educativos', 'Historia, misión y autoridades', 'Ingresos y contacto'],
      },
      {
        title: 'Lo dividimos **en secciones.**',
        body: 'Cada tema, en su lugar. Las partes se entienden por separado.',
        facts: ['Niveles', 'Vida del colegio', 'Accesos y contacto'],
      },
      {
        title: 'Construimos **el sitio.**',
        body: 'Pensado para actualizarse. El contenido vive en un gestor separado de las páginas.',
        facts: ['17 páginas', 'Gestor de contenido propio', 'Formulario de contacto'],
      },
      {
        title: 'Lo publicamos **en su dominio.**',
        body: 'Listo para las familias. El colegio tiene su contenido en un solo lugar.',
        facts: ['Escritorio y teléfono', 'Privacidad y términos'],
      },
    ],
    faq: [
      {
        question: '¿Qué encuentran las familias en el sitio?',
        answer: 'Los tres niveles, los ingresos, los accesos a los campus virtuales, la galería, la historia y los datos de contacto.',
      },
      {
        question: '¿Se puede actualizar el contenido?',
        answer: 'Sí. El sitio usa un gestor de contenido separado de las páginas públicas.',
      },
      {
        question: '¿Con qué está hecho?',
        answer: 'Con Next.js, publicado en Vercel.',
      },
    ],
  },
  pulso: {
    summary: 'Una app con dos caras. El alumno ve su entrenamiento en el teléfono y el coach sigue a sus alumnos desde un panel de escritorio.',
    numbers: [
      { value: 2, label: 'caras: alumno y coach' },
      { value: 22, label: 'pantallas entre alumno y coach' },
      { value: 342, label: 'archivos de pruebas automáticas' },
    ],
    facts: [
      { label: 'Cliente', value: 'Coach independiente' },
      { label: 'Rubro', value: 'Entrenamiento' },
      { label: 'Tipo de trabajo', value: 'App web móvil y panel de escritorio' },
      { label: 'Servicios', value: 'Diseño de producto y desarrollo de software' },
      { label: 'Tecnología', value: 'Next.js, React, Postgres y Drizzle' },
      { label: 'Año', value: '2026' },
    ],
    story: [
      {
        title: 'El entrenamiento **de hoy.**',
        body: 'Se abre y se entrena. El alumno registra peso y repeticiones, serie por serie.',
        media: { src: '/casos/pulso-alumno.webp', alt: 'Un ejercicio en la app del alumno', background: 'client' },
      },
      {
        title: 'El progreso, **a la vista.**',
        body: 'Cada ejercicio guarda su historia. El alumno ve su mejor marca y cómo avanza.',
        media: { src: '/casos/pulso-progreso.webp', alt: 'Gráfico de progreso de un ejercicio', background: 'client' },
      },
      {
        title: 'El coach sabe **a quién mirar.**',
        body: 'Un panel de escritorio. Desde allí abre cada ficha, arma programas y escribe a sus alumnos.',
        media: { src: '/casos/pulso-coach.webp', alt: 'Panel del coach con los alumnos que necesitan atención' },
      },
    ],
    process: [
      {
        title: 'Entendimos **el método.**',
        body: 'Primero, el uso. Escribimos quién usa la app, para qué y qué no debe inventar el software.',
        facts: ['Dos usuarios: alumno y coach', 'Recorridos principales descritos'],
      },
      {
        title: 'Lo dividimos **en fases.**',
        body: 'Cada fase cierra algo. El plan dice cuándo empieza y cuándo termina cada una.',
        facts: ['Plan de entrega escrito', 'Entregas que se pueden probar'],
      },
      {
        title: 'Construimos **con pruebas.**',
        body: 'El código se comprueba solo, también en el navegador.',
        facts: ['342 archivos de pruebas', '68 recorridos de punta a punta', 'Accesibilidad y uso sin conexión'],
      },
      {
        title: 'Lo entregamos **documentado.**',
        body: 'Queda todo escrito. El estado del producto vive junto al código.',
        facts: ['Guía de puesta en marcha', 'Descarga y borrado de datos personales'],
      },
    ],
    faq: [
      {
        question: '¿Qué ve el alumno?',
        answer: 'Su entrenamiento de hoy, su historial, el check-in, la nutrición y su perfil.',
      },
      {
        question: '¿Qué hace el coach?',
        answer: 'Ve a sus alumnos, edita programas, los asigna, administra ejercicios y responde mensajes.',
      },
      {
        question: '¿Funciona sin conexión?',
        answer: 'El registro del entrenamiento está preparado para cortes de red y la app muestra cuando no hay conexión.',
      },
    ],
  },
  'carpinteria-ranch': {
    summary: 'Un sitio para una carpintería de Caballito. Reúne la medida de la pared, los trabajos hechos y el pedido de presupuesto por WhatsApp.',
    numbers: [
      { value: 25, label: 'trabajos en el catálogo' },
      { value: 6, label: 'tipos de mueble para filtrar' },
      { value: 3, label: 'ambientes que responden a la medida' },
    ],
    facts: [
      { label: 'Cliente', value: 'Carpintería Ranch Muebles a Medida' },
      { label: 'Rubro', value: 'Muebles a medida' },
      { label: 'Ubicación', value: 'Caballito, Buenos Aires' },
      { label: 'Tipo de trabajo', value: 'Sitio comercial con pedido de presupuesto' },
      { label: 'Servicios', value: 'Diseño, desarrollo web y renders' },
      { label: 'Tecnología', value: 'HTML, CSS, JavaScript y GSAP' },
      { label: 'Año', value: '2026' },
    ],
    story: [
      {
        title: 'La medida, **con el dedo.**',
        body: 'Se arrastra la cinta. El mueble responde al ancho elegido en una cocina, un living y un placard.',
        media: { src: '/casos/carpinteria-ranch-medida.webp', alt: 'Un mueble de living con su medida de ancho' },
      },
      {
        title: 'Trabajos reales, **a un filtro.**',
        body: 'Fotos de obra. El catálogo se ordena en seis tipos de mueble.',
        media: { src: '/casos/carpinteria-ranch-catalogo.webp', alt: 'Catálogo de trabajos con filtros por tipo de mueble' },
      },
      {
        title: 'Dos preguntas, **y a WhatsApp.**',
        body: 'Un pedido corto. Se elige el mueble, se cargan los datos y la conversación sigue por WhatsApp.',
        media: { src: '/casos/carpinteria-ranch-cotizador.webp', alt: 'Formulario de pedido de presupuesto' },
      },
    ],
    process: [
      {
        title: 'Entendimos **el oficio.**',
        body: 'Primero, el negocio. Estudiamos la oferta y cómo llegan los pedidos antes de diseñar.',
        facts: ['Plan del sitio por escrito', 'Decisiones documentadas'],
      },
      {
        title: 'Lo dividimos **en piezas.**',
        body: 'Tres piezas claras. Cada una se puede comprobar por separado.',
        facts: ['Portada con medida', 'Catálogo con filtros', 'Pedido de presupuesto'],
      },
      {
        title: 'Construimos **con cuidado.**',
        body: 'También en los detalles. El sitio se usa con el dedo, con teclado y sin animaciones.',
        facts: ['Pruebas automáticas en cada cambio', 'Foco visible para teclado', 'Versión con movimiento reducido'],
      },
      {
        title: 'Lo cargamos **con obra real.**',
        body: 'Fotos propias. El catálogo muestra trabajos terminados del taller.',
        facts: ['25 trabajos', 'Reseñas de Google', 'Dirección, horarios y preguntas'],
      },
    ],
    faq: [
      {
        question: '¿Cómo llega un pedido de presupuesto?',
        answer: 'La persona elige el mueble, puede indicar el ancho de la pared y sigue por WhatsApp.',
      },
      {
        question: '¿Se ven trabajos hechos?',
        answer: 'Sí. El catálogo muestra fotos de obra, con retoque de luz, ordenadas por tipo de mueble.',
      },
      {
        question: '¿Hace falta saber la medida exacta?',
        answer: 'No. La medida es aproximada y la carpintería mide en la casa antes de fabricar.',
      },
    ],
  },
  rezuma: {
    summary: 'Una marca de sopas de autor. Trabajamos su identidad, el packaging, un folleto para negocios y un stand, todo con el mismo sistema visual.',
    numbers: [
      { value: 6, label: 'líneas de trabajo' },
      { value: 3, label: 'secciones en el folleto' },
      { value: 2, label: 'líneas de sopas: del año y de verano' },
    ],
    facts: [
      { label: 'Cliente', value: 'Rezuma' },
      { label: 'Rubro', value: 'Alimentos' },
      { label: 'Tipo de trabajo', value: 'Identidad de marca y packaging' },
      { label: 'Servicios', value: 'Identidad, packaging, fotografía, papelería, stand y material de punto de venta' },
      { label: 'Año', value: '2024' },
    ],
    story: [
      {
        title: 'Cada sopa, **su color.**',
        body: 'Un sistema para toda la línea. El nombre del sabor va en grande y todos comparten la misma estructura.',
        media: { src: '/casos/rezuma-packaging.webp', alt: 'Bolsas de sopa con sus etiquetas', background: 'client' },
      },
      {
        title: 'Para vender **a otros negocios.**',
        body: 'Un folleto claro. Presenta quiénes son, los beneficios para negocios y las sopas del año y de verano.',
        media: { src: '/casos/rezuma-folleto.webp', alt: 'Folleto abierto con las sopas de la línea', background: 'client' },
      },
      {
        title: 'La marca **sale a la calle.**',
        body: 'Un stand propio. Lleva el logo, la ilustración de la cuchara y la taza y la frase «Sopas de autor».',
        media: { src: '/casos/rezuma-stand.webp', alt: 'Stand de la marca al aire libre', background: 'client' },
      },
    ],
    process: [
      {
        title: 'Entendimos **la marca.**',
        body: 'Primero, el producto. Sopas congeladas, caseras y de autor.',
        facts: ['Venta a personas y a negocios'],
      },
      {
        title: 'Lo dividimos **en piezas.**',
        body: 'Una base común. Cada pieza parte del mismo sistema.',
        facts: ['Identidad', 'Packaging', 'Folleto y stand'],
      },
      {
        title: 'Armamos **el sistema.**',
        body: 'Todo se repite con sentido. Logo, tipografía e ilustración son los mismos en cada pieza.',
        facts: ['Un color por sabor', 'La cuchara y la taza como ilustración'],
      },
      {
        title: 'La llevamos **a la calle.**',
        body: 'Impresa y en uso. La marca vive en etiquetas, papel y ferias.',
        facts: ['Packaging por sabor', 'Folleto para negocios', 'Stand'],
      },
    ],
    faq: [
      {
        question: '¿Qué incluyó el trabajo?',
        answer: 'Identidad, packaging, fotografía, papelería, stand y material de punto de venta.',
      },
      {
        question: '¿Cómo se distingue cada sabor?',
        answer: 'Cada etiqueta usa un color y el nombre del sabor en grande, sobre la misma estructura.',
      },
      {
        question: '¿Hay material para vender a negocios?',
        answer: 'Sí. Un folleto con quiénes somos, beneficios para negocios y las sopas.',
      },
    ],
  },
  coque: {
    summary: 'Una marca de estilo marcado. Trabajamos su identidad, el manual de marca y los flyers de sus eventos.',
    numbers: [
      { value: 3, label: 'entregas: identidad, manual y flyers' },
      { value: 1, label: 'manual de marca' },
      { value: 5, label: 'letras, y una es un corazón' },
    ],
    facts: [
      { label: 'Cliente', value: 'Coque' },
      { label: 'Tipo de trabajo', value: 'Identidad de marca' },
      { label: 'Servicios', value: 'Identidad, manual de marca y flyers' },
      { label: 'Entregables', value: 'Wordmark, manual de marca y flyers' },
    ],
    story: [
      {
        title: 'Un corazón **en el nombre.**',
        body: 'La O es un corazón. Las cinco letras comparten el mismo grosor de trazo.',
        media: { src: '/casos/coque-wordmark.webp', alt: 'Wordmark de Coque en naranja sobre negro, con un corazón en lugar de la O' },
      },
      {
        title: 'Un nombre **en vertical.**',
        body: 'Se reconoce rápido. En el flyer, el wordmark naranja cruza la pieza de punta a punta.',
        media: { src: '/casos/coque-flyer.webp', alt: 'Flyer con el wordmark naranja sobre un collage oscuro', background: 'client' },
      },
    ],
    process: [
      {
        title: 'Entendimos **el carácter.**',
        body: 'Primero, la voz. La identidad parte de una marca de estilo marcado.',
        facts: ['Pensada para eventos'],
      },
      {
        title: 'Lo dividimos **en entregas.**',
        body: 'Tres entregas. Cada una se apoya en la anterior.',
        facts: ['Identidad', 'Manual de marca', 'Flyers'],
      },
      {
        title: 'Armamos **el sistema.**',
        body: 'Naranja sobre oscuro. El nombre manda en cada pieza.',
        facts: ['Wordmark vertical', 'Fondo de collage'],
      },
      {
        title: 'Lo dejamos **por escrito.**',
        body: 'El manual ordena. Las piezas nuevas parten de las mismas reglas.',
        facts: ['Reglas de uso de la marca'],
      },
    ],
    faq: [
      {
        question: '¿Qué incluyó el trabajo?',
        answer: 'Identidad, manual de marca y flyers.',
      },
      {
        question: '¿Para qué sirve un manual de marca?',
        answer: 'Reúne las reglas de uso de la marca para que cada pieza nueva mantenga el mismo carácter.',
      },
      {
        question: '¿Cómo se ve el flyer?',
        answer: 'Lleva el wordmark naranja en vertical sobre un collage oscuro.',
      },
    ],
  },
}

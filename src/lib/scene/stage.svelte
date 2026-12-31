<script lang="ts">
  import { untrack } from 'svelte'
  import { EssentiaRoot } from 'essentia-core'
  import { afterNavigate, goto, replaceState } from '$app/navigation'
  import { CASE_PAGE, NAV, caseIndex, caseOf, pageOf, scenesOf, type Project } from '$lib/content.js'
  import { PALETTE } from '$lib/tokens.js'
  import { Deck } from './deck.svelte.js'
  import { sceneIndex } from './deck-logic.js'
  import SiteScene from './site-scene.svelte'
  import { NO_INSETS, drawsBehindBars, windowInsets, type WindowInsets } from './window-insets.js'
  import { CASE_TRANSITION, nearWindow, type ScreenRect } from './case-transition.js'
  import { CaseTransition } from './case-transition.svelte.js'
  import { isPhone } from './phone.js'
  import PrismLabPanel from '$lib/lab/prism-lab-panel.svelte'
  import WarpLabPanel from '$lib/lab/warp-lab-panel.svelte'
  import { lab } from '$lib/lab/warp-lab.svelte.js'

  interface Props {
    /** La capa semántica: de acá salen el foco y las anclas. */
    layer: HTMLElement
  }

  let { layer }: Props = $props()

  const YEAR = new Date().getFullYear()

  /** Ruta sin la barra final: «/» queda como está. */
  const normalize = (path: string) => (path.length > 1 ? path.replace(/\/$/, '') : path)

  // Las escenas son de la escena: el contenido tiene que ser parte de ella para
  // que los vidrios lo capturen. Los eventos llegan por el DOM.
  const deck = new Deck()
  let path = $state(normalize(location.pathname))
  const scenes = $derived(scenesOf(path))
  const page = $derived(pageOf(path))
  const project = $derived(caseOf(path) ?? null)
  untrack(() => deck.reset(scenes.length, Math.max(0, sceneIndex(scenes, location.hash))))

  let focusedHref = $state<string | null>(null)
  /** Al volver de un caso al showcase o a la home: el lugar de ese caso en sus cards, para arrancar en la suya. */
  let returnCase = $state<number | null>(null)
  /** El foco está en la navbar (el `header` de la capa semántica): un link del contenido con el mismo href no lleva el anillo, y al revés. */
  let focusInNav = $state(false)

  /** La transición al abrir un caso y al volver de él: en desarrollo, la que se elija en el banco de pruebas (las demos). */
  const transition = new CaseTransition()
  const transitionKind = $derived(import.meta.env.DEV && lab ? lab.transition : CASE_TRANSITION)
  $effect(() => {
    transition.speed = import.meta.env.DEV && lab?.slowTransition ? 0.2 : 1
  })

  // ── Resolución ─────────────────────────────────────────────────
  /**
   * Tope del device pixel ratio en un teléfono. Cada frame dibuja la pantalla
   * entera de 3 a 4 veces (una por nivel de vidrio): 1.5 son un 44 % menos de
   * píxeles que 2, el tope de Essentia, a cambio de algo de nitidez.
   */
  const PHONE_MAX_DPR = 1.5
  const maxDpr = isPhone() ? PHONE_MAX_DPR : undefined

  // ── Movimiento ─────────────────────────────────────────────────
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  let reducedMotion = $state(reduced.matches)
  let pageVisible = $state(document.visibilityState === 'visible')
  const motion = $derived(!reducedMotion && pageVisible)

  /** El visitante pidió ahorrar datos (Chrome en Android): los casos quedan en su imagen. */
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true

  // Con movimiento reducido, la rueda, el arrastre y las teclas cambian de
  // escena sin transición.
  $effect(() => {
    deck.instant = reducedMotion
  })

  // En el showcase los casos pasan en fila: un gesto de costado también scrollea.
  $effect(() => {
    deck.swipeX = page === 'showcase'
  })

  $effect(() => {
    const onChange = () => (reducedMotion = reduced.matches)
    reduced.addEventListener('change', onChange)
    return () => reduced.removeEventListener('change', onChange)
  })

  // ── Ventana ────────────────────────────────────────────────────
  // En Safari de iPhone, el stage cubre también lo que queda detrás de las
  // barras (`window-insets.ts`): el documento queda scrolleado `insets.top`,
  // siempre. En los demás navegadores, el stage es la ventana.
  const behindBars = drawsBehindBars(navigator.userAgent)
  let insets = $state<WindowInsets>(NO_INSETS)
  let stageHeight = $state(0)
  /** Mide `100lvh`, que no se puede leer de otra forma. */
  let ruler = $state<HTMLElement>()

  function measureWindow() {
    if (!ruler) return
    const free = document.documentElement.clientHeight
    const next = windowInsets(window.outerHeight, free, ruler.offsetHeight, window.innerWidth > window.innerHeight)
    if (next.top !== insets.top || next.bottom !== insets.bottom) insets = next
    stageHeight = free + next.top + next.bottom
  }

  /** El router, el foco o un toque en la barra de estado mueven el documento: vuelve a su lugar. */
  function holdScroll() {
    if (behindBars && Math.abs(window.scrollY - insets.top) > 0.5) window.scrollTo({ top: insets.top, behavior: 'instant' })
  }

  $effect(() => untrack(measureWindow))
  // Con el alto nuevo ya en el DOM: antes, el documento no tiene adónde scrollear.
  $effect(() => {
    void insets
    void stageHeight
    holdScroll()
  })

  // ── Escenas, anclas y rutas ────────────────────────────────────
  /** Lleva a la escena con ese ancla; con movimiento reducido, sin transición. */
  function showScene(id: string) {
    const index = sceneIndex(scenes, id)
    if (index >= 0) deck.goTo(index, reducedMotion)
  }

  afterNavigate(() => {
    const next = normalize(location.pathname)
    if (next !== path) {
      // Otra página: arranca quieta en su escena; del caso al showcase o a la
      // home, en la card del caso.
      const left = caseOf(path)
      returnCase = left && pageOf(next) !== 'case' ? caseIndex(left) : null
      path = next
      transition.placed = null
      deck.reset(scenesOf(next).length, Math.max(0, sceneIndex(scenesOf(next), location.hash)))
      transition.arrive(next)
    } else if (location.hash) showScene(location.hash)
    else deck.goTo(0, reducedMotion)
  })

  // Un cambio de ancla del navegador (atrás, adelante) no siempre pasa por el router.
  function onHashChange() {
    if (location.hash) showScene(location.hash)
  }

  // La URL sigue a la escena que se ve, sin sumar entradas al historial: un
  // link copiado abre en esa escena.
  $effect(() => {
    const id = scenes[deck.index]
    if (!id) return
    const hash = deck.index === 0 ? '' : `#${id}`
    if (location.hash !== hash) untrack(() => replaceState(`${location.pathname}${hash}`, {}))
  })

  /** El link de la navbar que corresponde a lo que se ve. */
  const activeHref = $derived.by(() => {
    // Un caso es parte del showcase.
    if (page === 'showcase' || page === 'case') return '/showcase'
    if (page !== 'home') return null
    const href = `/#${scenes[deck.index]}`
    return NAV.some((l) => l.href === href) ? href : null
  })

  function onNavigate(href: string) {
    // Un arrastre que termina sobre un link no es un click.
    if (deck.dragged) return
    if (href.startsWith('mailto:')) {
      window.location.href = href
      return
    }
    if (/^https?:/.test(href)) {
      window.open(href, '_blank', 'noopener')
      return
    }
    const url = new URL(href, location.href)
    const target = normalize(url.pathname)
    if (target === path) {
      // La misma página: solo cambia de escena.
      if (url.hash) showScene(url.hash)
      else deck.goTo(0, reducedMotion)
      return
    }
    const next = `${url.pathname}${url.hash}`
    // De un caso al showcase (el botón de volver o la navbar), o a los casos
    // de la home (el botón de volver, si se abrió desde ahí), la misma
    // transición que al abrirlo, de vuelta. Con «la card se abre», la
    // previsualización queda sola bajo el velo y viaja hasta su card; con
    // «los bordes se tragan», los del caso se tragan la página y la otra
    // aparece cuando las franjas se retiran.
    const back = target === '/showcase' || next === CASE_PAGE.backHome.href
    if (page === 'case' && back && !reducedMotion && !transition.active) {
      if (transitionKind === 'swallow') {
        transition.start('swallow', target, () => void goto(next))
        return
      }
      const from = transition.placed
      if (project && from) {
        transition.start('open', target, () => void goto(next), { project, index: caseIndex(project), from: nearWindow(from, window.innerHeight) })
        return
      }
    }
    void goto(next)
  }

  /** Click en una card del showcase o de la home: la transición y, a mitad de ella, la página del caso. */
  function onOpenCase(project: Project, index: number, href: string, from: ScreenRect) {
    if (deck.dragged || transition.active) return
    if (reducedMotion) {
      void goto(href)
      return
    }
    transition.start(transitionKind, href, () => void goto(href), { project, index, from })
  }

  // ── Foco ───────────────────────────────────────────────────────
  // El foco del teclado vive en la capa semántica: Tab recorre sus links y la
  // escena lleva su sección a la vista y le dibuja el anillo.
  function onFocusIn(e: FocusEvent) {
    const target = e.target as Element
    focusedHref = target.getAttribute('href')
    focusInNav = !!target.closest('header')
    const section = target.closest('section[id]')
    if (section) showScene(section.id)
    // El pie se dibuja en la última escena.
    else if (target.closest('footer')) deck.goTo(deck.count - 1, reducedMotion)
  }

  function onFocusOut() {
    focusedHref = null
  }

  $effect(() => {
    layer.addEventListener('focusin', onFocusIn)
    layer.addEventListener('focusout', onFocusOut)
    return () => {
      layer.removeEventListener('focusin', onFocusIn)
      layer.removeEventListener('focusout', onFocusOut)
    }
  })

  // ── Entrada ────────────────────────────────────────────────────
  function onWheel(e: WheelEvent) {
    e.preventDefault()
    // Durante la transición a un caso, la escena no se mueve.
    if (transition.active) return
    // deltaMode 1 = líneas, 2 = páginas (algunos mouse y Firefox).
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1
    // Con la fila de casos de la home en pantalla, ella decide de quién es cada gesto.
    if (deck.side?.active) {
      // Mayúsculas y la rueda es de costado: algunos navegadores ya la mandan así.
      const sideways = e.shiftKey && e.deltaX === 0
      deck.wheel(deck.side.wheel((sideways ? e.deltaY : e.deltaX) * unit, sideways ? 0 : e.deltaY * unit, e.timeStamp), e.timeStamp)
      return
    }
    // Un trackpad de costado no cambia de escena, salvo donde los casos pasan en fila.
    if (Math.abs(e.deltaY) < Math.abs(e.deltaX)) {
      if (deck.swipeX) deck.wheel(e.deltaX * unit, e.timeStamp)
      return
    }
    deck.wheel(e.deltaY * unit, e.timeStamp)
  }

  // Sin setPointerCapture: le quitaría los eventos al canvas.
  function onPointerDown(e: PointerEvent) {
    if (e.button === 0 && !transition.active) deck.dragStart(e.clientY, e.timeStamp, e.clientX)
  }

  function onKeyDown(e: KeyboardEvent) {
    const target = e.target as Element
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'BUTTON') return
    // El espacio abre y cierra una pregunta de un caso (`<details>`), no scrollea.
    if (e.key === ' ' && target.tagName === 'SUMMARY') return
    if (transition.active) return
    const pageStep = window.innerHeight * 0.8
    const steps: Record<string, number> = { ArrowDown: 80, ArrowUp: -80, PageDown: pageStep, PageUp: -pageStep, ' ': pageStep }
    if (e.key === 'Home') deck.goTo(0)
    // Una página de una sola escena (un caso, el showcase) termina con su scroll interno.
    else if (e.key === 'End' && deck.count === 1) deck.step(deck.remaining)
    else if (e.key === 'End') deck.goTo(deck.count - 1)
    else if (e.key in steps) deck.step(e.shiftKey && e.key === ' ' ? -pageStep : (steps[e.key] as number))
    else return
    e.preventDefault()
  }
</script>

<svelte:window
  onresize={measureWindow}
  onscroll={holdScroll}
  onhashchange={onHashChange}
  onkeydown={onKeyDown}
  onpointermove={(e) => deck.dragMove(e.clientY, e.timeStamp, e.clientX)}
  onpointerup={(e) => deck.dragEnd(e.timeStamp)}
  onpointercancel={() => deck.dragEnd()}
/>
<svelte:document onvisibilitychange={() => (pageVisible = document.visibilityState === 'visible')} />

<!-- Sin aria-hidden: la capa del bridge de Essentia vive acá adentro. -->
<div class="stage" class:behind-bars={behindBars} style:height={behindBars ? `${stageHeight}px` : undefined} role="presentation" onwheel={onWheel} onpointerdown={onPointerDown}>
  <!-- Luz global (la del preset del lente de la navbar): azimut −57°, elevación −83°. -->
  <EssentiaRoot {maxDpr} background={PALETTE.paper} light={{ direction: [0.0664, -0.1022, -0.9925], intensity: 0.7 }}>
    <SiteScene
      {deck}
      {page}
      {project}
      {transition}
      {returnCase}
      {motion}
      videos={motion && !saveData}
      {focusedHref}
      {focusInNav}
      {activeHref}
      year={YEAR}
      {insets}
      onnavigate={onNavigate}
      onopencase={onOpenCase}
      onselect={(i) => deck.goTo(i, reducedMotion)}
    />
  </EssentiaRoot>
</div>

{#if behindBars}
  <div bind:this={ruler} class="ruler"></div>
{/if}

<!-- Bancos de pruebas (solo en desarrollo, no entran al build): el del botón del hero a la izquierda y el de los bordes a la derecha. Afuera del stage: la rueda no cambia de escena. -->
{#if import.meta.env.DEV}
  <PrismLabPanel />
  <WarpLabPanel {page} />
{/if}

<style>
  .stage {
    position: fixed;
    inset: 0;
    /* El gesto lo maneja el deck, no el navegador. */
    touch-action: none;
  }

  /* Safari recorta lo `fixed` en la zona libre; lo que scrollea sigue detrás de las barras. */
  .stage.behind-bars {
    position: absolute;
    inset: 0 0 auto;
  }

  .ruler {
    position: fixed;
    top: 0;
    width: 0;
    height: 100lvh;
    visibility: hidden;
    pointer-events: none;
  }
</style>

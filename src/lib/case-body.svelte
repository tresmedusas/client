<script lang="ts">
  import { caseFaq } from './case-faq.svelte.js'
  import { FAQ_SECTION, NEXT_SECTION, PROCESS_SECTION, nextCases, summarySection } from './case-sections.js'
  import type { CaseBody } from './cases.js'
  import { SHOWCASE, type Project } from './content.js'
  import InlineHeadline from './inline-headline.svelte'
  import LeadIn from './lead-in.svelte'

  /**
   * El cuerpo de la página de un caso en la capa semántica: lo mismo que
   * dibuja la escena (`scene/case-*.svelte`), en el mismo orden. Las preguntas
   * son `<details>` y comparten su estado con la escena (`case-faq.svelte.ts`).
   */
  interface Props {
    project: Project
    body: CaseBody
  }

  let { project, body }: Props = $props()

  const summary = $derived(summarySection(project, body))
  const next = $derived(nextCases(SHOWCASE.projects, project.id))

  // Al salir del caso, las preguntas vuelven a estar cerradas.
  $effect(() => {
    void project.id
    return () => caseFaq.reset()
  })
</script>

<div class="case-body">
  <div class="block" id={summary.id}>
    <h2><InlineHeadline text={summary.title} /></h2>
    <p class="lead"><LeadIn text={body.summary} /></p>
    <dl class="numbers">
      {#each body.numbers as number (number.label)}
        <div>
          <dt>{number.label}</dt>
          <dd>{number.value}</dd>
        </div>
      {/each}
    </dl>
    <dl class="facts">
      {#each body.facts as fact (fact.label)}
        <div>
          <dt>{fact.label}</dt>
          <dd>{fact.value}</dd>
        </div>
      {/each}
    </dl>
  </div>

  {#each body.story as step (step.title)}
    <div class="block step">
      <div class="field" class:bleed={step.media.background === 'client'}>
        <img src={step.media.src} alt={step.media.alt} loading="lazy" />
      </div>
      <h2><InlineHeadline text={step.title} /></h2>
      <p><LeadIn text={step.body} /></p>
    </div>
  {/each}

  <div class="block process" id={PROCESS_SECTION.id}>
    <h2><InlineHeadline text={PROCESS_SECTION.title} /></h2>
    <ol class="stages">
      {#each body.process as stage (stage.title)}
        <li>
          <h3><InlineHeadline text={stage.title} /></h3>
          <p><LeadIn text={stage.body} /></p>
          <ul>
            {#each stage.facts as fact (fact)}
              <li>{fact}</li>
            {/each}
          </ul>
        </li>
      {/each}
    </ol>
  </div>

  <div class="block" id={FAQ_SECTION.id}>
    <h2><InlineHeadline text={FAQ_SECTION.title} /></h2>
    <div class="faq">
      {#each body.faq as item, i (item.question)}
        <details open={caseFaq.isOpen(project.id, i)} ontoggle={(e) => caseFaq.setOpen(project.id, i, e.currentTarget.open)}>
          <!-- `focusin`, que Svelte delega en la raíz, y no `focus`: así va después del del stage, que lleva la página a su principio, y la escena trae la pregunta a la vista. -->
          <summary onfocusin={() => caseFaq.focus(project.id, i)} onfocusout={() => caseFaq.focus(project.id, null)}>{item.question}</summary>
          <p>{item.answer}</p>
        </details>
      {/each}
    </div>
  </div>

  <div class="block" id={NEXT_SECTION.id}>
    <h2><InlineHeadline text={NEXT_SECTION.title} /></h2>
    <ul class="next">
      {#each next as item (item.href)}
        <li>
          <a href={item.href}>
            <img
              src={item.project.preview.src}
              alt=""
              loading="lazy"
              class:contain={item.project.preview.fit === 'contain'}
              class:top={item.project.preview.align === 'top'}
              class:deep={item.project.preview.background === 'deep'}
              class:client={item.project.preview.background === 'client'}
            />
            {item.project.name}
            <span>{item.project.line}</span>
          </a>
        </li>
      {/each}
    </ul>
  </div>
</div>

<style>
  /* Centrado por convención (DESIGN.md §6), con las líneas finas de la escena. */
  .case-body {
    --line: color-mix(in srgb, var(--color-ink) 10%, transparent);
    text-align: center;
  }

  .block {
    margin-top: 6rem;
  }

  .block > p {
    max-width: 34rem;
    margin-inline: auto;
  }

  /* Como en la escena: ningún título ni párrafo deja una palabra sola en la última línea. */
  h2,
  h3 {
    text-wrap: balance;
  }

  p,
  dt,
  dd,
  li {
    text-wrap: pretty;
  }

  dl,
  dd,
  ul,
  ol {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  dl div {
    display: flex;
    flex-direction: column;
  }

  /* El número arriba y su texto debajo; en el HTML, el término va primero. */
  .numbers {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    margin-top: 3rem;
  }

  .numbers div {
    flex-direction: column-reverse;
    justify-content: flex-end;
    padding: 0 1rem;
  }

  .numbers div + div {
    border-left: 1px solid var(--line);
  }

  .numbers dt,
  .facts dt {
    color: var(--color-muted);
    font-size: 0.875rem;
    line-height: 1.4;
  }

  .numbers dd {
    font-size: clamp(2.4rem, 8vw, 3.75rem);
    font-weight: 900;
    line-height: 1.1;
    letter-spacing: -0.02em;
  }

  .facts {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    margin-top: 3rem;
  }

  .facts div {
    box-sizing: border-box;
    width: calc(100% / 3);
    padding: 1.5rem 1rem;
    border-top: 1px solid var(--line);
  }

  .facts dd {
    line-height: 1.4;
  }

  /* La imagen de un paso, sobre un campo del color del cliente; la que ya viene sobre él lo llena. */
  .field {
    box-sizing: border-box;
    margin-bottom: 2rem;
    padding: 32px;
    aspect-ratio: 16 / 10;
    border-radius: 28px;
    background: var(--case-color);
  }

  .field img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    border-radius: 12px;
  }

  .field.bleed {
    padding: 0;
    border-radius: 16px;
  }

  .field.bleed img {
    border-radius: 16px;
  }

  /*
    El proceso, sobre una franja del color del cliente de lado a lado: la
    sombra la extiende sin sumar scroll de costado, como en el pie.
  */
  .process {
    padding-block: 5rem;
    background: var(--case-color);
    box-shadow: 0 0 0 100vmax var(--case-color);
    clip-path: inset(0 -100vmax);
  }

  .process h2 :global(.inline-headline) {
    color: var(--case-muted);
  }

  .process h2 :global(.inline-headline strong) {
    color: var(--case-ink);
  }

  .stages {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 1rem;
    margin-top: 2.5rem;
  }

  .stages > li {
    padding: 1.75rem 1.5rem;
    border-radius: 16px;
    background: var(--color-paper);
  }

  .stages li li {
    padding: 0.65rem 0;
    border-top: 1px solid var(--line);
    font-size: 0.9375rem;
    line-height: 1.4;
  }

  .faq {
    max-width: 47.5rem;
    margin: 2rem auto 0;
    border-bottom: 1px solid var(--line);
  }

  details {
    border-top: 1px solid var(--line);
  }

  /* El signo de la escena, un más que pasa a menos, en lugar del triángulo del navegador. */
  summary {
    position: relative;
    padding: 1.4rem 2.75rem;
    font-weight: 700;
    list-style: none;
    cursor: pointer;
  }

  summary::-webkit-details-marker {
    display: none;
  }

  summary::before,
  summary::after {
    content: '';
    position: absolute;
    top: 50%;
    right: 0.5rem;
    width: 14px;
    height: 1.5px;
    margin-top: -0.75px;
    background: var(--color-ink);
  }

  details:not([open]) > summary::after {
    rotate: 90deg;
  }

  details p {
    max-width: 34rem;
    margin: 0 auto;
    padding: 0 1rem 1.5rem;
  }

  .next {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 1.5rem;
    margin-top: 2.5rem;
  }

  .next a {
    display: block;
    font-weight: 700;
  }

  /* La línea de la card de la escena. */
  .next a span {
    display: block;
    color: var(--color-muted);
    font-weight: 400;
  }

  .next img {
    display: block;
    width: 100%;
    margin-bottom: 0.75rem;
    aspect-ratio: 3 / 2;
    object-fit: cover;
    border: 1px solid var(--line);
    border-radius: 16px;
    box-sizing: border-box;
  }

  .next img.top {
    object-position: top;
  }

  .next img.contain {
    object-fit: contain;
    padding: 18%;
  }

  .next img.deep {
    background: var(--color-brand-deep);
  }

  /* La imagen ya viene sobre el color del cliente: sin borde (DESIGN.md §4). */
  .next img.client {
    border: 0;
  }

  @media (max-width: 759px) {
    .field {
      padding: 12px;
      border-radius: 24px;
    }

    .facts div {
      width: 50%;
    }

    .stages,
    .next {
      grid-template-columns: 1fr;
    }
  }
</style>

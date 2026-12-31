<script lang="ts">
  import { caseFaq } from './case-faq.svelte.js'
  import { FAQ_SECTION, PROCESS_SECTION, nextCase, summarySection } from './case-sections.js'
  import type { CaseBody } from './cases.js'
  import { SHOWCASE, type Project } from './content.js'
  import InlineHeadline from './inline-headline.svelte'
  import LeadIn from './lead-in.svelte'
  import { caseToneCss } from './tokens.js'
  import { SMALL_SCREEN, forScreen } from '$lib/scene/phone.js'

  /**
   * El cuerpo de la página de un caso en la capa semántica: lo mismo que
   * dibuja la escena (`scene/case-*.svelte`), con una sección por escena
   * (`CASE_SCENES`), en el mismo orden. Las preguntas
   * son `<details>` y comparten su estado con la escena (`case-faq.svelte.ts`).
   */
  interface Props {
    project: Project
    body: CaseBody
  }

  let { project, body }: Props = $props()

  const summary = $derived(summarySection(project, body))
  const next = $derived(nextCase(SHOWCASE.projects, project.id))

  // Al salir del caso, las preguntas vuelven a como arrancan.
  $effect(() => {
    void project.id
    return () => caseFaq.reset()
  })
</script>

<section id={summary.id} class="summary" aria-labelledby="{summary.id}-title">
  <div>
    <h2 id="{summary.id}-title"><InlineHeadline text={summary.title} /></h2>
    <p class="lead"><LeadIn text={body.summary} /></p>
    <dl class="numbers">
      {#each body.numbers as number (number.label)}
        <div>
          <dt>{number.label}</dt>
          <dd>{number.value}</dd>
        </div>
      {/each}
    </dl>
  </div>
  <dl class="facts">
    {#each body.facts as fact (fact.label)}
      <div>
        <dt>{fact.label}</dt>
        <dd>{fact.value}</dd>
      </div>
    {/each}
  </dl>
</section>

<section id="historia" class="story field" style={caseToneCss(project.id)} aria-label="Historia">
  {#each body.story as step (step.title)}
    <div class="step">
      <div>
        <h2><InlineHeadline text={step.title} /></h2>
        <p><LeadIn text={step.body} /></p>
      </div>
      <picture>
        <source media={SMALL_SCREEN} srcset={forScreen(step.media.src, true)} />
        <img src={step.media.src} alt={step.media.alt} loading="lazy" />
      </picture>
    </div>
  {/each}
</section>

<section id={PROCESS_SECTION.id} class="process" aria-labelledby="{PROCESS_SECTION.id}-title">
  <h2 id="{PROCESS_SECTION.id}-title"><InlineHeadline text={PROCESS_SECTION.title} /></h2>
  <ol class="steps">
    {#each body.process as stage (stage.title)}
      <li>
        <h3><InlineHeadline text={stage.title} /></h3>
        <p><LeadIn text={stage.body} /></p>
      </li>
    {/each}
  </ol>
</section>

<section id={FAQ_SECTION.id} class="questions" aria-labelledby="{FAQ_SECTION.id}-title">
  <h2 id="{FAQ_SECTION.id}-title"><InlineHeadline text={FAQ_SECTION.title} /></h2>
  <div class="faq">
    {#each body.faq as item, i (item.question)}
      <details open={caseFaq.isOpen(project.id, i)} ontoggle={(e) => caseFaq.setOpen(project.id, i, e.currentTarget.open)}>
        <summary onfocus={() => caseFaq.focus(project.id, i)} onblur={() => caseFaq.focus(project.id, null)}>{item.question}</summary>
        <p>{item.answer}</p>
      </details>
    {/each}
  </div>
</section>

{#if next}
  <section id={next.section.id} class="next field" style={caseToneCss(next.project.id)} aria-labelledby="{next.section.id}-title">
    <div class="step">
      <div>
        <p class="label">{next.section.label}</p>
        <h2 id="{next.section.id}-title"><InlineHeadline text={next.section.title} /></h2>
        <p>{next.section.intro}</p>
        <p><a href={next.open.href} aria-label="{next.open.label}: {next.project.name}">{next.open.label}</a></p>
      </div>
      <picture>
        <source media={SMALL_SCREEN} srcset={forScreen(next.project.preview.src, true)} />
        <img src={next.project.preview.src} alt="" loading="lazy" />
      </picture>
    </div>
  </section>
{/if}

<style>
  /* Alineado a la izquierda, como las escenas (DESIGN.md §6): dos columnas en escritorio y una en un teléfono. */
  section {
    --line: color-mix(in srgb, var(--color-ink) 12%, transparent);
    margin-top: 6rem;
  }

  h2,
  h3 {
    text-wrap: balance;
  }

  p,
  dt,
  dd {
    text-wrap: pretty;
  }

  dl,
  dd {
    margin: 0;
  }

  .summary,
  .questions,
  .step {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 2rem 5rem;
    align-items: start;
  }

  .questions {
    grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
  }

  .step {
    grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
    gap: 2rem 4rem;
    align-items: center;
  }

  /* El número arriba y su texto debajo; en el HTML, el término va primero. */
  .numbers {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 1.5rem;
    margin-top: 3rem;
  }

  .numbers div {
    display: flex;
    flex-direction: column-reverse;
    justify-content: flex-end;
  }

  .numbers dt,
  .facts dt {
    color: var(--color-muted);
    line-height: 1.4;
  }

  .numbers dt {
    font-size: 0.9375rem;
  }

  .numbers dd {
    font-size: 2.5rem;
    font-weight: 900;
    line-height: 1.1;
    letter-spacing: -0.02em;
  }

  .facts {
    border-bottom: 1px solid var(--line);
  }

  .facts div {
    display: grid;
    grid-template-columns: 9.5rem minmax(0, 1fr);
    padding: 1rem 0;
    border-top: 1px solid var(--line);
    line-height: 1.4;
  }

  /*
    El color del cliente de lado a lado: la sombra lo extiende sin sumar
    scroll de costado, como en el pie.
  */
  .field {
    padding-block: 5rem;
    background: var(--case-color);
    box-shadow: 0 0 0 100vmax var(--case-color);
    clip-path: inset(0 -100vmax);
    color: var(--case-ink);
  }

  .field :global(.inline-headline),
  .field :global(.inline-headline strong),
  .field p,
  .field p :global(*),
  .field a {
    color: var(--case-ink);
  }

  .field img {
    display: block;
    width: 100%;
    height: auto;
    border-radius: 16px;
  }

  .step + .step {
    margin-top: 5rem;
  }

  .next + :global(section),
  .story + section {
    margin-top: 6rem;
  }

  .process {
    text-align: center;
  }

  .process .steps {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .faq {
    border-bottom: 1px solid var(--line);
  }

  details {
    border-top: 1px solid var(--line);
  }

  /* El signo de la escena, un más que pasa a menos, en lugar del triángulo del navegador. */
  summary {
    position: relative;
    padding: 1.6rem 3rem 1.6rem 0;
    font-size: 1.25rem;
    font-weight: 700;
    line-height: 1.35;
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
    right: 0.125rem;
    width: 14px;
    height: 1.5px;
    margin-top: -0.75px;
    background: var(--color-ink);
  }

  details:not([open]) > summary::after {
    rotate: 90deg;
  }

  details p {
    max-width: 35rem;
    margin: 0;
    padding: 0 3rem 1.6rem 0;
  }

  @media (max-width: 759px) {
    .summary,
    .questions,
    .step,
    .process .steps {
      grid-template-columns: minmax(0, 1fr);
    }

    .step img {
      order: -1;
    }
  }
</style>

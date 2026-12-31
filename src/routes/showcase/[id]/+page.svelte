<script lang="ts">
  import CaseBody from '$lib/case-body.svelte'
  import CaseMark from '$lib/case-mark.svelte'
  import InlineHeadline from '$lib/inline-headline.svelte'
  import LeadIn from '$lib/lead-in.svelte'
  import { CASE_PAGE, SITE, caseSection } from '$lib/content.js'
  import { caseOrigin } from '$lib/case-origin.svelte.js'
  import { caseToneCss } from '$lib/tokens.js'
  import type { PageProps } from './$types'
  import { SMALL_SCREEN, forScreen } from '$lib/scene/phone.js'

  let { data }: PageProps = $props()

  const project = $derived(data.project)
  const body = $derived(data.body)
  const section = $derived(caseSection(project))
  const preview = $derived(project.preview)
  const title = $derived(`${project.name} — ${SITE.name}`)
  const closing = CASE_PAGE.closing
</script>

<svelte:head>
  <title>{title}</title>
  <meta name="description" content={body.summary} />
  <meta property="og:type" content="website" />
  <meta property="og:title" content={title} />
  <meta property="og:description" content={body.summary} />
</svelte:head>

<!-- Una sección por escena, como CASE_SCENES: la portada sobre el color del cliente, el cuerpo y el cierre. -->
<section id={section.id} class="case" aria-labelledby="{section.id}-title" style={caseToneCss(project.id)}>
  <div class="cover">
    <!-- A la página de la que se vino: los casos de la home o el showcase. -->
    <p class="back"><a href={caseOrigin.back.href}>← {caseOrigin.back.label}</a></p>
    <CaseMark {project} />
    <h1 id="{section.id}-title"><InlineHeadline text={section.title} /></h1>
    <p class="lead">{section.intro}</p>
    <div class="media">
      <picture>
        <source media={SMALL_SCREEN} srcset={forScreen(preview.src, true)} />
        <img
          src={preview.src}
          alt={preview.alt}
          class:contain={preview.fit === 'contain'}
          class:top={preview.align === 'top'}
          class:deep={preview.background === 'deep'}
          class:client={preview.background === 'client'}
        />
      </picture>
    </div>
  </div>
</section>

<CaseBody {project} {body} />

<section id={closing.section.id} class="closing" aria-labelledby="{closing.section.id}-title">
  <h2 id="{closing.section.id}-title"><InlineHeadline text={closing.section.title} /></h2>
  <p><LeadIn text={closing.section.intro} /></p>
  <p class="actions">
    {#each closing.links as link, i (link.href)}
      {@const external = link.href.startsWith('http')}
      <a class="button" class:deep={i === 0} class:with-lens={i === 0} class:secondary={i > 0} href={link.href} rel={external ? 'noopener' : undefined} target={external ? '_blank' : undefined}>
        {#if i === 0}
          <span class="lens" aria-hidden="true">
            <svg viewBox="0 0 16 16" width="16" height="16"><path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" /></svg>
          </span>
        {/if}{link.label}
      </a>
    {/each}
  </p>
</section>

<style>
  /* Centrado por convención (DESIGN.md, sección 6), como la escena. */
  .case {
    text-align: center;
  }

  .cover {
    isolation: isolate;
  }

  .media {
    position: relative;
    margin-top: 2.5rem;
  }

  /*
    El color del cliente, de lado a lado y desde el borde de arriba de la
    ventana (detrás del header) hasta el 62 % de la previsualización, que
    apoya en el papel: la sombra lo extiende sin sumar scroll de costado,
    como en el pie.
  */
  .media::before {
    content: '';
    position: absolute;
    inset: 0 0 38%;
    z-index: -1;
    background: var(--case-color);
    box-shadow: 0 0 0 100vmax var(--case-color);
    clip-path: inset(-100vmax -100vmax 0);
  }

  .back a {
    color: var(--case-ink);
  }

  h1 {
    margin-top: 1.5rem;
    text-wrap: balance;
  }

  h1 :global(.inline-headline) {
    color: var(--case-muted);
  }

  h1 :global(.inline-headline strong) {
    color: var(--case-ink);
  }

  .case .lead {
    max-width: 34rem;
    margin-inline: auto;
    color: var(--case-ink);
    text-wrap: pretty;
  }

  /* La previsualización, en 16:10 (DESIGN.md §4). */
  .media img {
    display: block;
    box-sizing: border-box;
    width: 100%;
    aspect-ratio: 16 / 10;
    object-fit: cover;
    border: 1px solid color-mix(in srgb, var(--color-ink) 10%, transparent);
    border-radius: 16px;
    background: var(--color-paper);
  }

  .media img.top {
    object-position: top;
  }

  .media img.contain {
    object-fit: contain;
    padding: 18%;
  }

  .media img.deep {
    background: var(--color-brand-deep);
  }

  .media img.client {
    border: 0;
    background: var(--case-color);
  }

  .closing {
    margin-top: 6rem;
    text-align: center;
  }

  .closing h2 {
    text-wrap: balance;
  }

  .closing p {
    max-width: 34rem;
    margin-inline: auto;
  }

  .closing .actions {
    justify-content: center;
    margin-top: 2rem;
  }
</style>

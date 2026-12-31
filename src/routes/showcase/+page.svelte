<script lang="ts">
  import CaseMark from '$lib/case-mark.svelte'
  import InlineHeadline from '$lib/inline-headline.svelte'
  import { SHOWCASE, caseHref } from '$lib/content.js'
  import { caseToneCss } from '$lib/tokens.js'
</script>

<svelte:head>
  <title>{SHOWCASE.title}</title>
  <meta name="description" content={SHOWCASE.description} />
  <meta property="og:type" content="website" />
  <meta property="og:title" content={SHOWCASE.title} />
  <meta property="og:description" content={SHOWCASE.description} />
</svelte:head>

<!-- Una sección por escena del deck, en el orden de SHOWCASE_SCENES: la entrada con los casos (por ahora sin cierre). -->
<section id={SHOWCASE.section.id} class="hero" aria-labelledby="{SHOWCASE.section.id}-title">
  <h1 id="{SHOWCASE.section.id}-title"><InlineHeadline text={SHOWCASE.section.title} /></h1>
  <ul class="cases">
    {#each SHOWCASE.projects as project (project.id)}
      {@const preview = project.preview}
      <!-- Cada card, en el color de su cliente, abre la página del caso. -->
      <li id={project.id} style={caseToneCss(project.id)}>
        <a href={caseHref(project.id)}>
          <img
            src={preview.src}
            alt={preview.alt}
            class:contain={preview.fit === 'contain'}
            class:top={preview.align === 'top'}
            class:deep={preview.background === 'deep'}
            class:client={preview.background === 'client'}
          />
          <span class="band">
            <CaseMark {project} />
            <span class="text">
              <strong>{project.name}</strong>
              <span>{project.line}</span>
            </span>
          </span>
        </a>
      </li>
    {/each}
  </ul>
</section>

<style>
  /* Centrado por convención (DESIGN.md, sección 6), como la escena. */
  section {
    text-align: center;
  }

  /* Sin WebGL, los casos van uno debajo del otro: cards en el color del cliente, con la previsualización en 16:10 y, debajo, su marca, su nombre y una línea (DESIGN.md §4). */
  .cases {
    display: grid;
    gap: 36px;
    justify-items: center;
    margin: 80px 0 0;
    padding: 0;
    list-style: none;
  }

  .cases li {
    width: min(90%, 860px);
  }

  .cases a {
    display: block;
    padding: 10px 10px 0;
    border-radius: 26px;
    background: var(--case-color);
    color: var(--case-ink);
    text-decoration: none;
  }

  .cases a > img {
    display: block;
    width: 100%;
    aspect-ratio: 16 / 10;
    object-fit: cover;
    border-radius: 16px;
    background: var(--color-paper);
  }

  /* La marca y el texto, centrados como bloque; en un teléfono, uno debajo del otro. */
  .band {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 14px;
    min-height: 88px;
    padding: 0 14px;
    box-sizing: border-box;
    text-align: left;
    line-height: 1.3;
  }

  .text {
    display: grid;
    gap: 2px;
  }

  .text strong {
    font-size: 1.125rem;
    font-weight: 900;
  }

  @media (max-width: 759px) {
    .band {
      flex-direction: column;
      gap: 10px;
      padding-block: 18px;
      text-align: center;
    }
  }

  .cases a > img.top {
    object-position: top;
  }

  .cases a > img.contain {
    object-fit: contain;
    padding: 18%;
    box-sizing: border-box;
  }

  .cases a > img.deep {
    background: var(--color-brand-deep);
  }

  .cases a > img.client {
    background: var(--case-color);
  }
</style>

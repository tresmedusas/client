<script lang="ts">
  import CaseMark from '$lib/case-mark.svelte'
  import { SHOWCASE, caseHref } from '$lib/content.js'
  import { caseToneCss } from '$lib/tokens.js'
  import { SMALL_SCREEN, forScreen } from '$lib/scene/phone.js'

  /** Los casos en la capa semántica, los mismos en el showcase y en la home (el par de `scene/case-row.svelte`). */
  interface Props {
    /** En fila, con scroll de costado (la home); si no, uno debajo del otro. @default false */
    row?: boolean
  }

  let { row = false }: Props = $props()
</script>

<ul class="cases" class:row>
  {#each SHOWCASE.projects as project (project.id)}
    {@const preview = project.preview}
    <!-- Cada card, en el color de su cliente, abre la página del caso. -->
    <li id={row ? undefined : project.id} style={caseToneCss(project.id)}>
      <a href={caseHref(project.id)}>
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

<style>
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

  /* En la home, en fila: se scrollea de costado, y la página sigue para abajo. */
  .cases.row {
    display: flex;
    gap: 36px;
    /* De borde a borde de la ventana, con la primera y la última centradas. */
    --card: min(84vw, 860px);
    margin: 3rem calc(50% - 50vw) 0;
    padding-inline: calc(50vw - var(--card) / 2);
    overflow-x: auto;
    scroll-snap-type: x mandatory;
  }

  .cases.row li {
    flex: none;
    width: var(--card);
    scroll-snap-align: center;
  }

  .cases a {
    display: block;
    padding: 10px 10px 0;
    border-radius: 26px;
    background: var(--case-color);
    color: var(--case-ink);
    text-decoration: none;
  }

  .cases a img {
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

  .cases a img.top {
    object-position: top;
  }

  .cases a img.contain {
    object-fit: contain;
    padding: 18%;
    box-sizing: border-box;
  }

  .cases a img.deep {
    background: var(--color-brand-deep);
  }

  .cases a img.client {
    background: var(--case-color);
  }
</style>

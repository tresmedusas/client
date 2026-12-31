<script lang="ts">
  import CaseList from '$lib/case-list.svelte'
  import InlineHeadline from '$lib/inline-headline.svelte'
  import { SHOWCASE } from '$lib/content.js'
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
  <CaseList />
</section>

<style>
  /* Centrado por convención (DESIGN.md, sección 6), como la escena. */
  section {
    text-align: center;
  }
</style>

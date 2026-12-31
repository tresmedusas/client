<script lang="ts">
  // La marca del cliente en la capa semántica, como `scene/case-mark.svelte`:
  // el logo sobre papel o, sin logo, la inicial. Decorativa: el nombre va al
  // lado, en texto. Los tonos salen de `caseToneCss`, en quien la contiene.
  import type { Project } from './content.js'

  let { project }: { project: Project } = $props()
</script>

<span class="mark" class:initial={!project.logo} aria-hidden="true">
  {#if project.logo}<img src={project.logo.src} alt="" />{:else}{project.name.charAt(0)}{/if}
</span>

<style>
  .mark {
    display: inline-grid;
    flex: none;
    place-items: center;
    width: 46px;
    height: 46px;
    border-radius: 12px;
    background: var(--color-paper);
  }

  .initial {
    background: var(--case-ink);
    color: var(--case-color);
    font-size: 26px;
    font-weight: 900;
    line-height: 1;
  }

  .mark img {
    width: 31px;
    height: 31px;
    border-radius: 0;
    object-fit: contain;
  }
</style>

import { CASE_PAGE, type Link } from './content.js'

/**
 * De dónde se abrió el caso que se ve: volver lleva ahí (pedido del usuario,
 * 2026-12-02). Lo fija `+layout.svelte` al llegar a la página de un caso; lo leen el
 * botón de volver de la escena y el link de la capa semántica. Entrando
 * directo a un caso (un link, recargar), vuelve al showcase.
 */
class CaseOrigin {
  from = $state<'home' | 'showcase'>('showcase')

  /** Adónde lleva volver. */
  get back(): Link {
    return this.from === 'home' ? CASE_PAGE.backHome : CASE_PAGE.back
  }
}

export const caseOrigin = new CaseOrigin()

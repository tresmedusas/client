/**
 * Qué preguntas del caso están abiertas y cuál tiene el foco del teclado. Lo
 * comparten la capa semántica (`<details>`, que recibe el teclado) y la escena
 * (`scene/case-faq.svelte`, que recibe el click), así las dos muestran
 * siempre lo mismo. Cada página de un caso arranca con la primera abierta, que
 * muestra cómo se usan.
 */
class CaseFaq {
  /** El caso al que pertenece el estado. */
  private _id = $state<string | null>(null)
  private _open = $state<readonly number[]>([0])
  private _focused = $state<number | null>(null)

  isOpen(id: string, index: number): boolean {
    return this._id === id ? this._open.includes(index) : index === 0
  }

  isFocused(id: string, index: number): boolean {
    return this._id === id && this._focused === index
  }

  setOpen(id: string, index: number, open: boolean): void {
    // `<details>` avisa también cuando el cambio vino de acá: sin cambio, no hay nada que hacer.
    if (this.isOpen(id, index) === open) return
    this.claim(id)
    this._open = open ? [...this._open, index] : this._open.filter((i) => i !== index)
  }

  toggle(id: string, index: number): void {
    this.setOpen(id, index, !this.isOpen(id, index))
  }

  focus(id: string, index: number | null): void {
    this.claim(id)
    this._focused = index
  }

  /** Otro caso: vuelve a la primera. */
  reset(): void {
    this._id = null
    this._open = [0]
    this._focused = null
  }

  private claim(id: string): void {
    if (this._id === id) return
    this.reset()
    this._id = id
  }
}

export const caseFaq = new CaseFaq()

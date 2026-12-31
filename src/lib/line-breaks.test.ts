import { describe, expect, it } from 'vitest'
import { bindTail } from './line-breaks.js'

const show = (text: string) => bindTail(text).replaceAll('\u00a0', '_')

describe('bindTail', () => {
  it('une las últimas palabras hasta que la línea tenga cuerpo', () => {
    expect(show('los ingresos y la vida del colegio.')).toBe('los ingresos y la vida del_colegio.')
    expect(show('ambientes que responden a la medida')).toBe('ambientes que responden a_la_medida')
    expect(show('archivos de pruebas automáticas')).toBe('archivos de pruebas_automáticas')
  })

  it('no une lo que no entra en una línea', () => {
    expect(bindTail('archivos de pruebas automáticas', 10, 14)).toBe('archivos de pruebas automáticas')
    expect(show('responden a la medida')).toBe('responden a_la_medida')
  })

  it('deja igual un texto de dos palabras o menos', () => {
    expect(show('Producto propio')).toBe('Producto propio')
    expect(show('Educación')).toBe('Educación')
  })

  it('nunca une el texto entero, y no cambia su largo', () => {
    expect(show('a la vez')).toBe('a la_vez')
    const text = 'Todo llega puntuado. Las ofertas vienen con su CV.'
    expect(bindTail(text)).toHaveLength(text.length)
  })
})

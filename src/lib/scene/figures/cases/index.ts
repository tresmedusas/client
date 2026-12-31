/** La figura del proceso de cada caso, por `id`: cada uno construye lo suyo (pedido del usuario, 2026-12-31). */
import type { BuildFigure } from '../pieces.js'
import { buildAplynaut } from './aplynaut.js'
import { buildCarpinteriaRanch } from './carpinteria-ranch.js'
import { buildColegioMarin } from './colegio-marin.js'
import { buildCoque } from './coque.js'
import { buildPulso } from './pulso.js'
import { buildRezuma } from './rezuma.js'

export const CASE_FIGURES: Readonly<Record<string, BuildFigure>> = {
  aplynaut: buildAplynaut,
  'colegio-marin': buildColegioMarin,
  pulso: buildPulso,
  'carpinteria-ranch': buildCarpinteriaRanch,
  rezuma: buildRezuma,
  coque: buildCoque,
}

/**
 * Los videos de los casos no se versionan (DESIGN.md §4), así que en un deploy
 * pueden faltar. Se pregunta una sola vez por cada uno antes de montarlo:
 * `Video` de Essentia vuelve a intentar con cada cambio de sus props, y uno
 * que no está avisaría en la consola en cada paso del scroll.
 */
const checked = new Map<string, Promise<boolean>>()

/** El servidor tiene el video. Un corte de red no cuenta como respuesta: la próxima vez se vuelve a preguntar. */
export function hasVideo(src: string, request: typeof fetch = fetch): Promise<boolean> {
  const known = checked.get(src)
  if (known) return known
  const answer = request(src, { method: 'HEAD' }).then(
    // Un servidor que contesta con la página de error en 200 tampoco tiene el video.
    (response) => response.ok && (response.headers.get('content-type') ?? '').startsWith('video/'),
    () => {
      checked.delete(src)
      return false
    },
  )
  checked.set(src, answer)
  return answer
}

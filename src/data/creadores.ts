import type { Creador } from '@/types/contenido'
import { foto, pendiente } from '@/utils/media'
import fotos from 'virtual:fotos-creadores'

/**
 * CREADORES — personas que crearon, organizaron, construyeron o conservan el desfile.
 * No agregar personas ni datos sin fuente confirmada.
 * Campos disponibles: ver `interface Creador` en src/types/contenido.ts
 *
 * Los datos reales (nombre, rol…) están, por ahora, en src/data/creadores.textos.ts: un archivo que vive solo
 * en el computador del administrador y no se sube a GitHub hasta que él lo decida (ver GUIA, sección 6).
 * Lo que ese archivo no diga sale como "[pendiente]".
 *
 * Las fotos se ponen en public/media/creadores/creador-01 … creador-06 (ver GUIA, sección 6):
 * la que se llama "principal" es el retrato de la tarjeta (la portada); las demás salen en su ficha.
 */

const TOTAL_CREADORES = 6

/** Lo que puede decir creadores.textos.ts de cada creador. `retratoAlt`: descripción de su foto principal. */
export type TextoCreador = Partial<Omit<Creador, 'id' | 'retrato' | 'galeria'>> & { retratoAlt?: string }

interface ArchivoLocal {
  textosCreadores: Record<number, TextoCreador>
  /** El orden de la vitrina del inicio, con los números de los creadores (ver `creadoresVitrina`) */
  ordenVitrina?: number[]
}

// import.meta.glob no falla si el archivo no existe: en ese caso devuelve un objeto vacío
const locales = import.meta.glob<ArchivoLocal>('./creadores.textos.ts', { eager: true })
const local = Object.values(locales)[0]
const textos: Record<number, TextoCreador> = local?.textosCreadores ?? {}

export const creadores: Creador[] = Array.from({ length: TOTAL_CREADORES }, (_, i) => i + 1).map((numero) => {
  const { retratoAlt, ...texto } = textos[numero] ?? {}
  const nombre = texto.nombre ?? '[Nombre del creador]'
  const suyas = fotos[numero]

  return {
    // PLACEHOLDERS: los reemplaza lo que diga creadores.textos.ts
    periodo: '[Año o período]',
    rol: '[Rol en el desfile]',
    descripcion: '[Descripción pendiente]',
    aporte: '[Aporte al desfile pendiente]',
    testimonios: [{ texto: '[Testimonio pendiente]', fuente: '[Fuente]' }],
    ...texto,
    id: `creador-${numero}`,
    nombre,
    retrato: suyas?.principal
      ? { ...foto(suyas.principal, retratoAlt ?? `Retrato de ${nombre}`), miniatura: suyas.miniatura ?? undefined }
      : pendiente('Retrato del creador'),
    galeria: suyas?.otras.length ? suyas.otras.map((src, n) => foto(src, `${nombre}: foto ${n + 2}`)) : undefined,
  }
})

/**
 * Los creadores en el orden de la vitrina del inicio (el carrusel), según `ordenVitrina` de creadores.textos.ts:
 * el primero sale al centro al llegar, los siguientes van a su derecha y el último queda a su izquierda (el
 * carrusel da la vuelta). Los que no estén en la lista van después, por número. Sin lista, por número.
 */
const orden = (local?.ordenVitrina ?? []).filter((n) => n >= 1 && n <= TOTAL_CREADORES)
export const creadoresVitrina: Creador[] = [
  ...new Set([...orden, ...creadores.map((_, i) => i + 1)]),
].map((numero) => creadores[numero - 1])

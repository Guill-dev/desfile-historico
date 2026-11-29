import type { GrupoTestimonio, TestimonioArchivo } from '@/types/contenido'
import { pendiente } from '@/utils/media'

/**
 * Nombre visible de cada grupo del filtro. `Record` obliga a escribir uno por cada grupo:
 * si se agrega un grupo en contenido.ts y falta aquí, TypeScript lo marca.
 * En la página solo aparecen los grupos que tienen testimonios.
 */
export const gruposTestimonio: Record<GrupoTestimonio, string> = {
  participantes: 'Participantes',
  organizadores: 'Organizadores',
  oficios: 'Oficios del desfile', // vestuario, carrozas, música…
  publico: 'Público',
}

/**
 * Los testimonios reales van en src/data/testimonios.textos.ts (export `testimoniosLocales`): un archivo que vive
 * solo en el computador del administrador y no se sube a GitHub hasta que él lo decida (ver GUIA, sección 6).
 * Si no está, se ven estos de ejemplo.
 */
const locales = import.meta.glob<{ testimoniosLocales: TestimonioArchivo[] }>('./testimonios.textos.ts', { eager: true })
const propios = Object.values(locales)[0]?.testimoniosLocales

/** PLACEHOLDERS, en el orden en que se muestran */
const ejemplos: TestimonioArchivo[] = [
  {
    id: 'testimonio-1',
    destacado: true, // el que abre la página en grande
    grupo: 'participantes',
    nombre: '[Nombre de la persona]',
    relacion: '[Relación con el desfile, p. ej. participante desde [año]]',
    texto: '[Testimonio pendiente: un recuerdo del desfile contado con sus propias palabras.]',
    fuente: '[Entrevista: quién la hizo y dónde]',
    fecha: '[Fecha]',
    retrato: pendiente('Retrato de la persona'),
    grabacion: pendiente('Grabación del testimonio', 'audio'),
  },
  {
    id: 'testimonio-2',
    grupo: 'participantes',
    nombre: '[Nombre de la persona]',
    relacion: '[Relación con el desfile]',
    texto: '[Testimonio pendiente]',
    fecha: '[Fecha]',
  },
  {
    id: 'testimonio-3',
    grupo: 'organizadores',
    nombre: '[Nombre de la persona]',
    relacion: '[Relación con el desfile]',
    texto: '[Testimonio pendiente]',
    fuente: '[Entrevista: quién la hizo y dónde]',
    fecha: '[Fecha]',
    grabacion: pendiente('Video del testimonio', 'video'),
  },
  {
    id: 'testimonio-4',
    grupo: 'oficios',
    nombre: '[Nombre de la persona]',
    relacion: '[Oficio: vestuario, carrozas, música…]',
    texto: '[Testimonio pendiente]',
    fecha: '[Fecha]',
  },
  {
    id: 'testimonio-5',
    grupo: 'publico',
    nombre: '[Nombre de la persona]',
    relacion: '[Relación con el desfile]',
    texto: '[Testimonio pendiente]',
    fecha: '[Fecha]',
  },
  {
    id: 'testimonio-6',
    grupo: 'participantes',
    nombre: '[Nombre de la persona]',
    relacion: '[Relación con el desfile]',
    texto: '[Testimonio pendiente]',
    fecha: '[Fecha]',
    ediciones: [2024], // ejemplo: muestra un enlace a /versiones/2024
  },
]

/** Los que se muestran, en orden: los reales si están; si no, los de ejemplo */
export const testimonios: TestimonioArchivo[] = propios && propios.length > 0 ? propios : ejemplos

/**
 * TIPOS DEL CONTENIDO
 *
 * Aquí se describe la "forma" de cada dato del sitio: qué campos tiene y de qué clase es cada uno
 * (texto = string, número = number, lista = Tipo[], opcional = campo?).
 * Si un dato de src/data/ no cumple esta forma — falta un campo, un año escrito como texto,
 * un nombre de campo mal escrito — el editor lo subraya en rojo antes de que el sitio falle.
 */

/** Un recurso multimedia. `src: null` = pendiente (se muestra un recuadro con la etiqueta `alt`). */
export interface Media {
  tipo: 'imagen' | 'video' | 'audio' | 'modelo3d'
  /** Ruta dentro de /public, p. ej. "/media/objetos/mascara/foto-1.jpg" */
  src: string | null
  /** Descripción de la foto; mientras está pendiente, la etiqueta "[...]" */
  alt: string
  /** Imagen previa (video o modelo 3D) */
  poster?: string
  /** Versión pequeña de la foto (640 px), para mostrar muchas fotos a la vez */
  miniatura?: string
  /** Autor / fuente / archivo de procedencia */
  credito?: string
}

/** Un paso del recorrido del desfile. */
export interface Paso {
  id: string
  numero: number
  titulo: string
  resumen: string
  texto?: string
  media: Media[]
}

export interface Testimonio {
  texto: string
  /** Quién lo dice / dónde se registró */
  fuente?: string
  fecha?: string
}

/** Una persona que creó, organizó, construyó o conserva el desfile. */
export interface Creador {
  id: string
  nombre: string
  /** Año o período de participación */
  periodo: string
  /** Organización, construcción, conservación… */
  rol: string
  retrato: Media
  /**
   * Una o dos líneas para la vitrina del inicio ("Nació en…, fue…, ideó el desfile"). Lo completo (descripción,
   * aporte, testimonios) se lee en su ficha. Si no se pone, el inicio muestra la primera oración de la descripción.
   */
  resumen?: string
  descripcion: string
  /** Qué aportó al desfile */
  aporte: string
  testimonios: Testimonio[]
  galeria?: Media[]
  /** Información adicional */
  extra?: string
}

/** Una pieza de la colección. */
export interface Objeto {
  id: string
  /** Número de la pieza en la colección (Nº 07): el de su carpeta, objeto-07 */
  numero: number
  nombre: string
  /** Año o época */
  epoca: string
  procedencia: string
  materiales: string[]
  /** Descripción breve (vitrina) */
  descripcion: string
  /** Historia de la pieza (ficha completa) */
  historia: string
  significado: string
  imagenes: Media[]
  /** tipo 'modelo3d'; src null = pendiente */
  modelo3d: Media
  /** Versión liviana del modelo para las tarjetas (tarjeta.glb); si no hay, las tarjetas usan el completo */
  modeloTarjeta?: string
}

export interface Personaje {
  /** Personaje representado */
  personaje: string
  /** Persona que lo representó */
  interprete: string
  foto?: Media
}

/** Una edición del desfile. */
export interface Version {
  anio: number
  titulo: string
  resumen: string
  portada: Media
  personajes: Personaje[]
  /** Cambios importantes respecto a otras ediciones */
  cambios: string[]
  /** Elementos destacados de la edición */
  destacados: string[]
  galeria: Media[]
  /** De quién son las fotos del año (sale en Créditos, no en las fotos) */
  autorFotos?: { nombre: string; url?: string }
}

/* ───────────── Página de Historia (/mas/historia) ───────────── */

/** Un dato breve de la ficha de la historia: "Primera edición → [año]". */
export interface DatoClave {
  etiqueta: string
  valor: string
}

/** Un capítulo del relato de la historia. */
export interface CapituloHistoria {
  /** Ancla del capítulo: /mas/historia#origenes (sin espacios ni tildes) */
  id: string
  /** Años o época que cubre */
  epoca: string
  titulo: string
  /** Un texto por párrafo */
  parrafos: string[]
  imagen?: Media
  cita?: Testimonio
}

/** Un momento clave de la línea de tiempo. */
export interface Hito {
  /** Texto libre: "1985", "Década de 1980"… Si es un año con edición publicada, enlaza a ella sola. */
  fecha: string
  titulo: string
  texto?: string
}

/** De dónde sale la información: libro, entrevista, acta, periódico… */
export interface Fuente {
  titulo: string
  /** Autor, archivo o persona entrevistada */
  autor?: string
  tipo?: string
  anio?: string
  /** Enlace, si la fuente está en internet */
  enlace?: string
}

export interface Historia {
  /** Párrafo de entrada, en letra grande */
  entradilla: string
  datos: DatoClave[]
  capitulos: CapituloHistoria[]
  hitos: Hito[]
  fuentes: Fuente[]
}

/* ───────────── Página de Testimonios (/mas/testimonios) ───────────── */

/** Grupos del filtro de testimonios. Sus nombres visibles están en data/testimonios.ts. */
export type GrupoTestimonio = 'participantes' | 'organizadores' | 'oficios' | 'publico'

/** Lo que cuenta una persona sobre el desfile. Amplía `Testimonio` (texto, fuente, fecha). */
export interface TestimonioArchivo extends Testimonio {
  /** Ancla: /mas/testimonios#testimonio-1 */
  id: string
  /** Quién lo cuenta */
  nombre: string
  /** Su relación con el desfile: "Participante desde [año]", "Organizadora"… */
  relacion: string
  grupo: GrupoTestimonio
  retrato?: Media
  /** Grabación original (tipo 'audio' o 'video'), si existe */
  grabacion?: Media
  /** Años del desfile de los que habla: enlazan a esa edición si está publicada */
  ediciones?: number[]
  /** El que abre la página en grande. Si ninguno lo tiene, se usa el primero. */
  destacado?: boolean
}

/** Una sección de "Más" (Historia, Galería, Contacto…). */
export interface SeccionMas {
  slug: string
  titulo: string
  descripcion: string
}

/** Los capítulos del menú. Solo se aceptan estos nombres: un error de escritura se detecta al instante. */
export type IdCapitulo = 'pasos' | 'creadores' | 'objetos' | 'versiones'

export interface Capitulo {
  id: IdCapitulo
  numero: string
  titulo: string
  /** Título grande del bloque */
  encabezado: string
  /** Si el capítulo tiene página propia (p. ej. '/pasos') */
  ruta?: string
}

/** Video o foto principal de la portada. */
export interface Portada {
  video: string | null
  videoMovil: string | null
  poster: string | null
  /** Sombra detrás del título: 0 = nada, 1 = negro */
  oscuridad: number
}

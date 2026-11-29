import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from 'react'
import { Link } from 'react-router'
import type { Objeto } from '@/types/contenido'
import { cx } from '@/utils/cx'
import { tieneArchivo } from '@/utils/media'
import { vacio } from '@/utils/texto'
import { useInView } from '@/hooks/useInView'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import ModelViewer from '@/components/media/ModelViewer'
import Media from '@/components/media/Media'
import Boton from '@/components/ui/Boton'
import escudo from '@/assets/escudo-gualmatan-oro.webp'
import styles from './LibroColeccion.module.css'

/** Cuántas piezas van en cada página: una, grande, con su texto */
const POR_PAGINA = 1
/** Lo que tarda una hoja en pasar (milisegundos) */
const GIRO_MS = 950
/** Al llegar: lo que tarda el libro cerrado en enderezarse y cuadrarse en el centro (ahí se queda, en la tapa) */
const CUADRA_MS = 1300
/** Lo que tarda la tapa en abrirse (cuando alguien la abre) */
const ABRE_MS = 1600

type Pagina =
  | { tipo: 'guarda' }
  | { tipo: 'portada' }
  | { tipo: 'piezas'; folio: number; piezas: Objeto[] }
  | { tipo: 'final' }
  | { tipo: 'blanca' }
  | { tipo: 'contraguarda' }

type Lado = 'izq' | 'der' | 'sola'

/**
 * cerrado (ladeado, antes de llegar) → cuadrado (cerrado, de frente y en el centro: ahí se queda, con la tapa
 * invitando a abrirlo) → abriendo (la tapa gira, cuando alguien la abre) → abierto. Desde la primera hoja,
 * "atrás" lo cierra (cerrando → cuadrado) para volver a ver la tapa.
 */
type Fase = 'cerrado' | 'cuadrado' | 'abriendo' | 'abierto' | 'cerrando'

/**
 * Las páginas del libro.
 * Computador (dos a la vista): guarda (el revés de la tapa) | portada · una pieza por página · cierre | contraguarda.
 * Si hace falta, una página en blanco antes del cierre, para que todo quede en pares.
 * Celular (una a la vista): portada · piezas · cierre.
 */
function armarPaginas(objetos: Objeto[], doble: boolean): Pagina[] {
  const piezas: Pagina[] = []
  for (let i = 0; i < objetos.length; i += POR_PAGINA) {
    piezas.push({ tipo: 'piezas', folio: piezas.length + 1, piezas: objetos.slice(i, i + POR_PAGINA) })
  }
  if (!doble) return [{ tipo: 'portada' }, ...piezas, { tipo: 'final' }]
  const paginas: Pagina[] = [{ tipo: 'guarda' }, { tipo: 'portada' }, ...piezas]
  if (paginas.length % 2 === 1) paginas.push({ tipo: 'blanca' })
  paginas.push({ tipo: 'final' }, { tipo: 'contraguarda' })
  return paginas
}

/**
 * Fotos del momento de cada pieza (de su modelo 3D), por id. Las usa la hoja que gira y la página que se
 * destapa mientras gira (que no llevan modelos vivos: así el giro no se traba). Se guardan para toda la
 * visita: al volver a una pieza, mientras su modelo carga, se ve su última foto y no un hueco.
 */
const instantaneas = new Map<string, string>()

/** Toma la foto del momento de las piezas vivas dentro de `raiz` (solo la página que va a girar) */
function capturar(raiz: Element | null): void {
  raiz?.querySelectorAll<HTMLElement>('[data-pieza]').forEach((figura) => {
    const visor = figura.querySelector('model-viewer') as
      (HTMLElement & { loaded?: boolean; toDataURL?: () => string }) | null
    try {
      if (visor?.loaded && visor.toDataURL) instantaneas.set(figura.dataset.pieza ?? '', visor.toDataURL())
    } catch {
      /* sin foto: se ve el papel */
    }
  })
}

/**
 * Descarga sin apuro los modelos de las páginas que vienen (y la anterior): cuando se pase la hoja, el modelo
 * ya está en el navegador y aparece enseguida. Cada uno se pide una sola vez.
 */
const pedidos = new Set<string>()
function adelantar(piezas: Objeto[]): void {
  for (const o of piezas) {
    const src = o.modeloTarjeta ?? o.modelo3d.src
    if (!src || pedidos.has(src)) continue
    pedidos.add(src)
    void fetch(src, { priority: 'low' } as RequestInit).catch(() => pedidos.delete(src))
  }
}

interface Giro {
  /** 1: hacia adelante · -1: hacia atrás */
  hacia: 1 | -1
  desde: number
}

interface Props {
  objetos: Objeto[]
  /** true: dos páginas a la vista (computador) · false: una (celular) */
  doble: boolean
  titulo: string
}

/**
 * LA COLECCIÓN COMO UN LIBRO (un catálogo moderno, con el estilo del sitio): tapa lisa en el verde de la bandera
 * con el escudo en blanco, hojas blancas de esquinas suaves y una pieza por página: su modelo 3D girando (que también se puede girar arrastrando y
 * acercar pellizcando o con Ctrl + rueda), su número y su nombre. Con el botón de voltear (arriba a la derecha de
 * la lámina, que siempre late para invitar a tocarlo) la lámina gira y al respaldo está el texto breve de lo que es.
 * Al llegar a la sección, el libro está cerrado y ladeado; se endereza, se cuadra en el centro y se queda en la
 * tapa, que se levanta un poco cada tanto (y dice "Toca para abrirlo") para invitar a abrirlo: con la flecha →,
 * tocándola o con el teclado. Ya abierto, la esquina de la hoja se levanta para invitar a seguir. Las hojas pasan de verdad, girando sobre el
 * lomo: con las flechas, tocando la esquina, deslizando el dedo (fuera del modelo) o con ← → del teclado.
 *
 * Para que pasar la hoja sea fluido: mientras gira, la hoja y la página que se destapa muestran fotos del
 * momento (no modelos vivos), los modelos que vienen se descargan antes, y el modelo de la página nueva se
 * enciende cuando la hoja terminó de pasar, apareciendo suave sobre su foto.
 */
export default function LibroColeccion({ objetos, doble, titulo }: Props) {
  const reducirMovimiento = usePrefersReducedMotion()
  const paginas = armarPaginas(objetos, doble)
  const total = doble ? Math.ceil(paginas.length / 2) : paginas.length
  const [vista, setVista] = useState(0)
  const [giro, setGiro] = useState<Giro | null>(null)
  const [fase, setFase] = useState<Fase>(reducirMovimiento ? 'cuadrado' : 'cerrado')
  /** Ya llegó a la tapa (de frente y en el centro): desde ahí se ven las flechas y la tapa cuenta como una página */
  const [listo, setListo] = useState(reducirMovimiento)
  const [escena, enVista] = useInView<HTMLDivElement>({ threshold: 0.35, rootMargin: '0px' })
  const hojas = useRef<HTMLDivElement>(null)
  const toque = useRef<{ x: number; y: number; arrastro: boolean } | null>(null)
  /** Las piezas que están volteadas (mostrando su texto). Al pasar la hoja vuelven todas al frente */
  const [volteadas, setVolteadas] = useState<ReadonlySet<string>>(() => new Set())

  const voltear = (id: string) => {
    setVolteadas((antes) => {
      const ahora = new Set(antes)
      if (ahora.has(id)) ahora.delete(id)
      else ahora.add(id)
      return ahora
    })
  }

  // Al llegar: se endereza y se cuadra en el centro, y ahí se queda, en la tapa (no se abre solo)
  useEffect(() => {
    if (!enVista) return
    const relojes = [
      window.setTimeout(() => setFase((f) => (f === 'cerrado' ? 'cuadrado' : f)), 80),
      window.setTimeout(() => setListo(true), 80 + CUADRA_MS),
    ]
    return () => relojes.forEach(clearTimeout)
  }, [enVista])

  // Cuando la tapa terminó de abrirse (o de cerrarse)
  useEffect(() => {
    if (fase !== 'abriendo' && fase !== 'cerrando') return
    const t = window.setTimeout(
      () => {
        if (fase === 'abriendo') {
          setFase('abierto')
          setListo(true)
        } else setFase('cuadrado')
      },
      reducirMovimiento ? 0 : ABRE_MS,
    )
    return () => clearTimeout(t)
  }, [fase, reducirMovimiento])

  const abierto = fase === 'abierto'
  const cerradoListo = listo && (fase === 'cuadrado' || fase === 'cerrando')

  const ir = (hacia: 1 | -1) => {
    if (giro) return
    // Cerrado: "adelante" abre la tapa
    if (fase === 'cuadrado') {
      if (hacia === 1) setFase('abriendo')
      return
    }
    if (!abierto) return
    const destino = vista + hacia
    // Desde la primera hoja, "atrás" cierra el libro (para volver a ver la tapa)
    if (destino < 0) {
      setFase('cerrando')
      return
    }
    if (destino >= total) return
    if (reducirMovimiento) {
      setVista(destino)
      setVolteadas(new Set())
      return
    }
    // Solo la página que gira necesita su foto del momento (en el computador, la de ese lado)
    const ladoQueGira = doble ? (hacia === 1 ? 'der' : 'izq') : 'sola'
    capturar(hojas.current?.querySelector(`[data-lado="${ladoQueGira}"]`) ?? null)
    setGiro({ hacia, desde: vista })
  }

  // Cuando la hoja terminó de pasar, queda la nueva página (con un reloj y no con el fin de la animación:
  // así nunca se queda trabada, aunque el navegador no esté dibujando, p. ej. con la pestaña escondida)
  useEffect(() => {
    if (!giro) return
    const t = window.setTimeout(() => {
      setVista(giro.desde + giro.hacia)
      setGiro(null)
      setVolteadas(new Set())
    }, GIRO_MS)
    return () => clearTimeout(t)
  }, [giro])

  // Deslizar el dedo (o arrastrar el mouse) hacia un lado pasa la página. Si empieza sobre un modelo 3D,
  // no: ese arrastre es para girar la pieza
  const alBajar = (e: PointerEvent) => {
    if ((e.target as Element).closest('model-viewer')) {
      toque.current = null
      return
    }
    toque.current = { x: e.clientX, y: e.clientY, arrastro: false }
  }
  const alSubir = (e: PointerEvent) => {
    const t = toque.current
    if (!t) return
    const dx = e.clientX - t.x
    const dy = e.clientY - t.y
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      t.arrastro = true
      ir(dx < 0 ? 1 : -1)
    }
  }
  // Si fue un deslizamiento, no se abre la ficha de la pieza que quedó bajo el dedo
  const alHacerClic = (e: MouseEvent) => {
    if (toque.current?.arrastro) {
      e.preventDefault()
      e.stopPropagation()
    }
    toque.current = null
  }

  const pagina = (i: number): Pagina => paginas[i] ?? { tipo: 'blanca' }
  const izq = (v: number) => pagina(2 * v)
  const der = (v: number) => pagina(2 * v + 1)
  const n = (p: Pagina) => paginas.indexOf(p)

  // Lo que se ve debajo mientras gira una hoja (y lo que se ve cuando no gira)
  let base: { pagina: Pagina; lado: Lado }[]
  let hoja: { frente: Pagina; reverso: Pagina | null; ladoFrente: Lado; ladoReverso: Lado } | null = null

  if (doble) {
    if (!giro)
      base = [
        { pagina: izq(vista), lado: 'izq' },
        { pagina: der(vista), lado: 'der' },
      ]
    else if (giro.hacia === 1) {
      base = [
        { pagina: izq(giro.desde), lado: 'izq' },
        { pagina: der(giro.desde + 1), lado: 'der' },
      ]
      hoja = { frente: der(giro.desde), reverso: izq(giro.desde + 1), ladoFrente: 'der', ladoReverso: 'izq' }
    } else {
      base = [
        { pagina: izq(giro.desde - 1), lado: 'izq' },
        { pagina: der(giro.desde), lado: 'der' },
      ]
      hoja = { frente: izq(giro.desde), reverso: der(giro.desde - 1), ladoFrente: 'izq', ladoReverso: 'der' }
    }
  } else if (!giro) base = [{ pagina: pagina(vista), lado: 'sola' }]
  else if (giro.hacia === 1) {
    base = [{ pagina: pagina(giro.desde + 1), lado: 'sola' }]
    hoja = { frente: pagina(giro.desde), reverso: null, ladoFrente: 'sola', ladoReverso: 'sola' }
  } else {
    base = [{ pagina: pagina(giro.desde), lado: 'sola' }]
    hoja = { frente: pagina(giro.desde - 1), reverso: null, ladoFrente: 'sola', ladoReverso: 'sola' }
  }

  // Mientras gira la hoja, solo sigue viva la página que se queda quieta (la de la izquierda al ir adelante,
  // la de la derecha al volver); la que se destapa se enciende cuando la hoja terminó de pasar
  const quieta = doble && giro ? (giro.hacia === 1 ? izq(giro.desde) : der(giro.desde)) : null
  const hayMas = vista < total - 1
  const comun = { titulo, total: objetos.length, volteadas, voltear }

  // Los modelos de las páginas vecinas (la que viene y la anterior) se descargan antes de que hagan falta
  const vecinas = doble ? [izq(vista + 1), der(vista + 1), izq(vista - 1), der(vista - 1)] : [pagina(vista + 1), pagina(vista - 1)]
  const claveVecinas = vecinas.map((p) => paginas.indexOf(p)).join(',')
  useEffect(() => {
    if (!abierto) return
    const t = window.setTimeout(() => adelantar(vecinas.flatMap((p) => (p.tipo === 'piezas' ? p.piezas : []))), 400)
    return () => clearTimeout(t)
    // vecinas sale de claveVecinas (las mismas páginas dan la misma clave)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto, claveVecinas])

  return (
    <div ref={escena} className={styles.contenedor}>
      <div className={styles.escena}>
        <div
          className={cx(styles.libro, doble ? styles.doble : styles.sencillo, styles[fase])}
          style={
            {
              '--giro': `${GIRO_MS}ms`,
              '--cuadra': `${CUADRA_MS}ms`,
              '--abre': `${ABRE_MS}ms`,
            } as CSSProperties
          }
          onPointerDown={alBajar}
          onPointerUp={alSubir}
          onClickCapture={alHacerClic}
          onKeyDown={(e) => {
            // Con un modelo enfocado, las flechas lo giran a él (no pasan la página)
            if ((e.target as Element).closest('model-viewer')) return
            if (e.key === 'ArrowRight') ir(1)
            if (e.key === 'ArrowLeft') ir(-1)
          }}
        >
          {/* Las hojas */}
          <div ref={hojas} className={styles.hojas} inert={!abierto}>
            {base.map(({ pagina: p, lado }) => (
              <div key={lado} className={cx(styles.ranura, styles[`ranura-${lado}`])} data-lado={lado}>
                <PaginaLibro key={n(p)} pagina={p} lado={lado} {...comun} vivo={abierto && (!giro || p === quieta)} />
              </div>
            ))}

            {hoja && giro && (
              <div
                className={cx(
                  styles.hoja,
                  doble ? (giro.hacia === 1 ? styles.hojaDerecha : styles.hojaIzquierda) : styles.hojaSola,
                  giro.hacia === 1 ? styles.adelante : styles.atras,
                )}
                aria-hidden="true"
              >
                <div className={styles.cara}>
                  <PaginaLibro pagina={hoja.frente} lado={hoja.ladoFrente} {...comun} />
                </div>
                <div className={cx(styles.cara, styles.reverso)}>
                  {hoja.reverso ? (
                    <PaginaLibro pagina={hoja.reverso} lado={hoja.ladoReverso} {...comun} />
                  ) : (
                    <div className={cx(styles.papel, styles.sola)} />
                  )}
                </div>
              </div>
            )}

            {/* La esquina doblada: invita a pasar la página */}
            {abierto && hayMas && !giro && (
              <button type="button" className={styles.esquina} onClick={() => ir(1)} aria-label="Pasar la página" />
            )}
          </div>

          {/* El libro cerrado: el bloque de hojas (lomo y cantos) y la tapa, que se abre (y se cierra). Siempre
              están: con el libro abierto, la tapa queda a la izquierda, escondida debajo de la guarda */}
          <>
            <div className={styles.bloque} aria-hidden="true">
              <span className={styles.lomo} />
              <span className={styles.cantoDerecho} />
              <span className={styles.cantoInferior} />
              <span className={styles.cantoSuperior} />
              <span className={styles.contratapa} />
            </div>
            {/* Cerrado, tocar la tapa la abre (también la flecha → o el teclado) */}
            <div className={styles.tapa} aria-hidden="true" onClick={() => fase === 'cuadrado' && ir(1)}>
              <div className={styles.tapaFrente}>
                <img src={escudo} alt="" className={styles.tapaEscudo} draggable={false} />
                <span className={styles.tapaTitulo}>{titulo}</span>
                <span className={styles.tapaFilete} />
                <span className={styles.tapaSubtitulo}>Desfile Histórico de Gualmatán</span>
                <span className={styles.tapaAdorno} />
                {/* La invitación a abrirlo (aparece cuando el libro ya está de frente) */}
                <span className={styles.tapaPista}>
                  Toca para abrirlo <span className={styles.pistaFlecha}>→</span>
                </span>
              </div>
              <div className={styles.tapaDentro}>
                <Guarda />
              </div>
            </div>
          </>
        </div>
      </div>

      <div className={cx(styles.controles, listo && styles.controlesListos)}>
        <button
          type="button"
          className={styles.flecha}
          onClick={() => ir(-1)}
          disabled={!abierto}
          aria-label={vista === 0 ? 'Cerrar el libro' : 'Página anterior'}
        >
          ←
        </button>
        <span className={cx('mono', styles.cuenta)} aria-live="polite">
          {cerradoListo ? 'Tapa' : `${doble ? 'Hojas' : 'Página'} ${vista + 1} de ${total}`}
        </span>
        <button
          type="button"
          className={styles.flecha}
          onClick={() => ir(1)}
          disabled={abierto ? !hayMas : fase !== 'cuadrado'}
          aria-label={abierto ? 'Página siguiente' : 'Abrir el libro'}
        >
          →
        </button>
      </div>
    </div>
  )
}

/** El revés de la tapa: la guarda (menta con puntitos) con una tarjeta blanca de quién es el catálogo */
function Guarda() {
  return (
    <div className={styles.guarda}>
      <span className={styles.exLibris}>
        <span className={styles.exLibrisTitulo}>Catálogo digital</span>
        <span className={styles.exLibrisDueno}>Desfile Histórico de Gualmatán</span>
        <span className={styles.exLibrisAdorno} />
      </span>
    </div>
  )
}

interface PaginaProps {
  pagina: Pagina
  lado: Lado
  titulo: string
  /** Cuántas piezas hay en total */
  total: number
  /** true: con los modelos 3D vivos · false: mientras gira una hoja (fotos del momento o solo el papel) */
  vivo?: boolean
  /** Las piezas volteadas (mostrando su texto) */
  volteadas: ReadonlySet<string>
  voltear: (id: string) => void
}

function PaginaLibro({ pagina, lado, titulo, total, vivo = false, volteadas, voltear }: PaginaProps) {
  if (pagina.tipo === 'guarda' || pagina.tipo === 'contraguarda') {
    return (
      <div className={cx(styles.papel, styles[lado], styles.papelGuarda)}>{pagina.tipo === 'guarda' && <Guarda />}</div>
    )
  }

  return (
    <div className={cx(styles.papel, styles[lado])}>
      {pagina.tipo === 'portada' && (
        <div className={styles.portada}>
          <span className={styles.adorno} aria-hidden="true" />
          <span className={cx('mono', styles.antetitulo)}>Catálogo</span>
          <span className={styles.tituloLibro}>{titulo}</span>
          <span className={cx('mono', styles.antetitulo)}>Desfile Histórico de Gualmatán</span>
          <span className={styles.cantidad}>
            {total} {total === 1 ? 'pieza' : 'piezas'}
          </span>
          <span className={styles.adorno} aria-hidden="true" />
          <span className={styles.pista}>
            pasa la página <span className={styles.pistaFlecha}>→</span>
          </span>
        </div>
      )}

      {pagina.tipo === 'piezas' && (
        <div className={styles.contenido}>
          <span className={cx('mono', styles.cabecera)}>
            {lado === 'der' ? 'Desfile Histórico de Gualmatán' : titulo}
          </span>
          <div className={styles.figuras}>
            {pagina.piezas.map((o) => (
              <Figura
                key={o.id}
                objeto={o}
                vivo={vivo}
                volteada={volteadas.has(o.id)}
                voltear={voltear}
              />
            ))}
          </div>
          <span className={cx('mono', styles.folio)}>{pagina.folio}</span>
        </div>
      )}

      {pagina.tipo === 'final' && (
        <div className={styles.portada}>
          <span className={styles.adorno} aria-hidden="true" />
          <span className={styles.pista}>Fin del catálogo</span>
          {vivo && <Boton to="/objetos">Ver las {total} piezas →</Boton>}
        </div>
      )}
    </div>
  )
}

/** El ícono de voltear: una tarjeta de frente con una flecha que le da la vuelta */
function IconoVoltear() {
  return (
    <svg viewBox="0 0 24 24" className={styles.voltearIcono} aria-hidden="true">
      <rect x="8.5" y="5" width="7" height="14" rx="1.6" />
      <path d="M5.4 8.6C3.3 9.4 2 10.6 2 12c0 2.5 4.5 4.5 10 4.5s10-2 10-4.5c0-1.4-1.3-2.6-3.4-3.4" />
      <path d="m15.6 14.4 2.6 2.1-2.6 2.1" />
    </svg>
  )
}

interface FiguraProps {
  objeto: Objeto
  vivo: boolean
  /** Volteada: la lámina muestra su respaldo, con el texto breve de lo que es */
  volteada: boolean
  voltear: (id: string) => void
}

/**
 * Una pieza en su página: una lámina que se voltea. Al frente, el modelo 3D girando (se puede girar y acercar
 * ahí mismo); al respaldo, el texto breve de lo que es. Arriba a la derecha, el botón de voltear. Debajo de la
 * lámina, su número, su nombre y el enlace a su ficha.
 * Sin `vivo` (mientras pasa una hoja) se ve su foto del momento en vez del modelo, y el botón no se puede tocar.
 */
function Figura({ objeto, vivo, volteada, voltear }: FiguraProps) {
  const modelo = objeto.modelo3d
  const conModelo = tieneArchivo(modelo)
  const foto = instantaneas.get(objeto.id)
  const ficha = `/objetos/${objeto.id}`
  // Sin descripción todavía, no hay nada que mostrar al respaldo: no se puede voltear
  const conTexto = !vacio(objeto.descripcion)
  const textoBoton = volteada ? 'Ver la pieza' : '¿Qué es?'
  // Siempre late para invitar a voltear (también después de usarlo)
  const claseBoton = cx(styles.voltear, styles.voltearInvita)

  return (
    <div className={styles.figura} data-pieza={objeto.id}>
      <div className={cx(styles.tarjeta, volteada && styles.volteada)}>
        <div className={styles.giratoria}>
          <span className={cx(styles.lamina, styles.frente)} inert={volteada}>
            {/* La foto del momento queda debajo: mientras el modelo carga (o gira la hoja) no se ve un hueco */}
            {foto && <img src={foto} alt="" className={cx(styles.modelo, styles.instantanea)} />}
            {conModelo && vivo && (
              <ModelViewer
                src={objeto.modeloTarjeta ?? modelo.src}
                poster={modelo.poster}
                alt={modelo.alt}
                ratio="auto"
                aviso={false}
                girarYa
                sombra={false}
                className={cx(styles.modelo, styles.vivo)}
              />
            )}
            {!conModelo && <Media media={objeto.imagenes[0]} ratio="auto" className={styles.foto} />}
            {conModelo && (
              <span className={styles.ayuda} aria-hidden="true">
                <span className={styles.ayudaMouse}>Arrastra para girarlo · Ctrl + rueda para acercar</span>
                <span className={styles.ayudaDedo}>Desliza sobre él para girarlo · pellizca para acercar</span>
              </span>
            )}
          </span>

          {/* El respaldo: lo que es, en pocas líneas */}
          <div className={cx(styles.lamina, styles.dorso)} inert={!volteada} aria-hidden={!volteada}>
            <span className={cx('mono', styles.dorsoRotulo)}>¿Qué es?</span>
            <p className={styles.dorsoTexto}>{objeto.descripcion}</p>
            <span className={styles.adorno} aria-hidden="true" />
          </div>
        </div>

        {!conTexto ? null : vivo ? (
          <button
            type="button"
            className={claseBoton}
            onClick={() => voltear(objeto.id)}
            aria-pressed={volteada}
            aria-label={volteada ? `Volver a ver ${objeto.nombre}` : `Voltear: qué es ${objeto.nombre}`}
          >
            <IconoVoltear />
            <span>{textoBoton}</span>
          </button>
        ) : (
          <span className={claseBoton} aria-hidden="true">
            <IconoVoltear />
            <span>{textoBoton}</span>
          </span>
        )}
      </div>
      <span className={styles.pie}>
        <span className={cx('mono', styles.numero)}>Nº {String(objeto.numero).padStart(2, '0')}</span>
        <span className={styles.nombre}>{objeto.nombre}</span>
      </span>
      {vivo ? (
        <Link to={ficha} className={styles.verFicha}>
          Ver su ficha →
        </Link>
      ) : (
        <span className={styles.verFicha}>Ver su ficha →</span>
      )}
    </div>
  )
}

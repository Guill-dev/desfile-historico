import { Fragment } from 'react'
import { useParams } from 'react-router'
import { objetos } from '@/data/objetos'
import { esPendiente } from '@/utils/media'
import { conDato, vacio } from '@/utils/texto'
import { cx } from '@/utils/cx'
import { tituloPagina } from '@/utils/titulo'
import Media from '@/components/media/Media'
import Galeria from '@/components/media/Galeria'
import CabeceraPagina from '@/components/ui/CabeceraPagina'
import PrevNext from '@/components/ui/PrevNext'
import NoEncontrado from '@/pages/NoEncontrado/NoEncontrado'
import f from '@/pages/ficha.module.css'

/**
 * Ficha museográfica de un objeto. Si tiene modelo 3D, este ocupa el escenario principal.
 * Lo que aún no tiene dato (época, procedencia, materiales, historia… entre corchetes) no se muestra.
 */
export default function ObjetoDetalle() {
  const { id } = useParams()
  const i = objetos.findIndex((o) => o.id === id)
  if (i === -1) return <NoEncontrado />

  const objeto = objetos[i]
  const anterior = objetos[i - 1]
  const siguiente = objetos[i + 1]
  const tieneModelo = !esPendiente(objeto.modelo3d)
  const numero = `Nº ${String(objeto.numero).padStart(2, '0')}`

  // Solo se muestra lo que ya tiene dato: lo que sigue pendiente ("[Año o época]"…) no sale
  const materiales = conDato(objeto.materiales)
  const datos = [
    { nombre: 'Época', valor: vacio(objeto.epoca) ? '' : objeto.epoca },
    { nombre: 'Procedencia', valor: vacio(objeto.procedencia) ? '' : objeto.procedencia },
    { nombre: 'Materiales', valor: materiales.join(', ') },
  ].filter((d) => d.valor)
  const bloques = [
    { titulo: 'Descripción', texto: objeto.descripcion },
    { titulo: 'Historia', texto: objeto.historia },
    { titulo: 'Significado cultural', texto: objeto.significado },
  ].filter((b) => !vacio(b.texto))

  return (
    <div className="tema-papel">
      <title>{tituloPagina(objeto.nombre)}</title>
      <CabeceraPagina
        volver={{ to: { pathname: '/', hash: '#objetos' }, texto: 'Objetos' }}
        kicker={vacio(objeto.epoca) ? numero : `${numero} · ${objeto.epoca}`}
        titulo={objeto.nombre}
      />

      <article className={cx('contenedor', f.ficha)}>
        <div className={f.cuerpo}>
          <div className={f.escenario}>
            {tieneModelo ? (
              <Media media={objeto.modelo3d} ratio="1 / 1" className={f.media} />
            ) : (
              <>
                {/* Foto principal + otras vistas; se abren en grande en el visor */}
                <Galeria medios={objeto.imagenes} variante="escenario" ratio="1 / 1" />
                {/* Mientras no haya modelo, su placeholder deja claro qué falta */}
                <Media media={objeto.modelo3d} ratio="16 / 9" className={f.media} />
              </>
            )}
          </div>

          <div className={f.columna}>
            {datos.length > 0 && (
              <dl className={f.datos}>
                {datos.map((d) => (
                  <Fragment key={d.nombre}>
                    <dt>{d.nombre}</dt>
                    <dd>{d.valor}</dd>
                  </Fragment>
                ))}
              </dl>
            )}
            {bloques.map((b) => (
              <section key={b.titulo} className={f.bloque}>
                <h2>{b.titulo}</h2>
                <p>{b.texto}</p>
              </section>
            ))}
          </div>
        </div>

        <PrevNext
          anterior={anterior && { to: `/objetos/${anterior.id}`, titulo: anterior.nombre }}
          siguiente={siguiente && { to: `/objetos/${siguiente.id}`, titulo: siguiente.nombre }}
        />
      </article>
    </div>
  )
}

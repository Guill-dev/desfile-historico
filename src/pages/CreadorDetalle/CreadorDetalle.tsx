import { useParams } from 'react-router'
import { creadores } from '@/data/creadores'
import { cx } from '@/utils/cx'
import { vacio } from '@/utils/texto'
import { tituloPagina } from '@/utils/titulo'
import Galeria from '@/components/media/Galeria'
import CabeceraPagina from '@/components/ui/CabeceraPagina'
import PrevNext from '@/components/ui/PrevNext'
import NoEncontrado from '@/pages/NoEncontrado/NoEncontrado'
import f from '@/pages/ficha.module.css'

/**
 * Ficha de una persona: retrato, quién es, aporte, testimonios e información adicional.
 * Lo que aún no tiene dato (entre corchetes, como "[Descripción pendiente]") no se muestra.
 */
export default function CreadorDetalle() {
  const { id } = useParams()
  const i = creadores.findIndex((c) => c.id === id)
  if (i === -1) return <NoEncontrado />

  const creador = creadores[i]
  const anterior = creadores[i - 1]
  const siguiente = creadores[i + 1]
  // Solo se muestra lo que ya tiene dato: lo que sigue pendiente ("[Descripción pendiente]"…) no sale
  const kicker = [creador.rol, creador.periodo].filter((t) => !vacio(t)).join(' · ')
  const testimonios = creador.testimonios.filter((t) => !vacio(t.texto))

  return (
    <div className="tema-papel">
      <title>{tituloPagina(creador.nombre)}</title>
      <CabeceraPagina
        volver={{ to: { pathname: '/', hash: '#creadores' }, texto: 'Creadores' }}
        kicker={kicker}
        titulo={creador.nombre}
      />

      <article className={cx('contenedor', f.ficha)}>
        <div className={f.cuerpo}>
          <div className={f.escenario}>
            {/* Retrato + fotos de su galería (si tiene); se abren en grande en el visor */}
            <Galeria medios={[creador.retrato, ...(creador.galeria ?? [])]} variante="escenario" ratio="3 / 4" />
          </div>

          <div className={f.columna}>
            {!vacio(creador.descripcion) && (
              <section className={f.bloque}>
                <h2>Quién es</h2>
                <p>{creador.descripcion}</p>
              </section>
            )}
            {!vacio(creador.aporte) && (
              <section className={f.bloque}>
                <h2>Aporte al desfile</h2>
                <p>{creador.aporte}</p>
              </section>
            )}
            {testimonios.length > 0 && (
              <section className={f.bloque}>
                <h2>Testimonios</h2>
                {testimonios.map((t, n) => (
                  <blockquote key={n} className={f.cita}>
                    <p>{t.texto}</p>
                    {!vacio(t.fuente) && <footer>— {t.fuente}</footer>}
                  </blockquote>
                ))}
              </section>
            )}
            {!vacio(creador.extra) && (
              <section className={f.bloque}>
                <h2>Más información</h2>
                <p>{creador.extra}</p>
              </section>
            )}
          </div>
        </div>

        <PrevNext
          anterior={anterior && { to: `/creadores/${anterior.id}`, titulo: anterior.nombre }}
          siguiente={siguiente && { to: `/creadores/${siguiente.id}`, titulo: siguiente.nombre }}
        />
      </article>
    </div>
  )
}

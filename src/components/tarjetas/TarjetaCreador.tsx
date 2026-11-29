import { Link } from 'react-router'
import type { Creador } from '@/types/contenido'
import { vacio } from '@/utils/texto'
import Media from '@/components/media/Media'
import styles from './TarjetaCreador.module.css'

/** Retrato, nombre y período de una persona; abre su ficha. Se usa en el inicio y en /creadores. */
export default function TarjetaCreador({ creador }: { creador: Creador }) {
  // Lo que aún es un pendiente ("[Rol en el desfile]"…) no sale
  const datos = [creador.periodo, creador.rol].filter((t) => !vacio(t)).join(' · ')
  return (
    <Link to={`/creadores/${creador.id}`} className={styles.persona}>
      <Media media={creador.retrato} ratio="3 / 4" className={styles.retrato} />
      <b className={styles.nombre}>{creador.nombre}</b>
      {datos && <span className="mono suave">{datos}</span>}
    </Link>
  )
}

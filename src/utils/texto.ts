/**
 * true si un dato está vacío o todavía es un pendiente entre corchetes ("[Año o época]", "[Material]"…).
 * Las fichas lo usan para no mostrar lo que aún no se sabe.
 * Un texto que solo tiene un pendiente por dentro ("Ramas de distintas plantas ([nombres pendientes])…") sí cuenta.
 */
export function vacio(texto: string | undefined | null): boolean {
  const limpio = texto?.trim() ?? ''
  return limpio === '' || /^\[[^\]]*\]$/.test(limpio)
}

/** Solo lo que ya tiene dato (para listas como los materiales) */
export function conDato(textos: readonly string[]): string[] {
  return textos.filter((t) => !vacio(t))
}

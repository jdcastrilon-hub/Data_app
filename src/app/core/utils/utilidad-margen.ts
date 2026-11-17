/**
 * La utilidad en Nekoor SIEMPRE es MARGEN sobre el precio de venta (no markup sobre el costo),
 * en compras, en los informes y en las utilidades configuradas (general / por categoria):
 *
 *   margen % = (precio - costo) / precio x 100
 *   precio   = costo / (1 - margen / 100)
 *
 * Aqui costo y precio se comparan en la misma base (ambos CON IVA, o ambos sin IVA): con la
 * misma tasa el margen es identico en las dos bases.
 */

// Un margen de 100% o mas no tiene precio posible (el costo seria 0 o negativo).
export function margenValido(margenPct: number): boolean {
  return Number.isFinite(margenPct) && margenPct < 100;
}

/** Precio que deja el margen pedido sobre el costo. null si el margen no es utilizable. */
export function precioDesdeMargen(costo: number, margenPct: number): number | null {
  if (!(costo > 0) || !margenValido(margenPct)) {
    return null;
  }
  return costo / (1 - margenPct / 100);
}

/** Margen que deja un precio sobre el costo. null si falta alguno de los dos. */
export function margenDesdePrecio(costo: number, precio: number): number | null {
  if (!(costo > 0) || !(precio > 0)) {
    return null;
  }
  return (1 - costo / precio) * 100;
}

export function redondear2(valor: number): number {
  return Math.round(valor * 100) / 100;
}

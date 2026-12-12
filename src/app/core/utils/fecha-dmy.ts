// Funciones puras de fecha en formato DD/MM/AAAA (sin dependencias de Angular,
// para poder probarlas con node). Las usa FechaAdapter (selector de fecha).

/** Convierte "dd/mm/aaaa" (tambien con - o .) a Date local; null si no es una fecha real. */
export function parsearFechaDmy(texto: string): Date | null {
  const m = /^\s*(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4}|\d{2})\s*$/.exec(texto);
  if (!m) return null;

  const dia = Number(m[1]);
  const mes = Number(m[2]);
  // Anio de 2 digitos: se asume 2000-2099 (no hay facturas ni compras del siglo XX).
  const anio = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);

  const fecha = new Date(anio, mes - 1, dia);
  // Rechaza fechas inexistentes (31/02, 15/13): Date las "corrige" en silencio.
  const esReal = fecha.getFullYear() === anio && fecha.getMonth() === mes - 1 && fecha.getDate() === dia;
  return esReal ? fecha : null;
}

/** Dia local de un Date como "aaaa-mm-dd" (sin hora ni zona). Es lo que debe viajar al backend cuando
 *  el dato es una fecha de documento: un Date serializado con toISOString() sale en UTC y, pasadas las
 *  7 pm hora Colombia, ya es la fecha del dia siguiente. */
export function fechaIsoLocal(fecha: Date): string {
  const mm = String(fecha.getMonth() + 1).padStart(2, '0');
  const dd = String(fecha.getDate()).padStart(2, '0');
  return `${fecha.getFullYear()}-${mm}-${dd}`;
}

/** Valor de un control de fecha listo para enviar: un Date pasa a "aaaa-mm-dd" local; si el control
 *  aun conserva el texto que mando el servidor (pantalla de edicion sin tocar la fecha), va tal cual. */
export function fechaParaApi<T>(valor: Date | T): string | T {
  return valor instanceof Date ? fechaIsoLocal(valor) : valor;
}

/** Formatea un Date local como "dd/mm/aaaa" con ceros a la izquierda. */
export function formatearFechaDmy(fecha: Date): string {
  const dd = String(fecha.getDate()).padStart(2, '0');
  const mm = String(fecha.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${fecha.getFullYear()}`;
}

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

/** Formatea un Date local como "dd/mm/aaaa" con ceros a la izquierda. */
export function formatearFechaDmy(fecha: Date): string {
  const dd = String(fecha.getDate()).padStart(2, '0');
  const mm = String(fecha.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${fecha.getFullYear()}`;
}

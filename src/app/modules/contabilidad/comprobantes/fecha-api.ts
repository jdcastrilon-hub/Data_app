/**
 * La API de comprobantes recibe y entrega fechas sin hora (YYYY-MM-DD). Se arma con las partes LOCALES del
 * Date para que la fecha que ve el usuario sea la que viaja (toISOString la correria por la zona horaria).
 */
export function formatoFechaApi(fecha: Date | null | undefined): string | null {
  if (!fecha) {
    return null;
  }
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${fecha.getFullYear()}-${mes}-${dia}`;
}

/** Convierte YYYY-MM-DD en un Date LOCAL (new Date('2026-11-19') daria el dia anterior en Colombia). */
export function fechaDesdeApi(texto: string | null | undefined): Date | null {
  if (!texto) {
    return null;
  }
  const [anio, mes, dia] = texto.substring(0, 10).split('-').map(Number);
  return new Date(anio, mes - 1, dia);
}

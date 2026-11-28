// Formatos de los reportes imprimibles. Funciones PURAS, sin dependencias del navegador ni de Angular, para poder
// probar los reportes en Node. Usan el Intl nativo con es-CO (la app no registra un LOCALE_ID global).

const FORMATO_IMPORTE = new Intl.NumberFormat('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const FORMATO_FECHA_HORA = new Intl.DateTimeFormat('es-CO', {
  day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false
});

/** 1234567.5 -> "1.234.567,50". Sin valor, o en cero, devuelve texto vacio si `vacioEnCero` (para columnas de debito/credito). */
export function importe(valor: unknown, vacioEnCero = false): string {
  const n = Number(valor ?? 0);
  if (!Number.isFinite(n) || (vacioEnCero && n === 0)) {
    return '';
  }
  return FORMATO_IMPORTE.format(n);
}

/**
 * Las fechas sin hora ("2026-11-30") se leen por partes: new Date("2026-11-30") es medianoche UTC y en Colombia
 * caeria el dia anterior. Devuelve dd/mm/aaaa.
 */
export function fechaCorta(iso?: string | null): string {
  if (!iso) {
    return '';
  }
  const [anio, mes, dia] = iso.substring(0, 10).split('-');
  return `${dia}/${mes}/${anio}`;
}

/** dd/mm/aaaa HH:mm (24 horas). Acepta un Date o un texto ISO con hora. */
export function fechaHora(valor?: string | Date | null): string {
  if (!valor) {
    return '';
  }
  const fecha = valor instanceof Date ? valor : new Date(valor);
  return FORMATO_FECHA_HORA.format(fecha).replace(',', '');
}

/** 202611 -> "2026-11". */
export function periodo(idPeriodo: number): string {
  const texto = String(idPeriodo);
  return `${texto.substring(0, 4)}-${texto.substring(4)}`;
}

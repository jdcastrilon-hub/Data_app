/**
 * Importes en pesos (###.###.###,00). Usa el Intl nativo con es-CO, sin depender de un LOCALE_ID global
 * (la app no registra ninguno; por defecto los pipes caen en formato en-US).
 */

/** Redondea a dos decimales (evita 0.1 + 0.2 = 0.30000000000000004). */
export function redondear2(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}

/** 1234567.5 -> "1.234.567,50". Sin valor devuelve texto vacio. */
export function formatearImporte(valor: number | null | undefined): string {
  if (valor == null || !Number.isFinite(valor)) {
    return '';
  }
  return valor.toLocaleString('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/**
 * Lee lo que escribe (o pega) el usuario y lo devuelve como numero. Acepta "1234,5", "1234.5", "1.234,50",
 * "1,234.50" y "1.234.567". Un solo punto seguido de 1 o 2 digitos es decimal ("1.5"); con 3 digitos son
 * miles ("1.234"), que es lo normal en Colombia. Devuelve null si no hay numero.
 */
export function leerImporte(texto: string | null | undefined): number | null {
  const t = (texto ?? '').replace(/\s/g, '');
  if (!t || !/\d/.test(t)) {
    return null;
  }
  const ultimaComa = t.lastIndexOf(',');
  const ultimoPunto = t.lastIndexOf('.');
  const comas = (t.match(/,/g) ?? []).length;
  const puntos = (t.match(/\./g) ?? []).length;

  let separadorDecimal: string | null = null;
  if (ultimaComa >= 0 && ultimoPunto >= 0) {
    separadorDecimal = ultimaComa > ultimoPunto ? ',' : '.';
  } else if (comas === 1) {
    separadorDecimal = ',';
  } else if (puntos === 1 && t.length - ultimoPunto - 1 <= 2) {
    separadorDecimal = '.';
  }

  let limpio = '';
  if (separadorDecimal) {
    const posicion = t.lastIndexOf(separadorDecimal);
    const entera = t.substring(0, posicion).replace(/[.,]/g, '');
    const decimal = t.substring(posicion + 1).replace(/[.,]/g, '');
    limpio = `${entera || '0'}.${decimal}`;
  } else {
    limpio = t.replace(/[.,]/g, '');
  }
  const numero = Number(limpio);
  return Number.isFinite(numero) ? numero : null;
}

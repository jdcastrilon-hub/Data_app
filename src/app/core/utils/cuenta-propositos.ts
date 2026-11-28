import { CuentaContableCombo } from '../interfaces/Contabilidad/CuentaContableCombo';

/**
 * Propositos de los selectores de cuenta contable.
 *
 * Cada campo del sistema que pide una cuenta declara PARA QUE la quiere (`proposito`), y el selector solo
 * sugiere las cuentas que tienen sentido ahi (caja -> cajas, IVA -> impuestos, ...). El usuario siempre puede
 * salirse de lo sugerido con "Todo el plan". Los filtros se apoyan en datos del plan (tipo de cuenta y
 * auxiliar), no en codigos, para que sigan funcionando con un plan distinto al de la plantilla.
 *
 * Para un campo nuevo: usar uno de estos propositos o agregar uno aqui. Nada mas.
 */
export type PropositoCuenta =
  | 'TODAS' | 'CAJA' | 'BANCO' | 'MEDIO_PAGO' | 'IMPUESTO' | 'INVENTARIO' | 'INGRESO' | 'COSTO'
  | 'GASTO' | 'GASTO_O_COSTO' | 'INGRESO_O_GASTO' | 'PATRIMONIO' | 'CLIENTES' | 'PROVEEDORES';

// imputables: cuentas que reciben movimiento (lo normal); agrupadoras: cuentas de titulo (para elegir un padre)
export type AlcanceCuenta = 'imputables' | 'agrupadoras' | 'todas';

export interface PropositoInfo {
  etiqueta: string;               // texto corto para "Sugeridas: ..."
  coincide: (c: CuentaContableCombo) => boolean;
}

export const PROPOSITOS: Record<PropositoCuenta, PropositoInfo> = {
  TODAS: { etiqueta: 'todas las cuentas', coincide: () => true },
  CAJA: { etiqueta: 'cajas', coincide: c => !!c.esDisponible && !c.esConciliable },
  BANCO: { etiqueta: 'bancos', coincide: c => !!c.esDisponible && !!c.esConciliable },
  MEDIO_PAGO: { etiqueta: 'caja, bancos y cuentas por cobrar', coincide: c => !!c.esDisponible || c.tipoAuxiliar === 'DEUDORES' },
  IMPUESTO: { etiqueta: 'impuestos', coincide: c => c.tipoAuxiliar === 'IMPUESTOS' },
  INVENTARIO: { etiqueta: 'inventario', coincide: c => c.tipo === 'INVENTARIO' },
  INGRESO: { etiqueta: 'ingresos', coincide: c => c.tipo === 'INGRESO' },
  COSTO: { etiqueta: 'costo de ventas', coincide: c => c.tipo === 'COSTO' },
  GASTO: { etiqueta: 'gastos', coincide: c => c.tipo === 'GASTO' },
  GASTO_O_COSTO: { etiqueta: 'gastos y costos', coincide: c => c.tipo === 'GASTO' || c.tipo === 'COSTO' },
  INGRESO_O_GASTO: { etiqueta: 'ingresos y gastos', coincide: c => c.tipo === 'INGRESO' || c.tipo === 'GASTO' },
  PATRIMONIO: { etiqueta: 'patrimonio', coincide: c => c.tipo === 'PATRIMONIO' },
  CLIENTES: { etiqueta: 'cuentas por cobrar', coincide: c => c.tipoAuxiliar === 'DEUDORES' },
  PROVEEDORES: { etiqueta: 'cuentas por pagar', coincide: c => c.tipoAuxiliar === 'ACREEDORES' },
};

export const ETIQUETA_TIPO_CUENTA: Record<string, string> = {
  ACTIVO: 'Activo', INVENTARIO: 'Inventario', ACTIVO_FIJO: 'Activo fijo', PASIVO: 'Pasivo', PATRIMONIO: 'Patrimonio',
  INGRESO: 'Ingreso', GASTO: 'Gasto', COSTO: 'Costo', ORDEN: 'Cuentas de orden', NOCONTABLE: 'No contable',
};

/** Una cuenta se puede ELEGIR segun el alcance del campo (las demas solo sirven para ubicarse en el arbol). */
export function esElegible(c: CuentaContableCombo, alcance: AlcanceCuenta): boolean {
  return alcance === 'todas' || (alcance === 'imputables' ? c.imputable : !c.imputable);
}

/** Minusculas y sin tildes, para buscar "mercancia" y encontrar "Mercancías". */
export function normalizar(texto: string): string {
  return (texto ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

/** Busca por codigo (prefijo) o por palabras sueltas del nombre, en cualquier orden: "iva gen" encuentra "IVA generado". */
export function coincideTexto(c: CuentaContableCombo, texto: string): boolean {
  const q = normalizar(texto);
  if (!q) {
    return true;
  }
  const codigo = normalizar(c.codigo);
  if (codigo.startsWith(q)) {
    return true;
  }
  const todo = codigo + ' ' + normalizar(c.nombre);
  return q.split(/\s+/).every(palabra => todo.includes(palabra));
}

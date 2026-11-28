// El cierre de turno ya resuelto para imprimir su tirilla (GET /comercial/cierreturno/impresion).
export interface CierreImpresion {
  idTrans: number;
  idTurno: number;
  // Orden de apertura entre los turnos de su caja en ese dia
  numeroTurno: number;
  idSucursal: number;
  nomCaja: string;
  cajero: string;
  usuario: string;
  cerradoPor?: string | null;
  // Hora local (America/Bogota)
  fechaApertura: string;
  fechaCierre: string;
  observacion?: string | null;
  facturas: number;
  vendido: number;
  medios: { medio: string; importe: number }[];
  baseApertura: number;
  efectivoVentas: number;
  // Ingresos menos gastos de caja en efectivo (ya con su signo)
  movimientosCaja: number;
  // Detalle de ese neto: un renglon por movimiento (ingreso positivo, gasto negativo)
  movimientos: { concepto: string; importe: number; observacion?: string | null }[];
  efectivoSistema: number;
  // Arqueo ciego; null en cierres anteriores al arqueo
  efectivoContado?: number | null;
  // Positivo = sobrante, negativo = faltante
  descuadre: number;
  // Informativas: no se restan del efectivo
  devolucionesValor: number;
  devolucionesCantidad: number;
}

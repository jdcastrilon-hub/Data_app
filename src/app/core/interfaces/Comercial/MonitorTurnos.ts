// Reporte de turnos (Monitor de Ventas): una tarjeta por turno de caja.
// Los nombres siguen los alias camelCase de schema_monitor.py (MonitorTurnos).

export interface TurnoMedioPago {
  medio: string;
  importe: number;
}

export interface TurnoTablero {
  idTurno: number;
  idCaja: number;
  nomCaja: string;
  idSucursal: number;
  nomSucursal: string;
  // Orden de apertura entre los turnos de su caja en ese dia (Turno 1, Turno 2...)
  numeroTurno: number;
  cajero: string;
  fecDoc: string;
  fechaApertura: string;
  fechaCierre: string | null;
  abierto: boolean;
  // Turno de un dia anterior que sigue abierto: no suma en los indicadores del dia
  diaAnterior: boolean;
  facturas: number;
  vendido: number;
  medios: TurnoMedioPago[];
  baseApertura: number;
  efectivoVentas: number;
  // Ingresos menos gastos de caja pagados en efectivo (ya con su signo)
  movimientosCaja: number;
  totalFinal: number;
  // Informativas: no se restan del total final
  devolucionesValor: number;
  devolucionesCantidad: number;
  descuadre: number | null;
}

export interface TurnoOpcion {
  idTurno: number;
  nomCaja: string;
  idSucursal: number;
  numeroTurno: number;
  cajero: string;
  fecDoc: string;
  fechaApertura: string;
  diaAnterior: boolean;
}

export interface TurnosKpis {
  vendidoHoy: number;
  facturas: number;
  ultimaVenta: string | null;
  turnosAbiertos: number;
  turnosCerrados: number;
  anterioresSinCerrar: number;
}

export interface MonitorTurnos {
  hoy: string;
  generadoEn: string;
  kpis: TurnosKpis;
  turnos: TurnoTablero[];
  opciones: TurnoOpcion[];
}

// Grupo de tarjetas de una sucursal (el tablero las agrupa por sucursal)
export interface GrupoSucursalTurnos {
  idSucursal: number;
  nomSucursal: string;
  facturas: number;
  vendido: number;
  turnos: TurnoTablero[];
}

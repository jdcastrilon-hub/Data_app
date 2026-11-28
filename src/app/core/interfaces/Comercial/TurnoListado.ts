import { PageResponse } from '../../models/core/PageResponse';
import { VentaListView } from './VentaListView';

// Turno abierto al que se limita el listado de ventas POS (GET /comercial/ventas/pagination)
export interface TurnoListado {
  idTurno: number;
  nomCaja: string;
  fecDoc: string | null;
  enCierre?: boolean;
}

export type PageResponseVentas = PageResponse<VentaListView> & { turnoAbierto?: TurnoListado | null };

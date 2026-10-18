import { ResumenCierreLinea } from './ResumenCierreLinea';

export interface ResumenCierre {
    idTurno: number;
    impBase: number;
    nomCaja: string;
    // Arqueo ciego: sin arqueo registrado el backend no devuelve lineas ni valores del sistema.
    arqueoRegistrado: boolean;
    impArqueo: number | null;
    efectivoSistema: number | null;
    diferenciaArqueo: number | null;
    lineas: ResumenCierreLinea[];
}

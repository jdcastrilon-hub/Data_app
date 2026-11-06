export class ResolucionListView {
    idResolucion!: number;
    idSucursal!: number | null;
    clase!: string;
    prefijo!: string;
    nroResolucion!: string | null;
    vigenciaHasta!: string | null;
    rangoDesde!: number | null;
    rangoHasta!: number | null;
    siguienteNumero!: number;
    restantes!: number | null;
    idExterno!: string | null;
    activo!: boolean;
    sucursal!: { nomSucursal: string } | null;
}

export class TipoComprobanteView {
    id!: number;
    codigo?: string | null;
    nombre?: string | null;
    origen?: string | null;
    permiteManual?: boolean | null;
    activo!: boolean;
    fechaMod?: Date;
}

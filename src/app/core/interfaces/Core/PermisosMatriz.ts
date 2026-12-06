export class ModuloCombo {
    idModulo!: number;
    nombre!: string;
}

export class RolCombo {
    idRol!: number;
    nombre!: string;
}

export class AccionMatriz {
    idMenuPermiso!: number;
    codigo!: string;
    nombre!: string;
    otorgado!: boolean;
}

export class FormularioMatriz {
    idMenu!: number;
    nombre!: string;
    // Carpetas del menu que lo contienen (sin el modulo)
    ubicacion?: string | null;
    acciones!: AccionMatriz[];
}

export class ModuloEmpresa {
    idModulo!: number;
    codigo!: string;
    nombre!: string;
    activo!: boolean;
}

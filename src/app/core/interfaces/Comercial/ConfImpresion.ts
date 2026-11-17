// Configuracion de impresion de la tirilla por empresa (seccion «Impresion» de facturacion electronica).
export interface ConfImpresion {
    usarLogo: boolean;
    anchoPapel: 58 | 80;
    textoPie: string;
    mostrarRegimen: boolean;
    mostrarCiiu: boolean;
    // Solo lectura: si la empresa ya cargo su logo (se sube en Administracion > Mi empresa).
    tieneLogo?: boolean;
}

// Logo como data URL (lo que pide pdfMake); la huella sirve para saber si la copia en cache sigue vigente.
export interface LogoEmpresa {
    dataUrl: string;
    huella: string;
    ancho: number;
    alto: number;
}

export interface EmisorSucursal {
    idSucursal: number;
    nombre: string;
    direccion?: string | null;
    telefono?: string | null;
    ciudad?: string | null;
    departamento?: string | null;
}

// Todo lo que hace falta para armar la tirilla/carta ademas de la venta (lo entrega
// GET /comercial/confimpresion/datos-impresion).
export interface DatosImpresion {
    razonSocial: string;
    nombreComercial: string;
    nit: string;
    correo?: string | null;
    regimenFiscal?: string | null;   // solo si la empresa decidio mostrarlo
    codigoCiiu?: string | null;      // solo si la empresa decidio mostrarlo
    sucursales: EmisorSucursal[];
    anchoPapel: 58 | 80;
    textoPie: string;
    logo?: LogoEmpresa | null;       // solo si esta activado y cargado
    proveedor?: { nombre: string; razonSocial?: string | null; nit?: string | null } | null;
    software: { nombre: string; nit?: string | null };
}

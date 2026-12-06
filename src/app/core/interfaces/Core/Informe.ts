/** Permisos de informes de los monitores (Administracion > Informes y Modulos). */

export interface AccionInforme {
  idAccion: number;
  codigo: string;
  nombre: string;
  // true = cambia datos: se resalta y "Marcar consultas" no la incluye
  modifica: boolean;
  otorgado: boolean;
  // Solo en la vista por usuario: si la plantilla de su rol la tiene
  enPlantilla?: boolean | null;
}

export interface InformeArbol {
  idReporte: number;
  codigo: string;
  nombre: string;
  // Apagado para la empresa (solo le llega al superadministrador)
  apagado: boolean;
  acciones: AccionInforme[];
}

export interface MonitorArbol {
  codigo: string;
  nombre: string;
  idModulo: number;
  moduloActivo: boolean;
  // false = el rol no puede entrar a este monitor (pestana Permisos)
  accesoRol: boolean;
  informes: InformeArbol[];
}

export interface RolInformes {
  idRol: number;
  nombre: string;
  usuarios: number;
  puedeEditarPlantilla: boolean;
}

export interface UsuarioDeRol {
  idUsuario: number;
  usuario: string;
  nombre: string;
}

export interface PlantillaRol {
  idRol: number;
  nombre: string;
  puedeEditar: boolean;
  monitores: MonitorArbol[];
  usuarios: UsuarioDeRol[];
}

export type EstadoInformesUsuario = 'SIN_INFORMES' | 'IGUAL_AL_ROL' | 'CON_AJUSTES';

export interface UsuarioInformes {
  idUsuario: number;
  usuario: string;
  nombre: string;
  idRol?: number | null;
  nomRol?: string | null;
  estado: EstadoInformesUsuario;
}

export interface PermisosInformesUsuario {
  idUsuario: number;
  usuario: string;
  nombre: string;
  idRol?: number | null;
  nomRol?: string | null;
  monitores: MonitorArbol[];
}

// Se envia solo la diferencia: lo que la pantalla no muestra no se puede borrar
export interface CambioPermisos {
  agregar: number[];
  quitar: number[];
}

export interface CambioPlantilla extends CambioPermisos {
  aplicarA: number[];
}

export interface InformeEmpresa {
  idReporte: number;
  codigo: string;
  nombre: string;
  idModulo: number;
  activo: boolean;
}

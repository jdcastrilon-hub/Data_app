// Correo de la empresa (Administracion > Mi empresa). Sincronizado con los alias camelCase de schema_correo.py.
// Spec: docs/tecnica/specs/core/notificaciones.md

export type SeguridadCorreo = 'SSL' | 'STARTTLS';
export type OrigenCorreo = 'CENTRAL' | 'PROPIO';

/** Lo que devuelve el servidor. La clave NUNCA llega: solo si ya hay una guardada (tieneClave). */
export interface CorreoEmpresa {
  usarPropio: boolean;
  nombreVisible: string | null;
  correoRespuesta: string | null;
  copiaOculta: string | null;
  host: string | null;
  puerto: number | null;
  seguridad: SeguridadCorreo | null;
  usuario: string | null;
  remitente: string | null;
  tieneClave: boolean;
  verificadoEn: string | null;
  ultimoError: string | null;
  // Para mostrar de donde saldra el correo y los valores por defecto
  nombreEmpresa: string;
  correoEmpresa: string;
  estandarConfigurado: boolean;
  remitenteEstandar: string | null;
}

/** Lo que se envia al guardar. `clave` vacia = conservar la guardada. */
export interface CorreoEmpresaGuardar {
  usarPropio: boolean;
  nombreVisible: string | null;
  correoRespuesta: string | null;
  copiaOculta: string | null;
  host: string | null;
  puerto: number | null;
  seguridad: SeguridadCorreo | null;
  usuario: string | null;
  clave: string | null;
  remitente: string | null;
}

/** Resultado de «Probar correo». Un fallo de envio llega como ok=false con el motivo, no como error HTTP. */
export interface ResultadoPruebaCorreo {
  ok: boolean;
  origen: OrigenCorreo | null;
  remitente: string | null;
  destino: string;
  mensaje: string;
  verificadoEn: string | null;
}

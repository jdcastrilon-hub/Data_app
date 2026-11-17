// Semaforo de vencimiento de un lote (venta directa / POS).
//
//   verde    : vence en MAS de diasAmarillo dias
//   amarillo : vence en diasAmarillo dias o menos (y mas de diasRojo)
//   rojo     : vence en diasRojo dias o menos
//   vencido  : la fecha de vencimiento ya paso (la venta se bloquea)
//
// Los dias y los colores los define cada empresa (m_conflotes, pestana "Lotes" de la
// Configuracion Comercial). La etiqueta de texto acompana siempre al color: el color solo
// no basta (pantallas malas, daltonismo).

export interface ConfLotes {
  loteModo: 'manual' | 'sugerido';
  diasAmarillo: number;
  diasRojo: number;
  colorVerde: string;
  colorAmarillo: string;
  colorRojo: string;
  colorVencido: string;
}

export const CONF_LOTES_POR_DEFECTO: ConfLotes = {
  loteModo: 'manual',
  diasAmarillo: 30,
  diasRojo: 3,
  colorVerde: '#2E7D32',
  colorAmarillo: '#F9A825',
  colorRojo: '#C62828',
  colorVencido: '#6A1B9A'
};

export type NivelLote = 'verde' | 'amarillo' | 'rojo' | 'vencido';

export interface SemaforoLote {
  nivel: NivelLote;
  color: string;
  etiqueta: string;
  dias: number;
}

export function calcularSemaforoLote(dias: number | null | undefined, conf: ConfLotes | null | undefined): SemaforoLote | null {
  if (dias === null || dias === undefined || !conf) {
    return null;
  }
  if (dias < 0) {
    return { nivel: 'vencido', color: conf.colorVencido, etiqueta: 'VENCIDO', dias };
  }
  const etiqueta = dias === 0 ? 'Vence hoy' : dias === 1 ? 'Vence mañana' : `Vence en ${dias} días`;
  if (dias <= conf.diasRojo) {
    return { nivel: 'rojo', color: conf.colorRojo, etiqueta, dias };
  }
  if (dias <= conf.diasAmarillo) {
    return { nivel: 'amarillo', color: conf.colorAmarillo, etiqueta, dias };
  }
  return { nivel: 'verde', color: conf.colorVerde, etiqueta, dias };
}

// Fondo suave para pintar la celda: el color del semaforo con transparencia (#RRGGBBAA),
// asi el texto sigue leyendose igual en tema claro y oscuro.
export function fondoSemaforo(color: string | null | undefined, alfa: string = '33'): string | null {
  return color ? color + alfa : null;
}

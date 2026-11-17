// Calculo del pago mixto cuando el cliente entrega mas de lo que cuesta la factura.
//
// Ejemplo: factura de 40, el cliente da 50 en efectivo y 10 por transferencia.
// Se recibieron 60, el vuelto es 20 y sale del efectivo (en caja quedan 30 de
// efectivo y 10 de transferencia = 40, el total de la factura).
//
// Regla: el vuelto solo puede salir del efectivo - el cambio nunca se devuelve
// por transferencia o tarjeta. Si el exceso es mayor que el efectivo recibido,
// el pago no es valido.
//
// Lo que se guarda en td_facturas_mediopago son las lineas NETAS (ya sin el
// vuelto), para que la suma siga cuadrando con imp_total y el dinero que entra
// a caja/banco sea el real. Lo recibido y el vuelto quedan en imp_ingreso /
// imp_vuelto de la cabecera.

export interface LineaPagoCalculo {
  idMediopago: number;
  tipo: string;
  valor: number;
}

export interface ResultadoPagoMixto {
  /** Suma de lo que entrego el cliente (todas las lineas). */
  ingresado: number;
  /** Cuanto falta para cubrir el total (0 si ya se cubre). */
  faltante: number;
  /** Exceso sobre el total = vuelto a devolver. */
  vuelto: number;
  /** Efectivo recibido (de donde puede salir el vuelto). */
  efectivo: number;
  /** El total esta cubierto (ingresado >= total). */
  cubreTotal: boolean;
  /** El vuelto cabe dentro del efectivo recibido. */
  vueltoDeEfectivo: boolean;
  /** Se puede guardar: cubre el total y el vuelto sale del efectivo. */
  valido: boolean;
  /** Lineas a guardar: el vuelto ya descontado del efectivo, sin lineas en 0. */
  detallesNetos: { idMediopago: number; importe: number }[];
}

export function esMedioEfectivo(tipo: string | null | undefined): boolean {
  return (tipo ?? '').trim().toLowerCase() === 'efectivo';
}

function redondear2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function calcularPagoMixto(lineas: LineaPagoCalculo[], total: number): ResultadoPagoMixto {
  const activas = lineas.filter(l => (l.valor || 0) > 0);
  const ingresado = redondear2(activas.reduce((acc, l) => acc + l.valor, 0));
  const efectivo = redondear2(activas.filter(l => esMedioEfectivo(l.tipo)).reduce((acc, l) => acc + l.valor, 0));

  const diferencia = redondear2(total - ingresado);
  const faltante = diferencia > 0.01 ? diferencia : 0;
  const vuelto = diferencia < -0.01 ? redondear2(-diferencia) : 0;

  const cubreTotal = faltante === 0;
  const vueltoDeEfectivo = vuelto <= efectivo + 0.001;
  const valido = cubreTotal && vueltoDeEfectivo;

  // El vuelto se descuenta de las lineas de efectivo, en orden.
  let porDescontar = vuelto;
  const detallesNetos = activas
    .map(l => {
      let importe = l.valor;
      if (porDescontar > 0 && esMedioEfectivo(l.tipo)) {
        const descuento = Math.min(porDescontar, importe);
        importe = redondear2(importe - descuento);
        porDescontar = redondear2(porDescontar - descuento);
      }
      return { idMediopago: l.idMediopago, importe };
    })
    .filter(d => d.importe > 0);

  return { ingresado, faltante, vuelto, efectivo, cubreTotal, vueltoDeEfectivo, valido, detallesNetos };
}

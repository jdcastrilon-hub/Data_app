// Calculo de una linea de venta cuando los precios de la lista incluyen IVA
// (m_confcomercial.precio_incluye_iva = true).
//
// La venta recibe el precio NETO de la lista (ventadisponiblexbodega lo desglosa
// con 4 decimales), pero el valor comercial es el precio CON IVA. Calcular
// neto * cantidad y luego IVA sobre ese neto ya redondeado deja desvios de
// $0,01 en el total (doble redondeo). Aqui se parte del precio con IVA y las
// partes se obtienen por resta, asi neto - descuento + IVA == total siempre.
//
// Con listas netas (precio_incluye_iva = false) no se usa: cada formulario
// conserva su calculo de siempre.

export interface LineaVenta {
  precioConIva: number;
  neto: number;       // antes de descuento (se guarda en imp_neto)
  impDcto: number;    // descuento sin IVA
  iva: number;
  total: number;      // con IVA, ya descontado
}

export function redondear2(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}

// Precio con IVA de la lista a partir del neto que entrega la funcion de precio.
// El neto trae 4 decimales y la lista guarda 2, asi que al redondear a 2 se
// recupera exactamente el precio original de la lista.
export function precioConIvaDesdeNeto(precioNeto: number, porcIva: number): number {
  return redondear2((precioNeto || 0) * (1 + (porcIva || 0) / 100));
}

export function calcularLineaConIva(precioNeto: number, cantidad: number, porcDcto: number, porcIva: number): LineaVenta {
  const factor = 1 + (porcIva || 0) / 100;
  const precioConIva = precioConIvaDesdeNeto(precioNeto, porcIva);

  const bruto = redondear2(precioConIva * (cantidad || 0));
  const dctoConIva = redondear2(bruto * ((porcDcto || 0) / 100));
  const total = redondear2(bruto - dctoConIva);

  const base = redondear2(total / factor);   // neto despues de descuento
  const iva = redondear2(total - base);      // por resta: nunca descuadra
  const neto = redondear2(bruto / factor);   // neto antes de descuento
  const impDcto = redondear2(neto - base);

  return { precioConIva, neto, impDcto, iva, total };
}

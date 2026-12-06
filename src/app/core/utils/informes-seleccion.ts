import { AccionInforme, CambioPermisos, InformeArbol, MonitorArbol } from '../interfaces/Core/Informe';

/**
 * Reglas de la seleccion de informes en pantalla. Funciones puras: reciben la
 * seleccion (ids de accion marcados) y devuelven una nueva.
 */

export const ACCION_VER = 'VER';

export type MarcaPlantilla = 'agregado' | 'quitado' | null;

export function informesDe(monitores: MonitorArbol[]): InformeArbol[] {
  return monitores.flatMap(monitor => monitor.informes);
}

export function seleccionInicial(monitores: MonitorArbol[]): Set<number> {
  return new Set(informesDe(monitores).flatMap(informe => informe.acciones)
    .filter(accion => accion.otorgado).map(accion => accion.idAccion));
}

export function verDe(informe: InformeArbol): AccionInforme | undefined {
  return informe.acciones.find(accion => accion.codigo === ACCION_VER);
}

export function tieneVer(informe: InformeArbol, seleccion: ReadonlySet<number>): boolean {
  const ver = verDe(informe);
  return !!ver && seleccion.has(ver.idAccion);
}

/** Las acciones se habilitan con "Ver". Una ya marcada siempre se puede desmarcar. */
export function accionHabilitada(informe: InformeArbol, accion: AccionInforme,
                                 seleccion: ReadonlySet<number>): boolean {
  return accion.codigo === ACCION_VER || tieneVer(informe, seleccion) || seleccion.has(accion.idAccion);
}

/** Quitar "Ver" quita todas las acciones del informe. */
export function alternarAccion(informe: InformeArbol, accion: AccionInforme, marcado: boolean,
                               seleccion: ReadonlySet<number>): Set<number> {
  const nueva = new Set(seleccion);
  if (marcado) {
    nueva.add(accion.idAccion);
  } else if (accion.codigo === ACCION_VER) {
    informe.acciones.forEach(a => nueva.delete(a.idAccion));
  } else {
    nueva.delete(accion.idAccion);
  }
  return nueva;
}

/** Marca los informes del monitor y sus consultas; lo que modifica datos se marca una por una. */
export function marcarConsultas(monitor: MonitorArbol, seleccion: ReadonlySet<number>): Set<number> {
  const nueva = new Set(seleccion);
  monitor.informes.filter(informe => !!verDe(informe)).forEach(informe =>
    informe.acciones.filter(accion => !accion.modifica).forEach(accion => nueva.add(accion.idAccion)));
  return nueva;
}

export function informesMarcados(monitor: MonitorArbol, seleccion: ReadonlySet<number>): number {
  return monitor.informes.filter(informe => tieneVer(informe, seleccion)).length;
}

export function diferencia(original: ReadonlySet<number>, actual: ReadonlySet<number>): CambioPermisos {
  return {
    agregar: [...actual].filter(id => !original.has(id)),
    quitar: [...original].filter(id => !actual.has(id))
  };
}

export function hayDiferencia(original: ReadonlySet<number>, actual: ReadonlySet<number>): boolean {
  const cambio = diferencia(original, actual);
  return cambio.agregar.length > 0 || cambio.quitar.length > 0;
}

/** "Inventario: ver, kardex" por cada informe que tenga alguno de esos ids. */
export function describirCambios(monitores: MonitorArbol[], ids: number[]): string[] {
  const buscados = new Set(ids);
  return informesDe(monitores).flatMap(informe => {
    const nombres = informe.acciones.filter(a => buscados.has(a.idAccion)).map(a => a.nombre.toLowerCase())
      // "Excel" es un nombre propio
      .map(nombre => nombre === 'excel' ? 'Excel' : nombre);
    return nombres.length ? [`${informe.nombre}: ${nombres.join(', ')}`] : [];
  });
}

export function marcaDePlantilla(accion: AccionInforme, seleccion: ReadonlySet<number>): MarcaPlantilla {
  if (accion.enPlantilla === null || accion.enPlantilla === undefined) {
    return null;
  }
  const marcada = seleccion.has(accion.idAccion);
  if (marcada && !accion.enPlantilla) {
    return 'agregado';
  }
  return !marcada && accion.enPlantilla ? 'quitado' : null;
}

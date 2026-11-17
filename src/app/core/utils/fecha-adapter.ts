import { Injectable } from '@angular/core';
import { MatDateFormats, NativeDateAdapter } from '@angular/material/core';
import { formatearFechaDmy, parsearFechaDmy } from './fecha-dmy';

/** Clave del formato de entrada del selector de fecha (ver FECHA_FORMATS). */
export const FORMATO_FECHA_DMY = 'DD/MM/YYYY';

export const FECHA_FORMATS: MatDateFormats = {
  parse: { dateInput: FORMATO_FECHA_DMY },
  display: {
    dateInput: FORMATO_FECHA_DMY,
    monthYearLabel: { year: 'numeric', month: 'short' },
    dateA11yLabel: { year: 'numeric', month: 'long', day: 'numeric' },
    monthYearA11yLabel: { year: 'numeric', month: 'long' },
  },
};

// NativeDateAdapter muestra la fecha segun el locale, pero al ESCRIBIR una fecha
// la interpreta siempre como MM/DD/AAAA (Date.parse de JS, formato de EE.UU.):
// "05/11/2026" quedaba como 11 de mayo. Este adaptador muestra y lee DD/MM/AAAA.
@Injectable()
export class FechaAdapter extends NativeDateAdapter {

  override parse(valor: unknown): Date | null {
    if (valor === null || valor === undefined || valor === '') return null;
    if (typeof valor === 'number') return new Date(valor);
    if (valor instanceof Date) return valor;
    if (typeof valor !== 'string') return this.invalid();

    // Fecha invalida => el campo marca error de formato en vez de adivinar.
    return parsearFechaDmy(valor) ?? this.invalid();
  }

  override format(fecha: Date, formato: unknown): string {
    if (formato === FORMATO_FECHA_DMY) {
      return this.isValid(fecha) ? formatearFechaDmy(fecha) : '';
    }
    // Etiquetas del calendario (mes y anio, accesibilidad): las resuelve Intl con el locale.
    return super.format(fecha, formato as object);
  }
}

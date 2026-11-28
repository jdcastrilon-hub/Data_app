import { Directive, ElementRef, HostListener, forwardRef } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { formatearImporte, leerImporte, redondear2 } from './importe';

/**
 * Campo de importe con separador de miles: al salir del campo muestra 1.234.567,50 y mientras se edita
 * muestra el numero sin puntos de miles (1234567,5). El valor del FormControl es siempre un number (o null),
 * con dos decimales. Uso:
 *
 *   <input matInput importe formControlName="debito" placeholder="0,00">
 */
@Directive({
  selector: 'input[importe]',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => ImporteInputDirective), multi: true }]
})
export class ImporteInputDirective implements ControlValueAccessor {

  private valor: number | null = null;
  private enFoco = false;

  private onChange: (valor: number | null) => void = () => { };
  private onTouched: () => void = () => { };

  constructor(private el: ElementRef<HTMLInputElement>) {
    el.nativeElement.setAttribute('inputmode', 'decimal');
    el.nativeElement.setAttribute('autocomplete', 'off');
  }

  // --- ControlValueAccessor ---
  writeValue(valor: number | null): void {
    this.valor = valor == null || (valor as unknown) === '' ? null : Number(valor);
    this.pintar();
  }

  registerOnChange(fn: (valor: number | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(deshabilitado: boolean): void {
    this.el.nativeElement.disabled = deshabilitado;
  }

  // --- eventos del campo ---
  @HostListener('input', ['$event.target.value'])
  alEscribir(texto: string): void {
    // Solo digitos y separadores: lo demas se descarta al instante
    const limpio = texto.replace(/[^\d.,]/g, '');
    if (limpio !== texto) {
      this.el.nativeElement.value = limpio;
    }
    this.valor = leerImporte(limpio);
    this.onChange(this.valor == null ? null : redondear2(this.valor));
  }

  @HostListener('focus')
  alEntrar(): void {
    this.enFoco = true;
    this.pintar();
    // Se selecciona todo para sobrescribir de una
    setTimeout(() => this.el.nativeElement.select());
  }

  @HostListener('blur')
  alSalir(): void {
    this.enFoco = false;
    if (this.valor != null) {
      this.valor = redondear2(this.valor);
      this.onChange(this.valor);
    }
    this.pintar();
    this.onTouched();
  }

  private pintar(): void {
    const campo = this.el.nativeElement;
    if (this.valor == null) {
      campo.value = '';
    } else if (this.enFoco) {
      campo.value = String(this.valor).replace('.', ',');
    } else {
      campo.value = formatearImporte(this.valor);
    }
  }
}

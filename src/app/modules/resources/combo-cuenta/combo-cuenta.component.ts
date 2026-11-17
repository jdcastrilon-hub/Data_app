import { Component, forwardRef, input, OnInit } from '@angular/core';
import { ControlValueAccessor, FormControl, NG_VALUE_ACCESSOR, ReactiveFormsModule } from '@angular/forms';
import { MatAutocompleteModule, MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { CuentaContableCombo } from 'src/app/core/interfaces/Contabilidad/CuentaContableCombo';
import { CuentaContableService } from 'src/app/core/services/Contabilidad/cuentascontables.service';

/**
 * Selector de cuenta contable (autocompletado con filtro local sobre codigo y nombre).
 * El valor del FormControl es el id de la cuenta (number) o null.
 *
 *  - tipo="imputables"   : solo cuentas que reciben movimiento (por defecto)
 *  - tipo="agrupadoras"  : solo cuentas de titulo (para elegir un padre)
 *  - tipo="todas"
 *  - excluirId           : oculta una cuenta (ej. la propia al elegir su padre)
 */
@Component({
  selector: 'combo-cuenta',
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatAutocompleteModule, MatIconModule, MatButtonModule],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => ComboCuentaComponent), multi: true }],
  templateUrl: './combo-cuenta.component.html',
  styleUrl: './combo-cuenta.component.scss'
})
export class ComboCuentaComponent implements ControlValueAccessor, OnInit {

  label = input<string>('Cuenta');
  tipo = input<'imputables' | 'agrupadoras' | 'todas'>('imputables');
  excluirId = input<number | undefined>(undefined);

  busqueda = new FormControl<string | CuentaContableCombo | null>(null);
  opciones: CuentaContableCombo[] = [];

  private todas: CuentaContableCombo[] = [];
  private valorId: number | null = null;
  private pendienteId: number | null = null;

  private onChange: (valor: number | null) => void = () => { };
  private onTouched: () => void = () => { };

  constructor(private service: CuentaContableService) { }

  ngOnInit(): void {
    this.service.listCombo(false).subscribe(data => {
      this.todas = data;
      this.resolverPendiente();
      this.filtrar('');
    });
    this.busqueda.valueChanges.subscribe(v => {
      if (typeof v === 'string') {
        this.filtrar(v);
      }
    });
  }

  private base(): CuentaContableCombo[] {
    const tipo = this.tipo();
    return this.todas.filter(c =>
      c.id !== this.excluirId() &&
      (tipo === 'todas' || (tipo === 'imputables' ? c.imputable : !c.imputable)));
  }

  private filtrar(texto: string): void {
    const t = texto.trim().toLowerCase();
    this.opciones = this.base()
      .filter(c => !t || c.codigo.toLowerCase().includes(t) || c.nombre.toLowerCase().includes(t))
      .slice(0, 50);
  }

  private resolverPendiente(): void {
    if (this.pendienteId == null) {
      return;
    }
    const cuenta = this.todas.find(c => c.id === this.pendienteId);
    if (cuenta) {
      this.busqueda.setValue(cuenta, { emitEvent: false });
      this.pendienteId = null;
    }
  }

  // --- ControlValueAccessor ---
  writeValue(id: number | null): void {
    this.valorId = id ?? null;
    this.pendienteId = this.valorId;
    if (this.valorId == null) {
      this.busqueda.setValue(null, { emitEvent: false });
    } else {
      this.resolverPendiente();
    }
  }

  registerOnChange(fn: (valor: number | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    if (isDisabled) {
      this.busqueda.disable({ emitEvent: false });
    } else {
      this.busqueda.enable({ emitEvent: false });
    }
  }

  // --- eventos de la vista ---
  mostrar(cuenta: CuentaContableCombo | string | null): string {
    return cuenta && typeof cuenta === 'object' ? `${cuenta.codigo} - ${cuenta.nombre}` : '';
  }

  alElegir(event: MatAutocompleteSelectedEvent): void {
    const cuenta: CuentaContableCombo = event.option.value;
    this.valorId = cuenta.id;
    this.onChange(cuenta.id);
  }

  limpiar(event: Event): void {
    event.stopPropagation();
    this.valorId = null;
    this.pendienteId = null;
    this.busqueda.setValue(null, { emitEvent: false });
    this.filtrar('');
    this.onChange(null);
  }

  // Si el usuario deja texto suelto sin elegir una opcion, se vuelve a la seleccion vigente.
  // El retardo evita pisar el clic sobre una opcion (el blur llega antes que el clic).
  alSalir(): void {
    setTimeout(() => {
      if (typeof this.busqueda.value === 'string') {
        const vigente = this.todas.find(c => c.id === this.valorId) ?? null;
        this.busqueda.setValue(vigente, { emitEvent: false });
        this.filtrar('');
      }
      this.onTouched();
    }, 200);
  }
}

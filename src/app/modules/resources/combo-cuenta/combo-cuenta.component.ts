import { Component, ElementRef, forwardRef, input, OnInit, ViewChild } from '@angular/core';
import { ControlValueAccessor, FormControl, NG_VALUE_ACCESSOR, ReactiveFormsModule } from '@angular/forms';
import { MatAutocompleteModule, MatAutocompleteSelectedEvent, MatAutocompleteTrigger } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { CuentaContableCombo } from 'src/app/core/interfaces/Contabilidad/CuentaContableCombo';
import { CuentaContableService } from 'src/app/core/services/Contabilidad/cuentascontables.service';
import {
  AlcanceCuenta, coincideTexto, esElegible, PROPOSITOS, PropositoCuenta
} from 'src/app/core/utils/cuenta-propositos';
import { DialogCuentaComponent, DialogCuentaData } from '../dialog-cuenta/dialog-cuenta.component';

// Opcion especial del autocompletar: abre el plan completo en la ventana de arbol
const VER_TODO = { id: -1, codigo: '', nombre: 'Buscar en todo el plan…' } as CuentaContableCombo;

/**
 * Selector de cuenta contable para CUALQUIER campo del sistema que pida una cuenta.
 * El valor del FormControl es el id de la cuenta (number) o null.
 *
 *   <combo-cuenta formControlName="idCuenta" label="Cuenta contable de la caja" proposito="CAJA"></combo-cuenta>
 *
 *  - proposito : para que se quiere la cuenta (ver `PROPOSITOS`). El autocompletar solo sugiere las cuentas
 *                que tienen sentido ahi; "Buscar en todo el plan…" o la lupa abren la ventana de arbol para salirse
 *                de lo sugerido. Sin proposito (por defecto 'TODAS') no hay filtro.
 *  - tipo      : alcance. 'imputables' (por defecto: cuentas que reciben movimiento), 'agrupadoras' (para elegir un
 *                padre) o 'todas'.
 *  - excluirId : oculta una cuenta y sus descendientes (la propia, al elegir su padre).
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
  proposito = input<PropositoCuenta>('TODAS');
  tipo = input<AlcanceCuenta>('imputables');
  excluirId = input<number | undefined>(undefined);
  /** Lista de cuentas ya cargada por quien lo usa. Sin ella, el selector la pide al servidor (uso normal).
   *  Sirve para una grilla con muchos selectores, que no debe repetir la misma llamada en cada fila. */
  cuentas = input<CuentaContableCombo[] | null>(null);
  /** Sin etiqueta flotante: el nombre del campo queda como texto de ayuda dentro del campo (para grillas,
   *  donde la etiqueta de cada fila ocupa espacio de mas). */
  sinEtiqueta = input<boolean>(false);

  readonly VER_TODO = VER_TODO;

  @ViewChild(MatAutocompleteTrigger) private disparador?: MatAutocompleteTrigger;
  @ViewChild('campo') private campo?: ElementRef<HTMLInputElement>;

  busqueda = new FormControl<string | CuentaContableCombo | null>(null);
  opciones: CuentaContableCombo[] = [];
  deshabilitado = false;

  private todas: CuentaContableCombo[] = [];
  private porId = new Map<number, CuentaContableCombo>();
  private valorId: number | null = null;
  private pendienteId: number | null = null;

  private onChange: (valor: number | null) => void = () => { };
  private onTouched: () => void = () => { };

  constructor(private service: CuentaContableService, private dialog: MatDialog) { }

  ngOnInit(): void {
    const precargadas = this.cuentas();
    if (precargadas) {
      this.cargar(precargadas);
    } else {
      this.service.listCombo(false).subscribe(data => this.cargar(data));
    }
    this.busqueda.valueChanges.subscribe(v => {
      if (typeof v === 'string') {
        this.filtrar(v);
      }
    });
  }

  private cargar(data: CuentaContableCombo[]): void {
    this.todas = data;
    this.porId = new Map(data.map(c => [c.id, c]));
    this.resolverPendiente();
    this.filtrar('');
  }

  get hayProposito(): boolean {
    return this.proposito() !== 'TODAS';
  }

  get textoGuia(): string {
    return this.hayProposito ? `Código o nombre (sugeridas: ${PROPOSITOS[this.proposito()].etiqueta})` : 'Código o nombre';
  }

  /** Rama de la cuenta (sin ella misma), para distinguir cuentas parecidas: "Disponible › Caja". */
  ruta(c: CuentaContableCombo): string {
    const nombres: string[] = [];
    let actual = c.idPadre != null ? this.porId.get(c.idPadre) : undefined;
    while (actual && nombres.length < 2) {
      nombres.unshift(actual.nombre);
      actual = actual.idPadre != null ? this.porId.get(actual.idPadre) : undefined;
    }
    return nombres.join(' › ');
  }

  private base(): CuentaContableCombo[] {
    const filtroProposito = PROPOSITOS[this.proposito()].coincide;
    return this.todas.filter(c =>
      c.id !== this.excluirId() && esElegible(c, this.tipo()) && filtroProposito(c));
  }

  private filtrar(texto: string): void {
    this.opciones = this.base().filter(c => coincideTexto(c, texto)).slice(0, 50);
  }

  private resolverPendiente(): void {
    if (this.pendienteId == null) {
      return;
    }
    const cuenta = this.porId.get(this.pendienteId);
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
    this.deshabilitado = isDisabled;
    if (isDisabled) {
      this.busqueda.disable({ emitEvent: false });
    } else {
      this.busqueda.enable({ emitEvent: false });
    }
  }

  // --- eventos de la vista ---
  mostrar(cuenta: CuentaContableCombo | string | null): string {
    return cuenta && typeof cuenta === 'object' && cuenta.id !== VER_TODO.id
      ? `${cuenta.codigo} - ${cuenta.nombre}` : '';
  }

  alElegir(event: MatAutocompleteSelectedEvent): void {
    const cuenta: CuentaContableCombo = event.option.value;
    if (cuenta.id === VER_TODO.id) {
      // Se vuelve a la seleccion vigente y se abre el plan completo con lo que el usuario habia escrito
      const escrito = this.textoEscrito;
      this.busqueda.setValue(this.porId.get(this.valorId ?? -2) ?? null, { emitEvent: false });
      this.abrirArbol(false, escrito);
      return;
    }
    this.fijar(cuenta);
  }

  private get textoEscrito(): string {
    return typeof this.busqueda.value === 'string' ? this.busqueda.value : '';
  }

  private fijar(cuenta: CuentaContableCombo): void {
    this.valorId = cuenta.id;
    this.busqueda.setValue(cuenta, { emitEvent: false });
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

  /** Abre la ventana de arbol. Por defecto muestra lo sugerido para el campo; `soloSugeridas=false` abre todo el plan. */
  abrirArbol(soloSugeridas: boolean = true, texto: string = '', evento?: Event): void {
    // El clic en la lupa no debe pasar al campo (lo enfocaria y abriria el autocompletar detras de la ventana)
    evento?.stopPropagation();
    this.disparador?.closePanel();
    this.campo?.nativeElement.blur();

    const datos: DialogCuentaData = {
      titulo: this.label(),
      cuentas: this.todas,
      proposito: this.proposito(),
      alcance: this.tipo(),
      seleccionId: this.valorId,
      excluirId: this.excluirId(),
      soloSugeridas,
      texto
    };
    this.dialog.open(DialogCuentaComponent, { width: '900px', maxWidth: '95vw', data: datos })
      .afterClosed().subscribe(id => {
        if (id != null) {
          const cuenta = this.porId.get(id);
          if (cuenta) {
            this.fijar(cuenta);
          }
        }
        this.onTouched();
      });
  }

  alEnfocar(): void {
    this.filtrar(typeof this.busqueda.value === 'string' ? this.busqueda.value : '');
  }

  // Si el usuario deja texto suelto sin elegir una opcion, se vuelve a la seleccion vigente.
  // El retardo evita pisar el clic sobre una opcion (el blur llega antes que el clic).
  alSalir(): void {
    setTimeout(() => {
      if (typeof this.busqueda.value === 'string') {
        const vigente = this.porId.get(this.valorId ?? -2) ?? null;
        this.busqueda.setValue(vigente, { emitEvent: false });
        this.filtrar('');
      }
      this.onTouched();
    }, 200);
  }
}

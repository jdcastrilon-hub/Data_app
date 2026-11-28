import { Component, ElementRef, forwardRef, input, OnInit, signal, ViewChild } from '@angular/core';
import { ControlValueAccessor, FormControl, NG_VALUE_ACCESSOR, ReactiveFormsModule } from '@angular/forms';
import { MatAutocompleteModule, MatAutocompleteSelectedEvent, MatAutocompleteTrigger } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { catchError, debounceTime, filter, of, switchMap } from 'rxjs';
import { DialogSeleccionGrillaComponent, DialogSeleccionGrillaData } from '../dialog-seleccion-grilla/dialog-seleccion-grilla.component';
import { ConfigSeleccion } from '../dialog-seleccion-grilla/seleccion-grilla';

/** Opcion especial del autocompletar: abre la grilla completa con lo que el usuario ya escribio. */
const VER_TODO = { __verTodo: true };

/** Cuantas sugerencias ofrece el autocompletar antes de mandar al usuario a la grilla. */
const MAX_SUGERENCIAS = 8;

/**
 * Campo para elegir UNA fila de un catalogo (tercero, centro de costo, negocio, sucursal...), con dos formas de
 * hacerlo: escribir y elegir de las sugerencias, o abrir la grilla (lupa) para ver todas las filas con sus
 * columnas, buscar y filtrar. El valor del FormControl es la FILA elegida (un objeto) o null.
 *
 *   <campo-seleccion formControlName="centroCosto" [config]="configCentro"></campo-seleccion>
 *
 * `config` define las columnas, de donde salen los datos y como se muestra lo elegido (ver ConfigSeleccion).
 * Debe ser una referencia estable (crearla una vez, no en cada ciclo de deteccion de cambios).
 */
@Component({
  selector: 'campo-seleccion',
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatAutocompleteModule, MatIconModule, MatButtonModule],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => CampoSeleccionComponent), multi: true }],
  templateUrl: './campo-seleccion.component.html',
  styleUrl: './campo-seleccion.component.scss'
})
export class CampoSeleccionComponent<T = any> implements ControlValueAccessor, OnInit {

  config = input.required<ConfigSeleccion<T>>();
  /** Muestra el titulo como etiqueta flotante. Apagado (por defecto) queda como texto de ayuda dentro del campo. */
  conEtiqueta = input<boolean>(false);

  readonly VER_TODO = VER_TODO;

  @ViewChild(MatAutocompleteTrigger) private disparador?: MatAutocompleteTrigger;
  @ViewChild('campo') private campo?: ElementRef<HTMLInputElement>;

  busqueda = new FormControl<string | T | null>(null);
  opciones = signal<T[]>([]);
  deshabilitado = false;

  private valor: T | null = null;

  private onChange: (valor: T | null) => void = () => { };
  private onTouched: () => void = () => { };

  constructor(private dialog: MatDialog) { }

  ngOnInit(): void {
    this.busqueda.valueChanges.pipe(
      filter((v): v is string => typeof v === 'string'),
      debounceTime(250),
      switchMap(texto => this.sugerir(texto))
    ).subscribe(filas => this.opciones.set(filas));
  }

  private get minimo(): number {
    return this.config().minimoCaracteres ?? 0;
  }

  private sugerir(texto: string) {
    if (texto.trim().length < this.minimo || (this.minimo > 0 && !texto.trim())) {
      return of<T[]>([]);
    }
    return this.config().fuente(texto.trim(), 0, MAX_SUGERENCIAS, this.config().filtroInicial ?? null).pipe(
      switchMap(p => of(p.content)),
      catchError(() => of<T[]>([]))
    );
  }

  get ayuda(): string {
    return this.config().placeholder ?? this.config().titulo;
  }

  // --- ControlValueAccessor ---
  writeValue(fila: T | null): void {
    this.valor = fila ?? null;
    this.busqueda.setValue(this.valor, { emitEvent: false });
  }

  registerOnChange(fn: (valor: T | null) => void): void {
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
  mostrar = (fila: T | string | null): string => {
    return fila && typeof fila === 'object' && !(fila as any).__verTodo ? this.config().texto(fila as T) : '';
  };

  alElegir(evento: MatAutocompleteSelectedEvent): void {
    const fila = evento.option.value;
    if (fila && (fila as any).__verTodo) {
      const escrito = this.textoEscrito;
      this.busqueda.setValue(this.valor, { emitEvent: false });
      this.abrirGrilla(escrito);
      return;
    }
    this.fijar(fila as T);
  }

  private get textoEscrito(): string {
    return typeof this.busqueda.value === 'string' ? this.busqueda.value : '';
  }

  private fijar(fila: T): void {
    this.valor = fila;
    this.busqueda.setValue(fila, { emitEvent: false });
    this.onChange(fila);
  }

  limpiar(evento: Event): void {
    evento.stopPropagation();
    this.valor = null;
    this.busqueda.setValue(null, { emitEvent: false });
    this.opciones.set([]);
    this.onChange(null);
  }

  /** Abre la grilla completa (la lupa, o la opcion "Ver todos" del autocompletar). */
  abrirGrilla(texto: string = '', evento?: Event): void {
    // El clic en la lupa no debe pasar al campo (lo enfocaria y abriria el autocompletar detras de la ventana)
    evento?.stopPropagation();
    this.disparador?.closePanel();
    this.campo?.nativeElement.blur();

    const datos: DialogSeleccionGrillaData<T> = { config: this.config(), texto, seleccionada: this.valor };
    this.dialog.open(DialogSeleccionGrillaComponent<T>, { width: '760px', maxWidth: '95vw', data: datos })
      .afterClosed().subscribe(fila => {
        if (fila) {
          this.fijar(fila);
        }
        this.onTouched();
      });
  }

  alEnfocar(): void {
    // Con minimo 0 (catalogos pequenos) se ofrecen sugerencias apenas se entra al campo
    if (this.minimo === 0 && typeof this.busqueda.value !== 'object') {
      this.sugerir(this.textoEscrito).subscribe(filas => this.opciones.set(filas));
    }
  }

  // Si el usuario deja texto suelto sin elegir una opcion, se vuelve a la seleccion vigente.
  // El retardo evita pisar el clic sobre una opcion (el blur llega antes que el clic).
  alSalir(): void {
    setTimeout(() => {
      if (typeof this.busqueda.value === 'string') {
        this.busqueda.setValue(this.valor, { emitEvent: false });
      }
      this.onTouched();
    }, 200);
  }
}

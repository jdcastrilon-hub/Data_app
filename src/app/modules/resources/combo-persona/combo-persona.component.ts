import { Component, EventEmitter, forwardRef, Input, input, OnInit, Output, output, signal, ViewChild } from '@angular/core';
import { ControlValueAccessor, FormBuilder, FormControl, FormsModule, NG_VALUE_ACCESSOR, ReactiveFormsModule } from '@angular/forms';
import { MatAutocompleteModule, MatAutocompleteSelectedEvent, MatAutocompleteTrigger } from '@angular/material/autocomplete';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { Observable, debounceTime, distinctUntilChanged, map, of, switchMap } from 'rxjs';
import { PersonaSearch } from 'src/app/core/interfaces/Compras/PersonaSearch';
import { PersonaService } from 'src/app/core/services/Compras/persona.service';
import { ClientesService } from 'src/app/core/services/Ventas/clientes.service';
import { ProveedorService } from 'src/app/core/services/Compras/proveedor.service';

@Component({
  selector: 'combo-persona',
  imports: [MatInputModule, FormsModule, ReactiveFormsModule, MatAutocompleteModule, MatIconModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => ComboPersonaComponent),
      multi: true,
    },
  ],
  templateUrl: './combo-persona.component.html',
  styleUrl: './combo-persona.component.scss'
})
export class ComboPersonaComponent implements OnInit, ControlValueAccessor {

  // Valor centinela de la opción "Crear nueva persona": al no ser una PersonaSearch real,
  // permite distinguirla de una selección válida dentro de la misma lista de opciones.
  readonly OPCION_CREAR_NUEVA = '__crear_nueva_persona__';

  //Parametros de entrada
  input_objeto = input<any>(null);
  editMode = input<boolean>(false);
  /** Sin etiqueta flotante (para grillas): el texto de ayuda queda dentro del campo. */
  sinEtiqueta = input<boolean>(false);
  /** 'CLIENTE' o 'PROVEEDOR': la busqueda solo ofrece personas de ese tipo (ej. una cuenta contable que exige
   *  un cliente). Con cualquier otro valor o sin el, busca entre todas las personas (uso normal). */
  tipoTitular = input<string | null>(null);
  @Input() mostrarOpcionCrear = false;

  //salidas
  personaSelecionado = output<PersonaSearch>();
  @Output() crearNuevo = new EventEmitter<string>();

  searchControl = new FormControl();

  filteredOptions = signal<PersonaSearch[]>([]);

  // Angular Material asigna el value crudo de la opción seleccionada al searchControl
  // (incluso el centinela OPCION_CREAR_NUEVA), así que el texto tecleado por el usuario
  // se guarda aparte para no perderlo cuando eso pase.
  private ultimoTextoBuscado = '';

  onChange: any = () => { };
  onTouched: any = () => { };

  //Para referenciar el autoCompletar
  @ViewChild(MatAutocompleteTrigger) trigger!: MatAutocompleteTrigger;

  constructor(private fb: FormBuilder,
    private personaservice: PersonaService,
    private clienteservice: ClientesService,
    private proveedorservice: ProveedorService) {
  }

  ngOnInit() {
    this.searchControl.valueChanges.subscribe(value => {
      // El centinela OPCION_CREAR_NUEVA también llega como string cuando Material
      // lo asigna al seleccionar esa opción; no cuenta como texto tecleado por el usuario.
      if (typeof value === 'string' && value !== this.OPCION_CREAR_NUEVA) {
        this.ultimoTextoBuscado = value;
      }
    });

    this.searchControl.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(value => {
        if (typeof value === 'string' && value.length > 2) {
          return this.buscar(value);
        }
        return of([]);
      })
    ).subscribe(data => this.filteredOptions.set(data));
  }

  /** Busca segun el tipo pedido; clientes y proveedores se devuelven con la misma forma que una persona. */
  private buscar(texto: string): Observable<PersonaSearch[]> {
    switch (this.tipoTitular()) {
      case 'CLIENTE':
        return this.clienteservice.ClienteSearch(texto).pipe(
          map(lista => lista.map(c => ({ idPersona: c.idPersona, codTit: c.codTit, nombreCompleto: c.nombreCompleto }))));
      case 'PROVEEDOR':
        return this.proveedorservice.ProveedorSearch(texto).pipe(
          map(lista => lista.map(p => ({ idPersona: p.idPersona, codTit: p.codTit, nombreCompleto: p.nombreCompleto }))));
      default:
        return this.personaservice.PersonaSearch(texto);
    }
  }

  get textoGuia(): string {
    switch (this.tipoTitular()) {
      case 'CLIENTE': return 'Cliente: documento o nombre';
      case 'PROVEEDOR': return 'Proveedor: documento o nombre';
      default: return 'Digite Documento o Nombre';
    }
  }

  writeValue(obj: any): void {
    console.log('writeValue:', obj);
    if (obj) {
      this.searchControl.setValue(obj, { emitEvent: false });

      // El hijo se cierra a sí mismo cuando recibe datos
      setTimeout(() => this.cerrarPanel());
    }
  }
  registerOnChange(fn: any): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: any): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    if (isDisabled) {
      this.searchControl.disable({ emitEvent: false });
    } else {
      this.searchControl.enable({ emitEvent: false });
    }
  }


  mascaraSalida(persona: PersonaSearch): string {
    // displayWith también recibe el centinela OPCION_CREAR_NUEVA (un string) cuando
    // se selecciona esa opción, por eso se valida la forma antes de leer sus campos.
    if (persona && typeof persona === 'object' && persona.codTit?.length > 0) {
      // Devuelve el código y el nombre para una mejor referencia visual
      return `${persona.nombreCompleto} - ${persona.codTit}`;
    }
    return ''; // Devuelve cadena vacía si no hay objeto (ej: cuando el input está vacío)
  }

  onSelected(event: MatAutocompleteSelectedEvent) {
    const seleccion = event.option.value;

    // La opción "Crear nueva persona" no es una selección real: no se toca el
    // searchControl (para que el usuario pueda seguir usando la "x" para cancelar).
    if (seleccion === this.OPCION_CREAR_NUEVA) {
      this.crearNuevo.emit(this.ultimoTextoBuscado);
      return;
    }

    this.searchControl.setValue(seleccion); // Seteamos el objeto
    this.searchControl.disable();
    this.onChange(seleccion); // Notifica al FormControl del padre
    this.personaSelecionado.emit(seleccion);
  }

  limpiarPersona(event: Event) {
    event.stopPropagation();
    this.searchControl.enable();
    this.searchControl.setValue(null); // Limpiamos el input
    this.filteredOptions.set([]);      // Limpiamos las sugerencias
    this.onChange(null);               // Notificamos al formulario padre
    this.personaSelecionado.emit(null as any); // Avisamos al monitor
  }

  cerrarPanel() {
    if (this.trigger) {
      this.trigger.closePanel();
    }
  }

}

import { Component, ElementRef, EventEmitter, forwardRef, Input, OnInit, Output, output, signal, ViewChild } from '@angular/core';
import { MatAutocompleteModule, MatAutocompleteSelectedEvent, MatAutocompleteTrigger } from '@angular/material/autocomplete';
import { ArticuloSearch } from '../../../core/models/Bodega/ArticuloSearch';
import { ArticuloService } from '../../../core/services/Bodega/articulo.service';
import { ControlValueAccessor, FormBuilder, FormControl, FormGroup, NG_VALUE_ACCESSOR, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { MatInputModule } from '@angular/material/input';
import { debounceTime, distinctUntilChanged, Observable, of, switchMap } from 'rxjs';

@Component({
  selector: 'articulo-autocomplet',
  imports: [CommonModule, ReactiveFormsModule, MatAutocompleteModule, MatInputModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => ArticuloAutocompletComponent),
      multi: true,
    },
  ],
  templateUrl: './articulo-autocomplet.component.html',
  styleUrl: './articulo-autocomplet.component.scss'
})
export class ArticuloAutocompletComponent implements OnInit, ControlValueAccessor {

  list_articulos_search: ArticuloSearch[] = [];
  articuloSeleccionado = output<ArticuloSearch>();

  // Variable para el ID de la bodega (debe venir del formulario principal)
  bodegaSeleccionadaId: number = 1; // ID de la Bodega activa



  filteredOptions = signal<ArticuloSearch[]>([]);

  searchControl = new FormControl();

  // Callbacks para ControlValueAccessor
  onChange: any = () => { };
  onTouched: any = () => { };

  @Input() activarAutoCompletar = false;
  // true en las pantallas de venta: la lista solo trae los articulos marcados "Se vende"
  @Input() soloVendibles = false;
  // true en los documentos de stock (ajuste, traslado, compra): no ofrece servicios, que no mueven inventario
  @Input() soloInventariables = false;
  @Input() mostrarOpcionCrear = false;
  @Output() crearNuevo = new EventEmitter<string>();
  // Modo pistola (POS): un Enter con un codigo escrito no espera a la lista; se entrega el codigo
  // tal cual para que la pantalla lo busque exacto, y el campo queda libre para la siguiente lectura.
  @Input() modoPistola = false;
  @Output() codigoLeido = new EventEmitter<string>();

  @ViewChild('inputInterno') inputInterno?: ElementRef<HTMLInputElement>;

  //Para referenciar el autoCompletar
  @ViewChild(MatAutocompleteTrigger) trigger!: MatAutocompleteTrigger;

  constructor(private articuloService: ArticuloService,
    private fb: FormBuilder
  ) { }
  writeValue(obj: any): void {
    this.searchControl.setValue(obj, { emitEvent: false });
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

  ngOnInit() {
    this.searchControl.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(value => {
        if (typeof value === 'string' && value.length > 2) {
          return this.articuloService.SearchCodigoBarra(value, this.soloVendibles, this.soloInventariables);
        }
        return of([]);
      })
    ).subscribe(data => this.filteredOptions.set(data));
  }

  onEnter(): void {
    const valor: unknown = this.searchControl.value;
    // Un objeto es un articulo ya escogido; con una opcion resaltada (flechas) manda la lista.
    if (!this.modoPistola || this.searchControl.disabled || typeof valor !== 'string' || this.trigger?.activeOption) {
      return;
    }
    const codigo = valor.trim();
    // Solo lo que parece un codigo (sin espacios y con algun digito); un nombre sigue buscandose en la lista.
    if (!/^[A-Za-z0-9._/-]+$/.test(codigo) || !/\d/.test(codigo)) {
      return;
    }
    this.searchControl.setValue('');
    this.filteredOptions.set([]);
    this.cerrarPanel();
    this.codigoLeido.emit(codigo);
  }

  enfocar(): void {
    this.inputInterno?.nativeElement.focus();
  }

  // Muestra opciones ya resueltas (ej. un codigo de barras repetido) para que se escoja una.
  mostrarOpciones(opciones: ArticuloSearch[]): void {
    this.filteredOptions.set(opciones);
    this.enfocar();
    setTimeout(() => this.trigger?.openPanel());
  }

  onSelected(event: MatAutocompleteSelectedEvent) {
    const seleccion = event.option.value;
    this.onChange(seleccion); // Notifica al FormControl del padre
    this.articuloSeleccionado.emit(seleccion);
  }

  mascaraSalida(articulo: ArticuloSearch): string {
    console.log('Lo que recibe el autocomplete:', articulo);
    if (articulo && articulo.idArticulo != 0) {
      // Devuelve el código y el nombre para una mejor referencia visual - si falta
      // alguno de los dos (ej. ventas guardadas antes de persistir el nombre del
      // articulo en el detalle), no se muestra un separador " - " suelto.
      return [articulo.codArticulo, articulo.nomArticulo].filter(v => !!v).join(' - ');
    }
    return ''; // Devuelve cadena vacía si no hay objeto (ej: cuando el input está vacío)
  }

  cerrarPanel() {
    if (this.trigger) {
      this.trigger.closePanel();
    }
  }

}

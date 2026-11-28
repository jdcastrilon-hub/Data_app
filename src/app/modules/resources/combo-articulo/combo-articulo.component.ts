import { Component, input, OnInit, output, signal } from '@angular/core';
import { ControlValueAccessor, FormBuilder, FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatAutocompleteModule, MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { debounceTime, distinctUntilChanged, of, switchMap } from 'rxjs';
import { ArticuloSearch } from 'src/app/core/models/Bodega/ArticuloSearch';
import { ArticuloService } from 'src/app/core/services/Bodega/articulo.service';

@Component({
  selector: 'combo-articulo',
  imports: [MatInputModule, FormsModule, ReactiveFormsModule, MatAutocompleteModule,MatIconModule],
  templateUrl: './combo-articulo.component.html',
  styleUrl: './combo-articulo.component.scss'
})
export class ComboArticuloComponent implements OnInit, ControlValueAccessor {

  //Parametros de entrada
  input_objeto = input<any>(null);
  editMode = input<boolean>(false);
  // Por defecto busca/lista por codigo interno de stock + nombre (uso original:
  // elegir el articulo padre para asignarle un codigo de barra nuevo, ver
  // modal-codigobarra). En true, busca y muestra el codigo de barra real
  // (mismo endpoint que ya usa articulo-autocomplet) - pensado para filtros de
  // Monitor, donde el usuario siempre trabaja con el codigo de barra en mano.
  porCodigoBarra = input<boolean>(false);
  // true: no ofrece servicios (no mueven inventario ni llevan codigos de barra propios)
  soloInventariables = input<boolean>(false);

  //salidas
  articuloSeleccionado = output<ArticuloSearch>();

  searchControl = new FormControl();

  filteredOptions = signal<ArticuloSearch[]>([]);

  onChange: any = () => { };
  onTouched: any = () => { };

  constructor(private fb: FormBuilder,
    private articuloService: ArticuloService) {
  }

  ngOnInit() {
    this.searchControl.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(value => {
        if (typeof value === 'string' && value.length > 2) {
          return this.porCodigoBarra()
            ? this.articuloService.SearchCodigoBarra(value, false, this.soloInventariables())
            : this.articuloService.SearchArticulo(value, this.soloInventariables());
        }
        return of([]);
      })
    ).subscribe(data => this.filteredOptions.set(data));
  }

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


  mascaraSalida(articulo: ArticuloSearch): string {
    console.log('Lo que recibe el autocomplete:', articulo);
    if (articulo && articulo.idArticulo != 0) {
      // Devuelve el código y el nombre para una mejor referencia visual
      return `${articulo.nomArticulo} - ${articulo.codArticulo}`;
    }
    return ''; // Devuelve cadena vacía si no hay objeto (ej: cuando el input está vacío)
  }

  onSelected(event: MatAutocompleteSelectedEvent) {
    const seleccion = event.option.value;
    this.searchControl.setValue(seleccion); // Seteamos el objeto
    this.searchControl.disable();
    this.onChange(seleccion); // Notifica al FormControl del padre
    this.articuloSeleccionado.emit(seleccion);
  }


  limpiarProveedor(event: Event) {
    event.stopPropagation();
    this.searchControl.enable();
    this.searchControl.setValue(null); // Limpiamos el input
    this.filteredOptions.set([]);      // Limpiamos las sugerencias
    this.onChange(null);               // Notificamos al formulario padre
    this.articuloSeleccionado.emit(null as any); // Avisamos al monitor
  }

  // Permite al padre reiniciar el campo (ej: despues de agregar el articulo a una lista/grilla)
  resetCampo(): void {
    this.searchControl.enable();
    this.searchControl.setValue(null);
    this.filteredOptions.set([]);
  }

}

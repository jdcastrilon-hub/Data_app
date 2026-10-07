import { Component, ElementRef, computed, input, model, OnInit, signal, ViewChild } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatAutocompleteModule, MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { debounceTime, distinctUntilChanged, Observable, of, switchMap } from 'rxjs';

// Buscador con seleccion multiple, generico: lo elegido queda como chips dentro
// del mismo campo (en vez de una mini-grilla aparte que se confunde con la
// grilla de resultados del reporte). No sabe nada de articulos, proveedores o
// clientes: cada uno lo usa a traves de su envoltorio (combo-articulo-multiple,
// combo-proveedor-multiple, combo-cliente-multiple), que le pasa como
// funciones como buscar y como leer id/codigo/nombre de su modelo.
//
// El campo NO crece con la cantidad: se muestran solo los primeros
// MAX_VISIBLES chips (recortados con "...", el texto completo va en el
// tooltip) y el resto se resume en un chip "+N mas" que abre la lista
// completa para revisar o quitar elementos.
@Component({
  selector: 'combo-multiple',
  imports: [ReactiveFormsModule, MatFormFieldModule, MatChipsModule, MatAutocompleteModule, MatIconModule,
    MatMenuModule, MatButtonModule, MatTooltipModule],
  templateUrl: './combo-multiple.component.html',
  styleUrl: './combo-multiple.component.scss'
})
export class ComboMultipleComponent<T extends object> implements OnInit {

  readonly MAX_VISIBLES = 2;

  label = input<string>('Seleccionados (vacío = todos)');
  placeholder = input<string>('Buscar…');

  // Como consultar, y como leer cada elemento (las pone el envoltorio)
  buscar = input.required<(texto: string) => Observable<T[]>>();
  idDe = input.required<(item: T) => number | undefined>();
  codigoDe = input.required<(item: T) => string>();
  nombreDe = input.required<(item: T) => string>();

  // Lista elegida, en ambos sentidos: el padre puede precargarla (restaurar
  // filtros guardados) y recibe los cambios via seleccionadosChange.
  seleccionados = model<T[]>([]);

  visibles = computed(() => this.seleccionados().slice(0, this.MAX_VISIBLES));
  restantes = computed(() => Math.max(0, this.seleccionados().length - this.MAX_VISIBLES));

  @ViewChild('inputBusqueda') inputBusqueda!: ElementRef<HTMLInputElement>;

  searchControl = new FormControl<string | T | null>(null);
  filteredOptions = signal<T[]>([]);

  ngOnInit(): void {
    this.searchControl.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(value => {
        if (typeof value === 'string' && value.length > 2) {
          return this.buscar()(value);
        }
        return of([] as T[]);
      })
    ).subscribe(data => this.filteredOptions.set(data));
  }

  seleccionar(event: MatAutocompleteSelectedEvent): void {
    const elemento = event.option.value as T;
    const yaExiste = this.seleccionados().some(e => this.idDe()(e) === this.idDe()(elemento));
    if (elemento && !yaExiste) {
      this.seleccionados.set([...this.seleccionados(), elemento]);
    }
    // Se limpia el buscador para poder agregar el siguiente
    this.searchControl.setValue(null);
    this.inputBusqueda.nativeElement.value = '';
    this.filteredOptions.set([]);
  }

  quitar(elemento: T): void {
    this.seleccionados.set(this.seleccionados().filter(e => this.idDe()(e) !== this.idDe()(elemento)));
  }

  quitarTodos(): void {
    this.seleccionados.set([]);
  }

  textoCompleto(elemento: T): string {
    return `${this.codigoDe()(elemento)} · ${this.nombreDe()(elemento)}`;
  }
}

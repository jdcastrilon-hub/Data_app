import { Component, ElementRef, computed, input, model, OnInit, signal, ViewChild } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatAutocompleteModule, MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { debounceTime, distinctUntilChanged, of, switchMap } from 'rxjs';
import { ArticuloSearch } from 'src/app/core/models/Bodega/ArticuloSearch';
import { ArticuloService } from 'src/app/core/services/Bodega/articulo.service';

// Buscador de articulos con seleccion multiple: lo elegido queda como chips
// dentro del mismo campo (en vez de una mini-grilla aparte que se confunde con
// la grilla de resultados del reporte). Mismo origen de datos que
// combo-articulo; ese sigue siendo el de seleccion unica.
//
// El campo NO crece con la cantidad: se muestran solo los primeros
// MAX_VISIBLES chips (recortados con "...", el texto completo va en el
// tooltip) y el resto se resume en un chip "+N mas" que abre la lista
// completa para revisar o quitar articulos.
@Component({
  selector: 'combo-articulo-multiple',
  imports: [ReactiveFormsModule, MatFormFieldModule, MatChipsModule, MatAutocompleteModule, MatIconModule,
    MatMenuModule, MatButtonModule, MatTooltipModule],
  templateUrl: './combo-articulo-multiple.component.html',
  styleUrl: './combo-articulo-multiple.component.scss'
})
export class ComboArticuloMultipleComponent implements OnInit {

  readonly MAX_VISIBLES = 2;

  // En true busca/muestra el codigo de barra real (uso en filtros de reportes).
  porCodigoBarra = input<boolean>(false);
  label = input<string>('Artículos (vacío = todos)');

  // Lista elegida, en ambos sentidos: el padre puede precargarla (restaurar
  // filtros guardados) y recibe los cambios via seleccionadosChange.
  seleccionados = model<ArticuloSearch[]>([]);

  visibles = computed(() => this.seleccionados().slice(0, this.MAX_VISIBLES));
  restantes = computed(() => Math.max(0, this.seleccionados().length - this.MAX_VISIBLES));

  @ViewChild('inputBusqueda') inputBusqueda!: ElementRef<HTMLInputElement>;

  searchControl = new FormControl<string | ArticuloSearch | null>(null);
  filteredOptions = signal<ArticuloSearch[]>([]);

  constructor(private articuloService: ArticuloService) { }

  ngOnInit(): void {
    this.searchControl.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(value => {
        if (typeof value === 'string' && value.length > 2) {
          return this.porCodigoBarra()
            ? this.articuloService.SearchCodigoBarra(value)
            : this.articuloService.SearchArticulo(value);
        }
        return of([]);
      })
    ).subscribe(data => this.filteredOptions.set(data));
  }

  seleccionar(event: MatAutocompleteSelectedEvent): void {
    const articulo = event.option.value as ArticuloSearch;
    const yaExiste = this.seleccionados().some(a => a.idArticulo === articulo.idArticulo);
    if (articulo && !yaExiste) {
      this.seleccionados.set([...this.seleccionados(), articulo]);
    }
    // Se limpia el buscador para poder agregar el siguiente articulo
    this.searchControl.setValue(null);
    this.inputBusqueda.nativeElement.value = '';
    this.filteredOptions.set([]);
  }

  quitar(articulo: ArticuloSearch): void {
    this.seleccionados.set(this.seleccionados().filter(a => a.idArticulo !== articulo.idArticulo));
  }

  quitarTodos(): void {
    this.seleccionados.set([]);
  }

  textoCompleto(articulo: ArticuloSearch): string {
    return `${articulo.codArticulo} · ${articulo.nomArticulo}`;
  }
}

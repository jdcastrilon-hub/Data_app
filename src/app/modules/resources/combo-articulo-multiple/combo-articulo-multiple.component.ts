import { Component, input, model } from '@angular/core';
import { ArticuloSearch } from 'src/app/core/models/Bodega/ArticuloSearch';
import { ArticuloService } from 'src/app/core/services/Bodega/articulo.service';
import { ComboMultipleComponent } from '../combo-multiple/combo-multiple.component';

// Seleccion multiple de articulos (chips + "+N mas"). Toda la interfaz vive en
// combo-multiple; aqui solo se dice como buscar articulos y como leer sus
// campos. combo-articulo sigue siendo el de seleccion unica.
@Component({
  selector: 'combo-articulo-multiple',
  imports: [ComboMultipleComponent],
  template: `<combo-multiple
    [label]="label()"
    [buscar]="buscar"
    [idDe]="idDe"
    [codigoDe]="codigoDe"
    [nombreDe]="nombreDe"
    [seleccionados]="seleccionados()"
    (seleccionadosChange)="seleccionados.set($event)"></combo-multiple>`,
  styles: [':host { display: block; }']
})
export class ComboArticuloMultipleComponent {

  // En true busca/muestra el codigo de barra real (uso en filtros de reportes).
  porCodigoBarra = input<boolean>(false);
  // true en los filtros de reportes de inventario: no ofrece servicios
  soloInventariables = input<boolean>(false);
  label = input<string>('Artículos (vacío = todos)');

  seleccionados = model<ArticuloSearch[]>([]);

  constructor(private articuloService: ArticuloService) { }

  buscar = (texto: string) => this.porCodigoBarra()
    ? this.articuloService.SearchCodigoBarra(texto, false, this.soloInventariables())
    : this.articuloService.SearchArticulo(texto, this.soloInventariables());
  idDe = (a: ArticuloSearch) => a.idArticulo;
  codigoDe = (a: ArticuloSearch) => a.codArticulo;
  nombreDe = (a: ArticuloSearch) => a.nomArticulo;
}

import { Component, input, model } from '@angular/core';
import { ProveedorSearch } from 'src/app/core/interfaces/Compras/ProveedorSearch';
import { ProveedorService } from 'src/app/core/services/Compras/proveedor.service';
import { ComboMultipleComponent } from '../combo-multiple/combo-multiple.component';

// Seleccion multiple de proveedores (chips + "+N mas"). Toda la interfaz vive
// en combo-multiple; aqui solo se dice como buscar proveedores y como leer sus
// campos. combo-proveedor sigue siendo el de seleccion unica.
@Component({
  selector: 'combo-proveedor-multiple',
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
export class ComboProveedorMultipleComponent {

  label = input<string>('Proveedores (vacío = todos)');

  seleccionados = model<ProveedorSearch[]>([]);

  constructor(private proveedorService: ProveedorService) { }

  buscar = (texto: string) => this.proveedorService.ProveedorSearch(texto);
  idDe = (p: ProveedorSearch) => p.idProveedor;
  codigoDe = (p: ProveedorSearch) => p.codTit;
  nombreDe = (p: ProveedorSearch) => p.nombreCompleto;
}

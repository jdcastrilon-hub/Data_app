import { Component, input, model } from '@angular/core';
import { ClienteSearch } from 'src/app/core/interfaces/Comercial/ClienteSearch';
import { ClientesService } from 'src/app/core/services/Ventas/clientes.service';
import { ComboMultipleComponent } from '../combo-multiple/combo-multiple.component';

// Seleccion multiple de clientes (chips + "+N mas"). Toda la interfaz vive en
// combo-multiple; aqui solo se dice como buscar clientes y como leer sus
// campos. combo-cliente sigue siendo el de seleccion unica.
@Component({
  selector: 'combo-cliente-multiple',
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
export class ComboClienteMultipleComponent {

  label = input<string>('Clientes (vacío = todos)');

  seleccionados = model<ClienteSearch[]>([]);

  constructor(private clientesService: ClientesService) { }

  buscar = (texto: string) => this.clientesService.ClienteSearch(texto);
  idDe = (c: ClienteSearch) => c.idCliente;
  codigoDe = (c: ClienteSearch) => c.codTit;
  nombreDe = (c: ClienteSearch) => c.nombreCompleto;
}

import { CommonModule } from '@angular/common';
import { Component, output, signal } from '@angular/core';
import { FlexLayoutModule } from '@angular/flex-layout';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { ClienteSearch } from 'src/app/core/interfaces/Comercial/ClienteSearch';
import { ComboClienteMultipleComponent } from 'src/app/modules/resources/combo-cliente-multiple/combo-cliente-multiple.component';

type EstadoContrato = 'TODOS' | 'ACTIVO' | 'CANCELADO' | 'RETANQUEADO';

@Component({
  selector: 'filtroscontratos',
  imports: [CommonModule, FormsModule, ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatSelectModule,
    MatDatepickerModule, MatButtonModule, MatIconModule, MatCardModule,
    FlexLayoutModule, ComboClienteMultipleComponent],
  templateUrl: './filtroscontratos.component.html',
  styleUrl: './filtroscontratos.component.scss'
})
export class FiltroscontratosComponent {

  alConsultar = output<any>();

  // Estados de t_prestamos.id_estado - catalogo fijo, no viene del backend.
  estados: EstadoContrato[] = ['ACTIVO', 'CANCELADO', 'RETANQUEADO'];
  SelectEstadoControl = new FormControl<EstadoContrato>('TODOS');

  // Clientes seleccionados (chips dentro del buscador)
  clientesSeleccionados: ClienteSearch[] = [];

  // Fechas vacias por defecto = todos los desembolsos (no "hoy" como Compras:
  // un prestamo vive meses, filtrar al dia de hoy dejaria la grilla vacia).
  filtro = signal({
    fechaInicial: null as any,
    fechaFinal: null as any,
    estado: 'TODOS' as EstadoContrato,
    clientes: [] as number[]
  });

  // Suscripcion en el constructor, mismo criterio que filtrosmovimientos.
  constructor() {
    this.SelectEstadoControl.valueChanges.subscribe(estado => {
      this.filtro.update(f => ({ ...f, estado: estado ?? 'TODOS' }));
    });
  }

  enviarConsulta(): void {
    this.alConsultar.emit(this.filtro());
  }

  // Recibe la lista completa cada vez que se agrega o quita un chip
  alCambiarClientes(clientes: ClienteSearch[]) {
    this.clientesSeleccionados = clientes;
    this.filtro.update(f => ({ ...f, clientes: clientes.map(c => c.idCliente!) }));
  }
}

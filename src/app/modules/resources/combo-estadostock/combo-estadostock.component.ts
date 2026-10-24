import { Component, effect, input, output } from '@angular/core';
import { FormBuilder, FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatInputModule } from '@angular/material/input';
import { MatSelectChange, MatSelectModule } from '@angular/material/select';
import { EstadosService } from '../../../core/services/Bodega/estados.service';
import { EstadoCombo } from 'src/app/core/interfaces/Bodega/EstadoCombo';

@Component({
  selector: 'combo-estadostock',
  imports: [MatInputModule, MatSelectModule, FormsModule, ReactiveFormsModule],
  templateUrl: './combo-estadostock.component.html',
  styleUrl: './combo-estadostock.component.scss'
})
export class ComboEstadostockComponent {


  //Parametros de entrada
  input_objeto = input<any>(null);
  editMode = input<boolean>(false);
  opcionview = input<boolean>(false);
  // Nombre de la propiedad de input_objeto que trae el id del estado seleccionado.
  // Permite reutilizar el combo en formularios con mas de un estado (ej. traslado: origen/destino).
  campo = input<string>('idEstado');
  // Tipo de disponibilidad por el que se filtra la lista (ej. 'VENTAS': solo estados
  // desde los que se puede vender). null = todos los estados activos.
  tipoDisponibilidad = input<string | null>(null);

  //salidas
  estadoSeleccionado = output<EstadoCombo>();
  // Emite la lista completa apenas se carga - permite que el formulario padre
  // decida ocultar el selector cuando la empresa solo maneja un estado (ver
  // form-venta-directa.component.ts).
  estadosCargados = output<EstadoCombo[]>();

  //Estados de Stock
  list_estados: EstadoCombo[] = [];
  SelecEstadoControl = new FormControl<EstadoCombo | null>(null, Validators.required);


  constructor(private fb: FormBuilder,
    private estadoService: EstadosService
  ) {
    effect(() => {
      const objeto = this.input_objeto();
      const esLectura = this.opcionview();

      // 1. Manejar el estado habilitado/deshabilitado
      if (esLectura) {
        this.SelecEstadoControl.disable({ emitEvent: false });
      } else {
        this.SelecEstadoControl.enable({ emitEvent: false });
      }

      // 2. Si el objeto cambió y ya tenemos bodegas cargadas, intentar seleccionar
      if (this.list_estados.length > 0) {
        this.seleccionarEstadoLogica();
      }
    });
  }

ngOnInit(): void {
  this.cargaDatos();
}

cargaDatos(): void {
  console.log("Componente combo estados stock");
  this.estadoService.listSelection(this.tipoDisponibilidad() ?? undefined).subscribe({
    next: (data) => {
      //Se recupera el Json del API
      this.list_estados = data;
      this.estadosCargados.emit(data);
      this.seleccionarEstadoLogica();
    },
    error: (err) => {
      console.error('Error cargando Estados', err);
    }
  });
}

  // Un documento viejo puede haberse hecho con un estado que hoy ya no suma en el tipo
  // filtrado (ej. dejo de ser "disponible para venta"): al verlo o editarlo, ese estado
  // no vendria en la lista filtrada y el combo se veria vacio. Se completa con el
  // estado historico tomado de la lista completa. Guardar sigue validandose en el servidor.
  private completandoHistorico = false;
  private completarEstadoHistorico(idEstado: number): void {
    this.completandoHistorico = true;
    this.estadoService.listSelection().subscribe({
      next: (todos) => {
        const historico = todos.find(e => e.id === idEstado);
        if (historico && !this.list_estados.some(e => e.id === idEstado)) {
          this.list_estados = [...this.list_estados, historico];
          this.SelecEstadoControl.setValue(historico, { emitEvent: false });
        }
      },
      error: (err) => console.error('Error cargando el estado historico', err)
    });
  }

  private seleccionarEstadoLogica(): void {
  const obj = this.input_objeto();
  const idEstadoObjeto = obj?.[this.campo()];

  // CASO: Edición o Vista (Esperamos a que el objeto tenga un ID real)
  if((this.editMode() || this.opcionview()) && idEstadoObjeto) {
  const encontrada = this.list_estados.find(b => b.id === idEstadoObjeto);
  if (encontrada) {
    this.SelecEstadoControl.setValue(encontrada, { emitEvent: false });
  } else if (this.tipoDisponibilidad() && !this.completandoHistorico) {
    this.completarEstadoHistorico(idEstadoObjeto);
  }
}
    // CASO: Nuevo (Si no hay selección previa, poner la primera)
    else if (!this.editMode() && !this.opcionview() && this.list_estados.length > 0) {
  if (!this.SelecEstadoControl.value) { // Solo si no se ha seleccionado nada
    this.SelecEstadoControl.setValue(this.list_estados[0]);
    this.estadoSeleccionado.emit(this.list_estados[0]);
  }
}
  }


onSelectionChange(event: MatSelectChange) {
  // Emitimos el valor hacia el padre
  this.estadoSeleccionado.emit(event.value);
}


}

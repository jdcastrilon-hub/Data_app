import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges, OnInit, SimpleChanges, output, signal } from '@angular/core';
import { FlexLayoutModule } from '@angular/flex-layout';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { CajaCombo } from 'src/app/core/interfaces/Comercial/CajaCombo';
import { ClienteSearch } from 'src/app/core/interfaces/Comercial/ClienteSearch';
import { MonitorOperacionesFiltros } from 'src/app/core/interfaces/Comercial/MonitorOperacionesFiltros';
import { SucursalXCajas } from 'src/app/core/interfaces/Comercial/SucursalXCajas';
import { ArticuloSearch } from 'src/app/core/models/Bodega/ArticuloSearch';
import { ComboArticuloMultipleComponent } from 'src/app/modules/resources/combo-articulo-multiple/combo-articulo-multiple.component';
import { ComboClienteMultipleComponent } from 'src/app/modules/resources/combo-cliente-multiple/combo-cliente-multiple.component';

// Tipos de documento de venta (t_facturas). "Nota" queda preparada para cuando
// exista un flujo real de notas credito/debito de venta - hoy no hay datos
// reales de ese tipo, pero la opcion ya vive en el filtro.
const TIPOS_DOCUMENTO_OPCIONES = ['Factura', 'Nota'];

@Component({
  selector: 'filtrosventas',
  imports: [CommonModule, FormsModule, ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatDatepickerModule,
    MatButtonModule, MatIconModule, MatCardModule, MatCheckboxModule, FlexLayoutModule,
    ComboArticuloMultipleComponent, ComboClienteMultipleComponent],
  templateUrl: './filtrosventas.component.html',
  styleUrl: './filtrosventas.component.scss'
})
export class FiltrosventasComponent implements OnInit, OnChanges {

  @Input() obj_filtros!: MonitorOperacionesFiltros;
  alConsultar = output<any>();

  tiposDocumentoDisponibles = TIPOS_DOCUMENTO_OPCIONES;

  // Sucursal / Cajas
  list_sucursal: SucursalXCajas[] = [];
  list_cajas: CajaCombo[] = [];
  SelectSucursalControl = new FormControl<SucursalXCajas | null>(null);
  SelectCajaControl = new FormControl<CajaCombo | null | 'TODOS'>('TODOS');

  // Documento: mismo patron que Caja (single-select con "TODOS" por defecto).
  // Al backend, "TODOS" viaja como array vacio (sin filtro) - necesario porque
  // ventas historicas con documento mal guardado (bug 'venta' literal) no
  // matchean ningun clase_docum real y quedarian ocultas si el default fuera
  // "Factura" preseleccionado en vez de "TODOS".
  SelectDocumentoControl = new FormControl<string>('TODOS');
  SoloConDescuentoControl = new FormControl<boolean>(false);

  // Estado de la factura electronica ante la DIAN ('' = todos)
  SelectEstadoDianControl = new FormControl<string>('');
  estadosDian = [
    { valor: '', nombre: 'TODOS' },
    { valor: 'POR_ATENDER', nombre: 'Por atender' },
    { valor: 'VALIDADA', nombre: 'Validadas' },
    { valor: 'PENDIENTE', nombre: 'Pendientes' },
    { valor: 'ERROR_DATOS', nombre: 'Con datos incompletos' },
    { valor: 'RECHAZADA', nombre: 'Rechazadas' },
    { valor: 'SIN_FE', nombre: 'Sin factura electrónica' },
  ];

  // Articulos y clientes seleccionados (chips dentro de cada buscador)
  articulosSeleccionados: ArticuloSearch[] = [];
  clientesSeleccionados: ClienteSearch[] = [];

  filtro = signal({
    id_sucursal: 0,
    id_caja: 0,
    fechaInicio: new Date() as any,
    fechaFin: new Date() as any,
    tiposDocumento: [] as string[],
    soloConDescuento: false,
    estadoDian: '',
    articulos: [] as number[],
    clientes: [] as number[]
  });

  ngOnInit(): void {
    this.SelectSucursalControl.valueChanges.subscribe(sucursal => {
      this.list_cajas = sucursal?.cajas || [];
      this.filtro.update(f => ({ ...f, id_sucursal: sucursal?.id ?? 0 }));
      // Al cambiar de sucursal reiniciamos la caja elegida
      this.SelectCajaControl.setValue('TODOS');
    });

    this.SelectCajaControl.valueChanges.subscribe(caja => {
      if (caja && typeof caja === 'object') {
        this.filtro.update(f => ({ ...f, id_caja: caja.idCaja ?? 0 }));
      } else {
        this.filtro.update(f => ({ ...f, id_caja: 0 }));
      }
    });

    this.SelectDocumentoControl.valueChanges.subscribe(tipo => {
      const tiposParaBackend = (tipo && tipo !== 'TODOS') ? [tipo] : [];
      this.filtro.update(f => ({ ...f, tiposDocumento: tiposParaBackend }));
    });

    this.SelectEstadoDianControl.valueChanges.subscribe(estado => {
      this.filtro.update(f => ({ ...f, estadoDian: estado ?? '' }));
    });

    this.SoloConDescuentoControl.valueChanges.subscribe(activo => {
      this.filtro.update(f => ({ ...f, soloConDescuento: !!activo }));
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['obj_filtros'] && this.obj_filtros) {
      this.list_sucursal = this.obj_filtros.listsucursales || [];
      // La sucursal arranca en la primera de la lista para que el combo de Cajas se cargue solo
      if (!this.SelectSucursalControl.value && this.list_sucursal.length) {
        this.SelectSucursalControl.setValue(this.list_sucursal[0]);
      }
    }
  }

  enviarConsulta() {
    this.alConsultar.emit(this.filtro());
  }

  // Reciben la lista completa cada vez que se agrega o quita un chip
  alCambiarArticulos(articulos: ArticuloSearch[]) {
    this.articulosSeleccionados = articulos;
    this.filtro.update(f => ({ ...f, articulos: articulos.map(a => a.idArticulo!) }));
  }

  alCambiarClientes(clientes: ClienteSearch[]) {
    this.clientesSeleccionados = clientes;
    this.filtro.update(f => ({ ...f, clientes: clientes.map(c => c.idCliente!) }));
  }
}

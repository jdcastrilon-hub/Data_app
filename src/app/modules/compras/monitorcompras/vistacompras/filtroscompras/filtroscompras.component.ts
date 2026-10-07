import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges, OnInit, SimpleChanges, output, signal } from '@angular/core';
import { FlexLayoutModule } from '@angular/flex-layout';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { BodegaCombo } from 'src/app/core/interfaces/Bodega/BodegaCombo';
import { SucursalCombo } from 'src/app/core/interfaces/Core/SucursalCombo';
import { ArticuloSearch } from 'src/app/core/models/Bodega/ArticuloSearch';
import { ProveedorSearch } from 'src/app/core/interfaces/Compras/ProveedorSearch';
import { MonitorComprasFiltros } from 'src/app/core/interfaces/Compras/MonitorComprasFiltros';
import { ComboArticuloMultipleComponent } from 'src/app/modules/resources/combo-articulo-multiple/combo-articulo-multiple.component';
import { ComboProveedorMultipleComponent } from 'src/app/modules/resources/combo-proveedor-multiple/combo-proveedor-multiple.component';
import { FiltroComprasRealizadasState, MonitorcomprasFiltrosStateService } from 'src/app/core/services/Compras/monitorcompras-filtros-state.service';

@Component({
  selector: 'filtroscompras',
  imports: [CommonModule, FormsModule, ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatDatepickerModule,
    MatButtonModule, MatIconModule, MatCardModule, FlexLayoutModule, ComboArticuloMultipleComponent, ComboProveedorMultipleComponent],
  templateUrl: './filtroscompras.component.html',
  styleUrl: './filtroscompras.component.scss'
})
export class FiltroscomprasComponent implements OnInit, OnChanges {

  @Input() obj_filtros!: MonitorComprasFiltros;
  alConsultar = output<any>();

  // Sucursal / Bodega
  list_sucursal: SucursalCombo[] = [];
  list_bodegas: BodegaCombo[] = [];
  SelectSucursalControl = new FormControl<SucursalCombo | null>(null);
  SelectBodegasControl = new FormControl<BodegaCombo | null | 'TODOS'>('TODOS');

  // Articulos y proveedores seleccionados (chips dentro de cada buscador)
  articulosSeleccionados: ArticuloSearch[] = [];
  proveedoresSeleccionados: ProveedorSearch[] = [];

  filtro = signal({
    id_sucursal: 0,
    id_bodega: 0,
    fechaInicio: new Date() as any,
    fechaFin: new Date() as any,
    articulos: [] as number[],
    proveedores: [] as number[]
  });

  // Las suscripciones se registran aca (no en ngOnInit) para garantizar que
  // esten activas ANTES de que corra cargarFiltros() - Angular llama
  // ngOnChanges() antes que ngOnInit() cuando el @Input ya trae un valor no
  // vacio al montar (pasa siempre que se reingresa a este reporte con
  // obj_filtros ya resuelto en el padre). Si las suscripciones se registraban
  // en ngOnInit, ese primer cargarFiltros()-via-ngOnChanges seleccionaba la
  // sucursal sin que nadie estuviera escuchando y list_bodegas quedaba vacio
  // para siempre en esa instancia - mismo bug ya encontrado y corregido en
  // filtrostock.component.ts, aplicado aca preventivamente.
  constructor(private filtrosState: MonitorcomprasFiltrosStateService) {
    this.SelectSucursalControl.valueChanges.subscribe(sucursal => {
      this.list_bodegas = sucursal?.list_bodegas || [];
      this.filtro.update(f => ({ ...f, id_sucursal: sucursal?.id ?? 0 }));
      // Al cambiar de sucursal reiniciamos la bodega elegida
      this.SelectBodegasControl.setValue('TODOS');
    });

    this.SelectBodegasControl.valueChanges.subscribe(bodega => {
      if (bodega && typeof bodega === 'object') {
        this.filtro.update(f => ({ ...f, id_bodega: bodega.id ?? 0 }));
      } else {
        this.filtro.update(f => ({ ...f, id_bodega: 0 }));
      }
    });
  }

  ngOnInit(): void {
    this.cargarFiltros();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['obj_filtros'] && this.obj_filtros) {
      this.cargarFiltros();
    }
  }

  cargarFiltros() {
    if (!this.obj_filtros) return;

    this.list_sucursal = this.obj_filtros.listsucursales || [];

    // Si ya habia una consulta previa de este reporte (el usuario cambio de
    // "Tipo de Informe" y volvio), se restaura tal cual quedo en vez del
    // default. Ver MonitorcomprasFiltrosStateService para el porque.
    const guardado = this.filtrosState.comprasRealizadas;
    if (guardado) {
      this.restaurarFiltrosGuardados(guardado);
      return;
    }

    // La sucursal arranca en la primera de la lista para que el combo de Bodegas se cargue solo
    if (!this.SelectSucursalControl.value && this.list_sucursal.length) {
      this.SelectSucursalControl.setValue(this.list_sucursal[0]);
    }
  }

  // Reaplica una seleccion de filtros guardada, respetando el mismo orden de
  // dependencias que el usuario seguiria a mano: primero Sucursal (dispara la
  // carga de Bodegas), recien ahi Bodega. Si algo guardado ya no existe en las
  // listas actuales (ej. se elimino esa bodega), cae a "TODOS" en vez de
  // fallar - el resto de los campos guardados se restaura igual.
  private restaurarFiltrosGuardados(guardado: FiltroComprasRealizadasState) {
    const sucursal = this.list_sucursal.find(s => s.id === guardado.sucursalId) ?? this.list_sucursal[0];
    if (sucursal) {
      this.SelectSucursalControl.setValue(sucursal);
    }

    const bodega = this.list_bodegas.find(b => b.id === guardado.filtro.id_bodega) ?? 'TODOS';
    this.SelectBodegasControl.setValue(bodega);

    this.articulosSeleccionados = guardado.articulosSeleccionados;
    this.proveedoresSeleccionados = guardado.proveedoresSeleccionados;
    this.filtro.update(f => ({
      ...f,
      fechaInicio: guardado.filtro.fechaInicio ?? new Date(),
      fechaFin: guardado.filtro.fechaFin ?? new Date(),
      articulos: this.articulosSeleccionados.map(a => a.idArticulo!),
      proveedores: this.proveedoresSeleccionados.map(p => p.idProveedor!)
    }));
  }

  enviarConsulta() {
    const f = this.filtro();
    this.alConsultar.emit(f);
    this.filtrosState.comprasRealizadas = {
      sucursalId: this.SelectSucursalControl.value?.id ?? null,
      filtro: { ...f },
      articulosSeleccionados: this.articulosSeleccionados,
      proveedoresSeleccionados: this.proveedoresSeleccionados
    };
  }

  // Reciben la lista completa cada vez que se agrega o quita un chip
  alCambiarArticulos(articulos: ArticuloSearch[]) {
    this.articulosSeleccionados = articulos;
    this.filtro.update(f => ({ ...f, articulos: articulos.map(a => a.idArticulo!) }));
  }

  alCambiarProveedores(proveedores: ProveedorSearch[]) {
    this.proveedoresSeleccionados = proveedores;
    this.filtro.update(f => ({ ...f, proveedores: proveedores.map(p => p.idProveedor!) }));
  }
}

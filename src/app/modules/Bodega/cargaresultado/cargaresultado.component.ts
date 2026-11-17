import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { modules_depencias } from '../../dependencias/modules_depencias.module';
import { ConfirmDialogComponent } from '../../resources/confirm-dialog/confirm-dialog.component';
import { CargaresultadoService } from 'src/app/core/services/Bodega/cargaresultado.service';
import { InventariofisicoService } from 'src/app/core/services/Bodega/inventariofisico.service';
import { NotificacionesService } from 'src/app/core/services/core/notificaciones.service';
import {
  AvanceConteo, EquipoAvance, EstadoLinea, FiltroDiferencias, InventarioAbiertoCombo, LineaDiferencia,
  ResultadoCargaConteo, ResumenDiferencias
} from 'src/app/core/interfaces/Bodega/CargaResultado';
import { SubcategoriaResumen } from 'src/app/core/interfaces/Bodega/InventarioFisico';

@Component({
  selector: 'app-cargaresultado',
  imports: [modules_depencias, RouterModule, ReactiveFormsModule, MatTooltipModule, MatProgressBarModule],
  templateUrl: './cargaresultado.component.html',
  styleUrl: './cargaresultado.component.scss'
})
export class CargaresultadoComponent implements OnInit {

  inventarios: InventarioAbiertoCombo[] = [];
  seleccionControl = new FormControl<number | null>(null);
  avance: AvanceConteo | null = null;

  columnasEquipos: string[] = ['equipo', 'responsable', 'integrantes', 'avance', 'estado', 'ultimaCarga', 'acciones'];

  // Resultado de la ultima carga (exito o lista de errores por fila)
  resultado: ResultadoCargaConteo | null = null;
  equipoResultado: number | null = null;

  procesando: boolean = false;
  aprobando: boolean = false;
  private equipoPendiente: number | null = null;

  // ---- Revision de diferencias
  filtroControl = new FormControl<FiltroDiferencias>('TODAS', { nonNullable: true });
  categoriaControl = new FormControl<number | null>(null);
  subcategoriaControl = new FormControl<number | null>(null);
  textoControl = new FormControl<string>('', { nonNullable: true });

  subcategoriasInventario: SubcategoriaResumen[] = [];
  difs: LineaDiferencia[] = [];
  resumen: ResumenDiferencias | null = null;
  totalDifs: number = 0;
  paginaDif: number = 0;
  sizeDif: number = 25;
  sizeOptions: number[] = [10, 25, 50, 100];
  cargandoDifs: boolean = false;

  readonly textoEstado: Record<EstadoLinea, string> = {
    SIN_CONTAR: 'Sin contar',
    CORRECTA: 'Correcta',
    RECONTEADA: 'Reconteada',
    FUERA_TOLERANCIA: 'Fuera de tolerancia',
    DENTRO_TOLERANCIA: 'Dentro de tolerancia'
  };

  @ViewChild('inputArchivo') inputArchivo!: ElementRef<HTMLInputElement>;

  constructor(
    private service: CargaresultadoService,
    private inventarioService: InventariofisicoService,
    private route: ActivatedRoute,
    private notificacion: NotificacionesService,
    private dialog: MatDialog
  ) { }

  ngOnInit(): void {
    // Cambiar de inventario reinicia todo (resultado, filtros y pagina).
    this.seleccionControl.valueChanges.subscribe(() => this.alCambiarInventario());

    this.filtroControl.valueChanges.subscribe(() => this.recargarDesdeInicio());
    this.subcategoriaControl.valueChanges.subscribe(() => this.recargarDesdeInicio());
    this.categoriaControl.valueChanges.subscribe(() => {
      this.subcategoriaControl.setValue(null, { emitEvent: false });
      this.recargarDesdeInicio();
    });
    this.textoControl.valueChanges.pipe(debounceTime(300), distinctUntilChanged())
      .subscribe(() => this.recargarDesdeInicio());

    // Solo se listan los inventarios en curso; uno cerrado unicamente aparece si se llega con
    // ?inventario=ID desde el paso 1 («Ver resultado»), y se muestra en solo lectura.
    const deUrl = Number(this.route.snapshot.queryParamMap.get('inventario')) || undefined;
    this.service.listCombo(deUrl).subscribe(data => {
      this.inventarios = data;
      const inicial = data.find(i => i.idTrans === deUrl) ?? (data.length === 1 ? data[0] : undefined);
      if (inicial) {
        this.seleccionControl.setValue(inicial.idTrans); // dispara alCambiarInventario
      }
    });
  }

  private alCambiarInventario(): void {
    this.resultado = null;
    this.filtroControl.setValue('TODAS', { emitEvent: false });
    this.categoriaControl.setValue(null, { emitEvent: false });
    this.subcategoriaControl.setValue(null, { emitEvent: false });
    this.textoControl.setValue('', { emitEvent: false });
    this.paginaDif = 0;
    this.subcategoriasInventario = [];

    const id = this.seleccionControl.value;
    if (!id) {
      this.avance = null;
      this.difs = [];
      this.resumen = null;
      return;
    }
    // Las subcategorias del inventario alimentan los filtros de categoria / subcategoria.
    this.inventarioService.getById(id).subscribe(inv => this.subcategoriasInventario = inv.subcategorias);
    this.cargarAvance();
  }

  cargarAvance(): void {
    const id = this.seleccionControl.value;
    if (!id) { return; }
    this.service.getAvance(id).subscribe(data => {
      this.avance = data;
      this.cargarDiferencias();
    });
  }

  porcentaje(e: EquipoAvance): number {
    return e.lineas > 0 ? Math.round((e.contadas / e.lineas) * 100) : 100;
  }

  get sinContar(): number {
    return this.avance ? this.avance.totalLineas - this.avance.totalContadas : 0;
  }

  get puedeCargar(): boolean {
    return !!this.avance && this.avance.estadoInventario !== 'CERRADO' && !this.procesando;
  }

  // ---------------------------------------------------------------- Excel
  descargarExcel(e: EquipoAvance): void {
    if (!this.avance) { return; }
    const { idTrans, nroDocum } = this.avance;
    this.service.descargarExcelEquipo(idTrans, e.nroEquipo).subscribe(blob =>
      this.guardarArchivo(blob, `inventario_${nroDocum}_equipo_${e.nroEquipo}.xlsx`));
  }

  descargarTodos(): void {
    if (!this.avance) { return; }
    const { idTrans, nroDocum } = this.avance;
    this.service.descargarExcelTodos(idTrans).subscribe(blob =>
      this.guardarArchivo(blob, `inventario_${nroDocum}_conteos.zip`));
  }

  private guardarArchivo(blob: Blob, nombre: string): void {
    const url = window.URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = nombre;
    enlace.click();
    window.URL.revokeObjectURL(url);
  }

  // ---------------------------------------------------------------- subida del conteo
  elegirArchivo(e: EquipoAvance): void {
    if (!this.puedeCargar) { return; }

    // Si el equipo ya cargo, volver a subir reemplaza su conteo: se pide confirmacion antes.
    if (e.fechaCarga) {
      this.dialog.open(ConfirmDialogComponent, {
        width: '380px',
        data: {
          titulo: 'Reemplazar conteo',
          mensaje: `El equipo ${e.nroEquipo} ya cargó su conteo. Si sube otro archivo se reemplaza lo anterior (y se descartan sus reconteos). ¿Continuar?`
        }
      }).afterClosed().subscribe(ok => { if (ok) { this.abrirSelector(e.nroEquipo); } });
      return;
    }
    this.abrirSelector(e.nroEquipo);
  }

  private abrirSelector(nroEquipo: number): void {
    this.equipoPendiente = nroEquipo;
    this.inputArchivo.nativeElement.value = '';
    this.inputArchivo.nativeElement.click();
  }

  onArchivoSeleccionado(event: Event): void {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0];
    const id = this.seleccionControl.value;
    if (!archivo || !id || this.equipoPendiente === null) { return; }

    const equipo = this.equipoPendiente;
    this.procesando = true;
    this.resultado = null;
    this.service.cargar(id, equipo, archivo).subscribe({
      next: (data) => {
        this.procesando = false;
        this.resultado = data;
        this.equipoResultado = equipo;
        if (data.status === 'success') {
          this.notificacion.showSuccess(data.message);
          this.cargarAvance();
          this.refrescarCombo();
        }
      },
      error: (err) => {
        console.error('Error cargando el conteo', err);
        this.notificacion.showError(err.error?.message || 'No se pudo cargar el archivo.');
        this.procesando = false;
      }
    });
  }

  // El estado del inventario puede cambiar (ABIERTO <-> CONTADO) tras una carga.
  private refrescarCombo(): void {
    const actual = this.seleccionControl.value ?? undefined;
    this.service.listCombo(actual).subscribe(data => this.inventarios = data);
  }

  // ---------------------------------------------------------------- finalizar
  finalizarConteo(): void {
    if (!this.avance) { return; }
    const pendientes = this.sinContar;
    const mensaje = pendientes > 0
      ? `Quedan ${pendientes} líneas sin contar. Si das por terminado el conteo, esas líneas no generarán ajuste. ¿Continuar?`
      : '¿Dar por terminado el conteo?';

    this.dialog.open(ConfirmDialogComponent, {
      width: '400px',
      data: { titulo: 'Terminar conteo', mensaje }
    }).afterClosed().subscribe(ok => {
      if (!ok) { return; }
      this.service.finalizar(this.avance!.idTrans).subscribe(() => {
        this.notificacion.showSuccess('Conteo terminado.');
        this.cargarAvance();
        this.refrescarCombo();
      });
    });
  }

  // ---------------------------------------------------------------- revision de diferencias
  get categoriasFiltro(): { id: number, nombre: string }[] {
    const vistas = new Map<number, string>();
    this.subcategoriasInventario.forEach(s => vistas.set(s.idCategoria, s.nomCategoria ?? ''));
    return Array.from(vistas, ([id, nombre]) => ({ id, nombre })).sort((a, b) => a.nombre.localeCompare(b.nombre));
  }

  get subcategoriasFiltro(): SubcategoriaResumen[] {
    const cat = this.categoriaControl.value;
    return this.subcategoriasInventario
      .filter(s => !cat || s.idCategoria === cat)
      .sort((a, b) => (a.nomSubcategoria ?? '').localeCompare(b.nomSubcategoria ?? ''));
  }

  get hayLotes(): boolean {
    return this.difs.some(d => !!d.codigoLote);
  }

  get columnasDifs(): string[] {
    const cols = ['articulo', 'barras'];
    if (this.hayLotes) { cols.push('lote'); }
    return [...cols, 'teorica', 'movimientos', 'contada', 'reconteo', 'diferencia', 'valor', 'estado'];
  }

  // Valores en dinero (el backend los manda como texto decimal): con signo "$" y negativo con "−".
  dinero(valor: number | string | null | undefined): string {
    if (valor === null || valor === undefined) { return '—'; }
    const numero = Number(valor);
    const absoluto = Math.abs(numero).toLocaleString('en-US', { maximumFractionDigits: 0 });
    return `${numero < 0 ? '−' : ''}$${absoluto}`;
  }

  // Vacio = se puede aprobar. Si no, el texto explica por que el boton esta deshabilitado.
  get motivoNoAprobar(): string {
    if (!this.avance || !this.resumen) { return 'Carga el conteo para poder aprobar.'; }
    if (this.avance.estadoInventario !== 'CONTADO') { return 'Termina el conteo para poder aprobar.'; }
    if (this.resumen.fueraTolerancia > 0) {
      return `Hay ${this.resumen.fueraTolerancia} líneas fuera de tolerancia sin reconteo.`;
    }
    return '';
  }

  // ---------------------------------------------------------------- aprobar (cierra el inventario)
  aprobar(): void {
    if (!this.avance || !this.resumen || this.motivoNoAprobar !== '') { return; }
    const r = this.resumen;
    const sinContar = r.sinContar;
    const mensaje =
      `Se generarán movimientos de stock en ${this.avance.nomBodega}: ` +
      `sobrantes +${r.sobrantesUnid} u (${this.dinero(r.sobrantesValor)}) y ` +
      `faltantes −${r.faltantesUnid} u (${this.dinero(r.faltantesValor)}). ` +
      (sinContar > 0 ? `${sinContar} líneas sin contar no generarán ajuste. ` : '') +
      'Al aprobar, el inventario se cierra y no se puede deshacer.';

    this.dialog.open(ConfirmDialogComponent, {
      width: '440px',
      data: { titulo: 'Aprobar inventario', mensaje, textoConfirmar: 'Aprobar y ajustar' }
    }).afterClosed().subscribe(ok => {
      if (!ok) { return; }
      this.aprobando = true;
      this.service.aprobar(this.avance!.idTrans, sinContar > 0).subscribe({
        next: (res) => {
          this.aprobando = false;
          this.notificacion.showSuccess(`Inventario cerrado: ${res.lineasAjustadas} líneas ajustadas.`);
          this.cargarAvance();
          this.refrescarCombo();
        },
        error: () => this.aprobando = false
      });
    });
  }

  etiquetaEstado(estado: EstadoLinea): string {
    return this.textoEstado[estado];
  }

  get neto(): number {
    return this.resumen ? this.resumen.sobrantesValor - this.resumen.faltantesValor : 0;
  }

  private recargarDesdeInicio(): void {
    this.paginaDif = 0;
    this.cargarDiferencias();
  }

  cargarDiferencias(): void {
    const id = this.seleccionControl.value;
    if (!id || !this.avance || this.avance.totalContadas === 0) {
      this.difs = [];
      this.resumen = null;
      this.totalDifs = 0;
      return;
    }
    this.cargandoDifs = true;
    this.service.getDiferencias(
      id, this.paginaDif, this.sizeDif, this.filtroControl.value,
      this.categoriaControl.value, this.subcategoriaControl.value, this.textoControl.value.trim() || null
    ).subscribe({
      next: (data) => {
        this.difs = data.content;
        this.totalDifs = data.totalElements;
        this.resumen = data.resumen;
        this.cargandoDifs = false;
      },
      error: () => this.cargandoDifs = false
    });
  }

  cambiarPaginaDif(event: PageEvent): void {
    this.paginaDif = event.pageIndex;
    this.sizeDif = event.pageSize;
    this.cargarDiferencias();
  }

  // Reconteo de una linea: vacio borra el reconteo. Se guarda al salir de la celda o con Enter.
  guardarReconteo(linea: LineaDiferencia, valor: string): void {
    const id = this.seleccionControl.value;
    if (!id || this.avance?.estadoInventario === 'CERRADO') { return; }

    const texto = valor.trim();
    let cantidad: number | null = null;
    if (texto !== '') {
      cantidad = Number(texto);
      if (!Number.isInteger(cantidad) || cantidad < 0) {
        this.notificacion.showError('El reconteo debe ser un número entero mayor o igual a 0.');
        this.cargarDiferencias();
        return;
      }
    }
    if (cantidad === linea.cantReconteo) { return; }

    this.service.guardarReconteo(id, linea.linea, cantidad).subscribe({
      next: () => this.cargarDiferencias(),
      error: () => this.cargarDiferencias()
    });
  }
}

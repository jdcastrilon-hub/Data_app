import { Component } from '@angular/core';
import { AbstractControl, FormArray, FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { FlexLayoutModule } from '@angular/flex-layout';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatRadioModule } from '@angular/material/radio';
import { MatTableDataSource } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { modules_depencias } from '../../../dependencias/modules_depencias.module';
import { ComboBodegaComponent } from '../../../resources/combo-bodega/combo-bodega.component';
import { BodegaCombo } from 'src/app/core/interfaces/Bodega/BodegaCombo';
import { NegocioCombo } from 'src/app/core/interfaces/Core/NegocioCombo';
import { EmpresaByNegocioCategorias } from 'src/app/core/interfaces/Core/EmpresaByNegocioCategorias';
import {
  ContadorInventario, InventarioFisicoCreate, InventarioFisicoDetalle, SubcategoriaResumen, TipoAlcanceInventario
} from 'src/app/core/interfaces/Bodega/InventarioFisico';
import { InventariofisicoService } from 'src/app/core/services/Bodega/inventariofisico.service';
import { ConfstockService } from 'src/app/core/services/Bodega/confstock.service';
import { EstadosService } from 'src/app/core/services/Bodega/estados.service';
import { NegocioServiceService } from 'src/app/core/services/General/negocio-service.service';
import { NotificacionesService } from 'src/app/core/services/core/notificaciones.service';

// Fila de la matriz del paso 2: o una categoria (agrupa) o una subcategoria (se asigna a un equipo).
interface FilaMatriz {
  tipo: 'cat' | 'sub';
  idCategoria: number;
  idSubcategoria?: number;
  nombre: string;
  articulos: number;
  subs: SubcategoriaResumen[];
}

interface ResumenEquipo {
  nroEquipo: number;
  responsable: string;
  integrantes: string[];
  subcategorias: number;
  articulos: number;
}

@Component({
  selector: 'form-inventariofisico',
  standalone: true,
  imports: [modules_depencias, ReactiveFormsModule, FlexLayoutModule, RouterModule, MatCheckboxModule,
    MatRadioModule, MatTooltipModule, ComboBodegaComponent],
  templateUrl: './form-inventariofisico.component.html',
  styleUrl: './form-inventariofisico.component.scss'
})
export class FormInventariofisicoComponent {

  //Variables generales
  formulario!: FormGroup;
  titulo_form: string = 'NUEVO INVENTARIO FÍSICO';
  isReadOnly: boolean = false;
  paso: 1 | 2 = 1;
  procesando: boolean = false;

  // input del combo de bodega (en modo nuevo no hay objeto previo)
  objeto: { idBodega?: number } = {};

  tiposAlcance: { valor: TipoAlcanceInventario, texto: string }[] = [
    { valor: 'BODEGA', texto: 'Toda la bodega' },
    { valor: 'CATEGORIA', texto: 'Por categorías' },
    { valor: 'SUBCATEGORIA', texto: 'Por subcategorías' }
  ];

  // Estado de stock a contar: el estado por defecto de Configuracion de Stock (no se elige aqui).
  estadoConfigurado: boolean = true;
  nomEstadoDefault: string = '';

  list_negocios: NegocioCombo[] = [];

  // Subcategorias contables de la bodega (resumen con alcance BODEGA): de aqui salen las opciones de los
  // selectores y, filtrando en pantalla, el resumen del alcance elegido - una sola consulta por cambio de filtro.
  base: SubcategoriaResumen[] = [];
  cargandoBase: boolean = false;

  // --- Paso 1: contadores y equipos ---
  contadoresArray!: FormArray;
  dataSourceContadores = new MatTableDataSource<AbstractControl>([]);
  nombreNuevoControl = new FormControl('');

  // --- Paso 2: matriz subcategoria -> equipo ---
  asignacion = new Map<number, number>();
  equipos: number[] = [];
  columnasMatriz: string[] = ['nombre', 'articulos'];
  dataSourceMatriz = new MatTableDataSource<FilaMatriz>([]);
  categoriasContraidas = new Set<number>();
  equipoRelleno = new FormControl<number | null>(null);

  // --- Modo ver ---
  detalle: InventarioFisicoDetalle | null = null;
  resumenEquiposDetalle: ResumenEquipo[] = [];
  columnasVerEquipos: string[] = ['equipo', 'responsable', 'integrantes', 'subcategorias', 'articulos'];
  columnasVerSubcategorias: string[] = ['categoria', 'subcategoria', 'equipo', 'articulos', 'lineas'];

  constructor(
    private fb: FormBuilder,
    private service: InventariofisicoService,
    private confstockService: ConfstockService,
    private estadosService: EstadosService,
    private negocioService: NegocioServiceService,
    private notificacion: NotificacionesService,
    private router: Router,
    private route: ActivatedRoute) { }

  ngOnInit(): void {
    this.contadoresArray = this.fb.array([]);
    this.formulario = this.fb.group({
      idBodega: [null, Validators.required],
      idNegocio: [null],
      tipoAlcance: ['BODEGA' as TipoAlcanceInventario, Validators.required],
      idsCategorias: [[] as number[]],
      idsSubcategorias: [[] as number[]],
      incluirSinExistencias: [false],
      observacion: ['', Validators.maxLength(250)],
      contadores: this.contadoresArray
    });

    this.isReadOnly = this.route.snapshot.url.some(segment => segment.path === 'view');

    this.route.paramMap.subscribe(params => {
      const id = params.get('id');
      if (id) {
        this.titulo_form = 'DETALLE INVENTARIO FÍSICO';
        this.cargarDetalle(Number(id));
      } else {
        this.cargarEstadoPorDefecto();
        this.cargarNegocios();
      }
    });
  }

  // ---------------------------------------------------------------- carga inicial

  // El inventario cuenta solo el estado por defecto configurado en Stock > Configuracion.
  private cargarEstadoPorDefecto(): void {
    this.confstockService.getConfStock().subscribe({
      next: (conf) => {
        this.estadoConfigurado = conf.idEstadoDefault != null;
        if (!this.estadoConfigurado) {
          return;
        }
        this.estadosService.listSelection().subscribe({
          next: (estados) => {
            this.nomEstadoDefault = estados.find(e => e.id === conf.idEstadoDefault)?.nomEstado ?? '';
          }
        });
        this.recargarBase();
      },
      error: (err) => console.error('Error cargando la configuración de stock', err)
    });
  }

  private cargarNegocios(): void {
    this.negocioService.listNegociosxCategoria().subscribe({
      next: (data: EmpresaByNegocioCategorias) => this.list_negocios = data.listnegocio ?? [],
      error: (err) => console.error('Error cargando negocios', err)
    });
  }

  private cargarDetalle(id: number): void {
    this.service.getById(id).subscribe({
      next: (data) => {
        this.detalle = data;
        this.resumenEquiposDetalle = this.armarResumenEquipos(data);
      },
      error: (err) => {
        console.error('Error al cargar el inventario:', err);
        this.router.navigate(['/inventariofisico']);
      }
    });
  }

  private armarResumenEquipos(data: InventarioFisicoDetalle): ResumenEquipo[] {
    const numeros = [...new Set(data.contadores.map(c => c.nroEquipo))].sort((a, b) => a - b);
    return numeros.map(n => {
      const miembros = data.contadores.filter(c => c.nroEquipo === n);
      const subs = data.subcategorias.filter(s => s.nroEquipo === n);
      return {
        nroEquipo: n,
        responsable: miembros.find(m => m.esResponsable)?.nombre ?? '',
        integrantes: miembros.filter(m => !m.esResponsable).map(m => m.nombre),
        subcategorias: subs.length,
        articulos: subs.reduce((suma, s) => suma + s.articulos, 0)
      };
    });
  }

  textoAlcance(tipo: string): string {
    return this.tiposAlcance.find(t => t.valor === tipo)?.texto ?? tipo;
  }

  // ---------------------------------------------------------------- paso 1: alcance

  recibirBodega(bodega: BodegaCombo): void {
    this.formulario.patchValue({ idBodega: bodega.id });
    this.recargarBase();
  }

  // Cambia bodega / negocio / "incluir sin existencias": se vuelve a pedir la base y se limpia lo
  // seleccionado que ya no exista en ella.
  recargarBase(): void {
    const idBodega = this.formulario.value.idBodega;
    if (!idBodega || !this.estadoConfigurado) {
      this.base = [];
      return;
    }
    this.cargandoBase = true;
    this.service.resumenAlcance({
      idBodega,
      tipoAlcance: 'BODEGA',
      idNegocio: this.formulario.value.idNegocio,
      incluirSinExistencias: this.formulario.value.incluirSinExistencias
    }).subscribe({
      next: (res) => {
        this.base = res.subcategorias;
        this.cargandoBase = false;
        const categorias = new Set(this.base.map(s => s.idCategoria));
        const subcategorias = new Set(this.base.map(s => s.idSubcategoria));
        this.formulario.patchValue({
          idsCategorias: (this.formulario.value.idsCategorias as number[]).filter(id => categorias.has(id)),
          idsSubcategorias: (this.formulario.value.idsSubcategorias as number[]).filter(id => subcategorias.has(id))
        });
        this.asignacion.forEach((_, idSub) => { if (!subcategorias.has(idSub)) { this.asignacion.delete(idSub); } });
      },
      error: (err) => {
        console.error('Error cargando el resumen del alcance', err);
        this.base = [];
        this.cargandoBase = false;
      }
    });
  }

  cambioTipoAlcance(): void {
    // Cada tipo de alcance parte de cero para no arrastrar una seleccion que ya no aplica.
    this.formulario.patchValue({ idsCategorias: [], idsSubcategorias: [] });
  }

  get categoriasBase(): { id: number, nombre: string }[] {
    const vistas = new Map<number, string>();
    this.base.forEach(s => vistas.set(s.idCategoria, s.nomCategoria ?? ''));
    return [...vistas.entries()].map(([id, nombre]) => ({ id, nombre }));
  }

  get gruposBase(): { idCategoria: number, nomCategoria: string, subcategorias: SubcategoriaResumen[] }[] {
    return this.categoriasBase.map(c => ({
      idCategoria: c.id,
      nomCategoria: c.nombre,
      subcategorias: this.base.filter(s => s.idCategoria === c.id)
    }));
  }

  // Subcategorias que quedan dentro del alcance elegido (siempre un subconjunto de la base).
  get alcance(): SubcategoriaResumen[] {
    const tipo = this.formulario.value.tipoAlcance as TipoAlcanceInventario;
    if (tipo === 'CATEGORIA') {
      const ids = new Set<number>(this.formulario.value.idsCategorias);
      return this.base.filter(s => ids.has(s.idCategoria));
    }
    if (tipo === 'SUBCATEGORIA') {
      const ids = new Set<number>(this.formulario.value.idsSubcategorias);
      return this.base.filter(s => ids.has(s.idSubcategoria));
    }
    return this.base;
  }

  get totalArticulosAlcance(): number {
    return this.alcance.reduce((suma, s) => suma + s.articulos, 0);
  }

  // ---------------------------------------------------------------- paso 1: contadores y equipos

  get contadores(): ContadorInventario[] {
    return this.contadoresArray.controls.map(c => c.value as ContadorInventario);
  }

  private refrescarTablaContadores(): void {
    this.dataSourceContadores.data = [...this.contadoresArray.controls];
  }

  agregarContador(): void {
    const nombre = (this.nombreNuevoControl.value ?? '').trim();
    if (!nombre) {
      this.notificacion.showError('Escribe el nombre del contador.');
      return;
    }
    if (this.contadores.some(c => c.nombre.trim().toLowerCase() === nombre.toLowerCase())) {
      this.notificacion.showError('Ese nombre ya está en la lista.');
      return;
    }
    // Entra en el mismo equipo que el contador anterior (o en el 1 si es el primero).
    const ultimo = this.contadores[this.contadores.length - 1];
    this.contadoresArray.push(this.fb.group({
      nombre: [nombre, [Validators.required, Validators.maxLength(80)]],
      nroEquipo: [ultimo ? ultimo.nroEquipo : 1],
      esResponsable: [false]
    }));
    this.nombreNuevoControl.setValue('');
    this.normalizarResponsables();
  }

  quitarContador(index: number): void {
    this.contadoresArray.removeAt(index);
    this.normalizarResponsables();
  }

  cambioEquipo(): void {
    this.normalizarResponsables();
  }

  marcarResponsable(index: number): void {
    const equipo = this.contadoresArray.at(index).value.nroEquipo;
    this.contadoresArray.controls.forEach((c, i) => {
      if (c.value.nroEquipo === equipo) {
        c.patchValue({ esResponsable: i === index });
      }
    });
    this.refrescarTablaContadores();
  }

  // Cada equipo debe tener exactamente un responsable: si no hay, queda el primero; si hay mas de uno, el primero.
  private normalizarResponsables(): void {
    const numeros = [...new Set(this.contadores.map(c => c.nroEquipo))];
    numeros.forEach(n => {
      const miembros = this.contadoresArray.controls.filter(c => c.value.nroEquipo === n);
      const primerResponsable = miembros.find(c => c.value.esResponsable) ?? miembros[0];
      miembros.forEach(c => {
        const debeSer = c === primerResponsable;
        if (c.value.esResponsable !== debeSer) {
          c.patchValue({ esResponsable: debeSer });
        }
      });
    });
    this.refrescarTablaContadores();
  }

  // Numeros de equipo existentes + uno nuevo, para el combo de la columna "Equipo".
  get opcionesEquipo(): { valor: number, texto: string }[] {
    const existentes = [...new Set(this.contadores.map(c => c.nroEquipo))].sort((a, b) => a - b);
    const siguiente = (existentes[existentes.length - 1] ?? 0) + 1;
    return [
      ...existentes.map(n => ({ valor: n, texto: `Equipo ${n}` })),
      { valor: siguiente, texto: 'Nuevo equipo' }
    ];
  }

  get equiposExistentes(): number[] {
    return [...new Set(this.contadores.map(c => c.nroEquipo))].sort((a, b) => a - b);
  }

  nombresEquipo(n: number): string {
    const miembros = this.contadores.filter(c => c.nroEquipo === n);
    return miembros.map(c => c.nombre).join(', ');
  }

  // ---------------------------------------------------------------- paso 1 -> paso 2

  private validarPaso1(): string | null {
    if (!this.estadoConfigurado) {
      return 'Falta configurar el estado por defecto en Stock > Configuración.';
    }
    if (!this.formulario.value.idBodega) {
      return 'Selecciona la bodega.';
    }
    if (this.alcance.length === 0) {
      return 'El alcance elegido no tiene artículos para contar.';
    }
    if (this.contadores.length === 0) {
      return 'Agrega al menos un contador.';
    }
    const nombres = this.contadores.map(c => (c.nombre ?? '').trim().toLowerCase());
    if (nombres.some(n => !n)) {
      return 'Hay contadores sin nombre.';
    }
    if (new Set(nombres).size !== nombres.length) {
      return 'Hay nombres de contadores repetidos.';
    }
    return null;
  }

  get puedeAvanzar(): boolean {
    return this.validarPaso1() === null;
  }

  irPaso2(): void {
    const problema = this.validarPaso1();
    if (problema) {
      this.notificacion.showError(problema);
      return;
    }
    this.equipos = this.equiposExistentes;

    // Se conservan las asignaciones cuyo equipo y subcategoria siguen existiendo.
    const enAlcance = new Set(this.alcance.map(s => s.idSubcategoria));
    this.asignacion.forEach((equipo, idSub) => {
      if (!enAlcance.has(idSub) || !this.equipos.includes(equipo)) {
        this.asignacion.delete(idSub);
      }
    });
    // Con un solo equipo no hay nada que decidir: todo es suyo.
    if (this.equipos.length === 1) {
      this.alcance.forEach(s => this.asignacion.set(s.idSubcategoria, this.equipos[0]));
    }
    this.equipoRelleno.setValue(this.equipos[0] ?? null);
    this.construirMatriz();
    this.paso = 2;
  }

  irPaso1(): void {
    this.paso = 1;
  }

  // ---------------------------------------------------------------- paso 2: matriz

  private construirMatriz(): void {
    this.columnasMatriz = ['nombre', 'articulos', ...this.equipos.map(n => 'eq' + n)];

    const filas: FilaMatriz[] = [];
    const porCategoria = new Map<number, SubcategoriaResumen[]>();
    this.alcance.forEach(s => porCategoria.set(s.idCategoria, [...(porCategoria.get(s.idCategoria) ?? []), s]));

    porCategoria.forEach((subs, idCategoria) => {
      filas.push({
        tipo: 'cat', idCategoria, nombre: subs[0].nomCategoria ?? '',
        articulos: subs.reduce((suma, s) => suma + s.articulos, 0), subs
      });
      if (!this.categoriasContraidas.has(idCategoria)) {
        subs.forEach(s => filas.push({
          tipo: 'sub', idCategoria, idSubcategoria: s.idSubcategoria,
          nombre: s.nomSubcategoria ?? '', articulos: s.articulos, subs: [s]
        }));
      }
    });
    this.dataSourceMatriz.data = filas;
  }

  alternarCategoria(idCategoria: number): void {
    if (this.categoriasContraidas.has(idCategoria)) {
      this.categoriasContraidas.delete(idCategoria);
    } else {
      this.categoriasContraidas.add(idCategoria);
    }
    this.construirMatriz();
  }

  asignarSubcategoria(idSubcategoria: number, equipo: number): void {
    this.asignacion.set(idSubcategoria, equipo);
  }

  asignarCategoria(fila: FilaMatriz, equipo: number): void {
    fila.subs.forEach(s => this.asignacion.set(s.idSubcategoria, equipo));
    this.construirMatriz();
  }

  esDeEquipo(fila: FilaMatriz, equipo: number): boolean {
    if (fila.tipo === 'sub') {
      return this.asignacion.get(fila.idSubcategoria!) === equipo;
    }
    return fila.subs.length > 0 && fila.subs.every(s => this.asignacion.get(s.idSubcategoria) === equipo);
  }

  // En una fila de categoria: algunas (pero no todas) sus subcategorias son de este equipo.
  esParcial(fila: FilaMatriz, equipo: number): boolean {
    if (fila.tipo !== 'cat') {
      return false;
    }
    const propias = fila.subs.filter(s => this.asignacion.get(s.idSubcategoria) === equipo).length;
    return propias > 0 && propias < fila.subs.length;
  }

  get sinAsignar(): number {
    return this.alcance.filter(s => !this.asignacion.has(s.idSubcategoria)).length;
  }

  asignarPendientes(): void {
    const equipo = this.equipoRelleno.value;
    if (equipo == null) {
      return;
    }
    this.alcance.filter(s => !this.asignacion.has(s.idSubcategoria))
      .forEach(s => this.asignacion.set(s.idSubcategoria, equipo));
    this.construirMatriz();
  }

  get resumenEquipos(): ResumenEquipo[] {
    return this.equipos.map(n => {
      const miembros = this.contadores.filter(c => c.nroEquipo === n);
      const subs = this.alcance.filter(s => this.asignacion.get(s.idSubcategoria) === n);
      return {
        nroEquipo: n,
        responsable: miembros.find(m => m.esResponsable)?.nombre ?? '',
        integrantes: miembros.filter(m => !m.esResponsable).map(m => m.nombre),
        subcategorias: subs.length,
        articulos: subs.reduce((suma, s) => suma + s.articulos, 0)
      };
    });
  }

  // ---------------------------------------------------------------- iniciar

  iniciar(): void {
    if (this.sinAsignar > 0) {
      this.notificacion.showError('Asigna un equipo a todas las subcategorías antes de iniciar.');
      return;
    }
    const tipo = this.formulario.value.tipoAlcance as TipoAlcanceInventario;
    const payload: InventarioFisicoCreate = {
      idBodega: this.formulario.value.idBodega,
      tipoAlcance: tipo,
      idsCategorias: tipo === 'CATEGORIA' ? this.formulario.value.idsCategorias : [],
      idsSubcategorias: tipo === 'SUBCATEGORIA' ? this.formulario.value.idsSubcategorias : [],
      idNegocio: this.formulario.value.idNegocio || null,
      incluirSinExistencias: this.formulario.value.incluirSinExistencias,
      observacion: (this.formulario.value.observacion ?? '').trim() || null,
      contadores: this.contadores.map(c => ({
        nombre: c.nombre.trim(), nroEquipo: c.nroEquipo, esResponsable: c.esResponsable
      })),
      asignaciones: this.alcance.map(s => ({
        idSubcategoria: s.idSubcategoria, nroEquipo: this.asignacion.get(s.idSubcategoria)!
      }))
    };

    this.procesando = true;
    this.service.iniciar(payload).subscribe({
      next: (res) => {
        this.procesando = false;
        this.notificacion.showSuccess(`Inventario N° ${res.nroDocum} iniciado: ${res.totalLineas} líneas congeladas.`);
        this.router.navigate(['/inventariofisico/view', res.idTrans]);
      },
      error: () => {
        // El mensaje lo muestra el interceptor/handler global.
        this.procesando = false;
      }
    });
  }

}

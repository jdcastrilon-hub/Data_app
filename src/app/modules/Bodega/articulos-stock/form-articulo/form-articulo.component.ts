import { Component, ViewChild } from '@angular/core';
import { FlexLayoutModule } from '@angular/flex-layout';
import { FormArray, FormBuilder, FormControl, FormGroup, FormsModule, NgForm, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatTableDataSource } from '@angular/material/table';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { EmpresaByNegocioCategorias } from 'src/app/core/interfaces/Core/EmpresaByNegocioCategorias';
import { NegocioCombo } from 'src/app/core/interfaces/Core/NegocioCombo';
import { Articulo } from 'src/app/core/models/Bodega/Articulo';
import { Categoria } from 'src/app/core/models/Bodega/Categoria';
import { CodigosBarra } from 'src/app/core/models/Bodega/CodigosBarra';
import { SubCategorias } from 'src/app/core/models/Bodega/SubCategorias';
import { TipoServicios } from 'src/app/core/models/Bodega/TipoServicios';
import { Unidad } from 'src/app/core/models/Bodega/Unidad';
import { TasaImpuesto } from 'src/app/core/models/Impuestos/TasaImpuesto';
import { Auditoria } from 'src/app/core/models/core/Auditoria';
import { ArticuloService } from 'src/app/core/services/Bodega/articulo.service';
import { ConfstockService } from 'src/app/core/services/Bodega/confstock.service';
import { UnidadService } from 'src/app/core/services/Bodega/unidad.service';
import { GrupoContableService } from 'src/app/core/services/Contabilidad/gruposcontables.service';
import { GrupoContableCombo } from 'src/app/core/interfaces/Contabilidad/GrupoContableCombo';
import { AuditoriaService } from 'src/app/core/services/core/auditoria.service';
import { NotificacionesService } from 'src/app/core/services/core/notificaciones.service';
import { NegocioServiceService } from 'src/app/core/services/General/negocio-service.service';
import { TasaImpuestoService } from 'src/app/core/services/impuestos/tasa-impuesto.service';
import { modules_depencias } from 'src/app/modules/dependencias/modules_depencias.module';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatDialog } from '@angular/material/dialog';
import { AuditoriaDialogComponent } from 'src/app/modules/resources/auditoria-dialog/auditoria-dialog.component';
import { PermisosStateService } from 'src/app/core/services/core/permisos-state.service';
import { ConfcomercialService } from 'src/app/core/services/Ventas/confcomercial.service';
import { ConfigPuertaArticulo, PuertaArticulo, PUERTAS_ARTICULO } from 'src/app/core/models/Bodega/PuertaArticulo';

@Component({
  selector: 'form-articulo',
  standalone: true,
  imports: [modules_depencias, ReactiveFormsModule, FlexLayoutModule, FormsModule, RouterModule, MatCheckboxModule, MatSlideToggleModule],
  templateUrl: './form-articulo.component.html',
  styleUrl: './form-articulo.component.scss'
})
export class FormArticuloComponent {
  formulario!: FormGroup;

  //parametros de entrada
  objeto!: Articulo;
  titulo_form !: string;
  isEditMode: boolean = false;
  isReadOnly: boolean = false;
  // Controla si se muestra el lapiz de "habilitar edicion" en modo vista -
  // se lee del cache en memoria de PermisosStateService (ya resuelto por el
  // guard/la lista antes de llegar aqui, no dispara una consulta nueva al API).
  puedeEditar: boolean = false;

  //Objecto de filtros
  objeto_filtro!: EmpresaByNegocioCategorias;
  
  //Negocios
  list_negocios: NegocioCombo[] = [];
  SelectNegocioControl = new FormControl<NegocioCombo | null>(null, Validators.required);

  // Categorias
  lista_categorias: Categoria[] = [];
  lista_Subcategorias: SubCategorias[] = [];
  SelectCategoriaControl = new FormControl<Categoria | null>(null, Validators.required);
  SelectSubCategoriaControl = new FormControl<SubCategorias | null>(null, Validators.required);

  // Puerta de entrada (Inventario o Servicios): sale del `data` de la ruta. Fija el tipo de producto (el
  // selector no se muestra), el permiso, las rutas y los titulos.
  puerta: PuertaArticulo = 'inventario';
  config: ConfigPuertaArticulo = PUERTAS_ARTICULO.inventario;

  //Tipos de producto
  list_productos: TipoServicios[] = [];
  SelecProductoControl = new FormControl<TipoServicios | null>(null, Validators.required);

  // El tipo de producto decide si el articulo mueve inventario. Un servicio (false) no lleva codigos de
  // barra ni datos de stock: el formulario esconde esas secciones y el backend crea el codigo automatico.
  get manejaInventario(): boolean {
    return this.SelecProductoControl.value?.manejaInventario !== false;
  }

  //Unidades
  list_unidades: Unidad[] = [];
  SelectUnidadControl = new FormControl<Unidad | null>(null, Validators.required);

  //Tipo Costeo
  list_TasaImpuesto: TasaImpuesto[] = [];
  SelectTasaImpuestoControl = new FormControl<TasaImpuesto | null>(null, Validators.required);

  //DataSource
  dataSourceCodigoBarras = new MatTableDataSource<FormGroup>();
  Columnas: string[] = ['codigo', 'nombre', 'estado', 'stock', 'actions'];

  // Capturamos la referencia del formulario del HTML
  @ViewChild('formDirective') formDirective!: NgForm;

  //constructor
  constructor(
    private fb: FormBuilder,
    private articuloService: ArticuloService,
    private negocioService: NegocioServiceService,
    private unidadSercice: UnidadService,
    private tasaImpuestoService: TasaImpuestoService,
    private notificacion: NotificacionesService,
    private logAuditoria: AuditoriaService,
    private router: Router,
    private route: ActivatedRoute,
    private dialog: MatDialog,
    private permisosState: PermisosStateService,
    private confstockService: ConfstockService,
    private grupoContableService: GrupoContableService,
    private confcomercialService: ConfcomercialService
  ) {
    this.objeto = new Articulo();
  }

  // Grupos contables de la empresa (perfil contable del articulo: cuentas de inventario, ingreso y costo). Opcional.
  list_gruposContables: GrupoContableCombo[] = [];

  // Interruptor "la empresa maneja lotes" (Configuracion de Stock). Apagado: el check
  // "Maneja Lote" no se muestra. No se puede apagar si ya hay articulos con lote.
  empresaManejaLotes = false;

  // Vuelve al listado. El filtro/pagina en el que se quedo la lista se restaura
  // desde ArticuloListStateService (no desde el historial del navegador: se puede
  // llegar a este formulario desde cualquier otra pantalla, no solo desde la lista).
  volver(): void {
    this.router.navigate([this.config.rutaBase]);
  }

  // Lapiz junto al boton de auditoria (solo visible en modo vista, y solo si
  // el usuario tiene permiso real de editar): navega a la ruta de edicion ya
  // existente en vez de habilitar los campos in-place, para reutilizar el
  // guard de permisos y mantener la URL coherente con el modo del formulario.
  editarArticulo(): void {
    this.router.navigate([this.config.rutaBase, 'edit', this.objeto.id_articulo]);
  }

  // m_confcomercial.precio_incluye_iva: el precio de un servicio se digita en la convencion de la lista de precios
  precioIncluyeIva = false;

  ngOnInit(): void {
    this.confcomercialService.getConfComercial().subscribe({
      next: (conf) => this.precioIncluyeIva = !!conf.precioIncluyeIva,
      error: (err) => console.error('Error cargando la configuracion comercial', err)
    });
    console.log("form Articulo")
    console.log(this.objeto)
    this.puerta = this.route.snapshot.data['puerta'] ?? 'inventario';
    this.config = PUERTAS_ARTICULO[this.puerta];
    this.puedeEditar = this.permisosState.tienePermiso(this.config.menuCodigo, 'EDITAR');
    this.grupoContableService.listCombo().subscribe(d => this.list_gruposContables = d);
    this.confstockService.getConfStock().subscribe({
      next: (conf) => this.empresaManejaLotes = conf.manejaLotes,
      error: (err) => console.error('Error cargando la configuración de stock', err)
    });
    //Se instancias las variables para el formulario
    this.formulario = this.fb.group({
      id_articulo: [this.objeto.id_articulo],
      idsubCategoria: [this.objeto.idsubCategoria, Validators.required],
      idCategoria: [this.objeto.idCategoria, Validators.required],
      // Ya no lo llena el usuario: lo asigna el backend (numerador por empresa) al crear
      codArticulo: [this.objeto.codArticulo],
      nomArticulo: [this.objeto.nomArticulo, Validators.required],
      idTipoService: [this.objeto.idTipoService, Validators.required],
      idNegocio: [this.objeto.idNegocio, Validators.required],
      // En desuso: siempre false (el "Activo" del formulario es activoComercial)
      activoStock: [false],
      activoComercial: [this.objeto.activoComercial ?? true],
      // Solo servicios: precio de venta en la lista general (vacio = precio por acuerdo, se define al vender)
      precio: [null, [Validators.min(0)]],
      manejaLote: [this.objeto.manejaLote ?? false],
      stockMin: [this.objeto.stockMin],
      stockMax: [this.objeto.stockMax],
      idRef: [this.objeto.idRef, Validators.required],
      idunidad: [this.objeto.idunidad, Validators.required],
      idGrupoContable: [this.objeto.idGrupoContable ?? null],
      idImpuesto: [this.objeto.idImpuesto, Validators.required],
      fechaMod: [this.objeto.fechaMod],
      codigosBarra: this.fb.array([]),
      logs: this.fb.array([]),
    });

    // Al cambiar el tipo se acomoda la seccion de codigos de barra (ver sincronizarCodigosConTipo)
    this.SelecProductoControl.valueChanges.subscribe(() => this.sincronizarCodigosConTipo());

    // No se usa formulario.disable(): los inputs de texto usan [readonly] en la
    // plantilla (se ven normales, no apagados/grises). Los selects y el checkbox
    // son la excepción: HTML no tiene un "readonly" real para ellos, así que esos
    // controles sí se deshabilitan individualmente.
    this.isReadOnly = this.route.snapshot.url.some(segment => segment.path === 'view');
    if (this.isReadOnly) {
      this.formulario.get('activoComercial')?.disable();
      this.formulario.get('manejaLote')?.disable();
      this.SelectNegocioControl.disable();
      this.SelectCategoriaControl.disable();
      this.SelectSubCategoriaControl.disable();
      this.SelecProductoControl.disable();
      this.SelectUnidadControl.disable();
      this.SelectTasaImpuestoControl.disable();
      this.formulario.get('idGrupoContable')?.disable();
    }

    //Validacion si es modo edicion o nuevo
    this.route.paramMap.subscribe(params => {
      const id = params.get('id'); // Obtener el valor del parámetro 'id'

      if (id) {
        // Si hay un ID, estamos en modo Edición
        console.log("Edicion")
        console.log(id)
        this.isEditMode = true;
        this.titulo_form = this.isReadOnly ? this.config.tituloDetalle : this.config.tituloEdicion
        this.ModoEdicion(Number(id));

      } else {
        // Si no hay ID (p. ej., si usas esta misma ruta para crear), estamos en modo Nuevo
        console.log("Nuevo")
        this.isEditMode = false;
        this.titulo_form = this.config.tituloNuevo
        //Carga Nefgocios
        this.cargarNegocios();
        //Carga unidades
        this.cargaUnidades();
        //Carga de impuestos
        this.cargaTasaImpuesto();
        //Carga linea vacia
        this.agregarCodigoBarra();

        // Escuchar cambios en Codigo Stock
        this.formulario.get('codArticulo')?.valueChanges.subscribe(nuevoValor => {
          this.actualizarPrimeraLinea('codigo', 'codBarra', nuevoValor);
        });

        // Escuchar cambios en Nombre Articulo
        this.formulario.get('nomArticulo')?.valueChanges.subscribe(nuevoValor => {
          this.actualizarPrimeraLinea('referencia', 'nomBarra', nuevoValor);
        });

      }

      //Subcribir los cambios al selecionar la categoria
      this.SelectCategoriaControl.valueChanges.subscribe(categoria => {
        if (categoria) {
          this.lista_Subcategorias = categoria.subCategorias;
        } else {
          this.lista_Subcategorias = []; // Limpiar si no hay categoría seleccionada
        }
      });

      // Un articulo nuevo nace activo (en edicion el valor lo carga ModoEdicion)
      if (!this.isEditMode) {
        this.formulario.get('activoComercial')?.setValue(true);
      }



    });

  }

  /**
   * Metodo para cargar la informacion del articulo por el (id)
   * @returns No tiene return
   */
  ModoEdicion(id: number): void {
    console.log("ModoEdicion");
    //llama el API para recuperar el objecto categoria

    this.articuloService.getArticuloById(id).subscribe(
      (data: Articulo) => {
        console.log("Respuesta API");
        console.log(data);
        this.objeto = data; // Cargar la data de la categoría en el formulario
        this.formulario.get('id_articulo')?.patchValue(data.id_articulo);
        this.formulario.get('codArticulo')?.patchValue(data.codArticulo);
        this.formulario.get('nomArticulo')?.patchValue(data.nomArticulo);
        this.formulario.get('idNegocio')?.patchValue(data.idNegocio);
        this.formulario.get('idCategoria')?.patchValue(data.idCategoria);
        this.formulario.get('idsubCategoria')?.patchValue(data.idsubCategoria);
        this.formulario.get('idunidad')?.patchValue(data.idunidad);
        this.formulario.get('idTipoService')?.patchValue(data.idTipoService);
        this.formulario.get('idImpuesto')?.patchValue(data.idImpuesto);
        this.formulario.get('activoComercial')?.patchValue(data.activoComercial ?? true);
        this.formulario.get('precio')?.patchValue(data.precio ?? null);
        this.formulario.get('manejaLote')?.patchValue(data.manejaLote);
        this.formulario.get('stockMin')?.patchValue(data.stockMin);
        this.formulario.get('stockMax')?.patchValue(data.stockMax);
        this.formulario.get('idGrupoContable')?.patchValue(data.idGrupoContable ?? null);
        this.cargarLogsExistentes(data.logs);

        //Cargas
        this.cargarNegocios();
        this.cargaUnidades();
        this.cargaTasaImpuesto();

        //Carga de codigos de barra
        console.log("codigos de barra")
        //arreglo temporal para cargar los codigos de barra
        const idsTemporales: string[] = [];
        data.codigosBarra.forEach((det: any) => {
          console.log(det)
          let codigobarra: CodigosBarra = {
            idCodBarra: det.idCodBarra,
            idArticulo: det.idArticulo,
            codBarra: det.codBarra,
            nomBarra: det.nomBarra,
            estado: true,
            stock: 0,
            movimientos: 0,
            registro_nuevo: false //ya esta cargado en la base de datos
          }
          if (det.idCodBarra) {
            //Añadir id al arreglo
            idsTemporales.push(det.idCodBarra.toString());
          }
          this.agregarCodigoBarra(codigobarra);
        })

        //Validamos si el arreglo esta vacio , de ser asi agregamos una linea vacia , si esta lleno consultamos el stock de los codigos de barra
        if (this.getCodigosBarra.length === 0) {
          console.log("El arreglo está vacío");
          this.agregarCodigoBarra();
        } else {
          const cadenaFinal = idsTemporales.join('-');
          this.actualizarStocksMasivo(this.objeto.id_articulo!, cadenaFinal);
        }

      },
      error => {
        console.error('Error al cargar la categoría:', error);
        // Opcional: Redirigir si el ID es inválido o no existe
        this.router.navigate(['/categorias']);
      }
    );

  }

  private actualizarPrimeraLinea(campo: string, columna: string, valor: any) {
    const primeraLinea = this.getCodigosBarra.at(0);
    if (primeraLinea) {
      // emitEvent: false evita que se disparen otros eventos innecesarios
      primeraLinea.get(columna)?.setValue(valor, { emitEvent: false });
    }
  }

  //Actualizar srtock y costo 
  actualizarStocksMasivo(id_articulo: number, cadena: string): void {
    console.log("actualizarStocksMasivo");

    this.articuloService.ActualizarStock(id_articulo, cadena).subscribe({
      next: (data: any[]) => {
        console.log(data);
        data.forEach(info => {
          // Buscar la fila correspondiente en el FormArray
          const fila = this.getCodigosBarra.controls.find(f =>
            f.get('idCodBarra')?.value === info.idcodbarra
          );

          //Si encuentra fila actualiza el registro
          if (fila) {
            console.log("encontro fila")
            fila.patchValue({
              stock: info.stock,
              movimientos: info.movimientos
            }, { emitEvent: false });
          }
        });
      }
    });

  }

  //Metodo para cargar lista de negocios y sus categorias.
  cargarNegocios(): void {
    this.negocioService.listNegociosxCategoria().subscribe({
      next: (data) => {
        this.objeto_filtro = data
        this.list_negocios = this.objeto_filtro.listnegocio!;
        this.lista_categorias = this.objeto_filtro.listCategorias!;
        this.list_productos = this.objeto_filtro.tipoproductos!;
        console.log(data)

        //Evento Edicion
        if (this.isEditMode) {
          console.log("edit cargarNegocios")

          const objnegocio = this.list_negocios.find(
            neg => neg.idNegocio === this.objeto?.idNegocio
          );
          if (objnegocio) {
            this.SelectNegocioControl.setValue(objnegocio);
          }

          const categoriaEncontrada = this.lista_categorias.find(
            cat => cat.id === this.objeto?.idCategoria
          );
          if (categoriaEncontrada) {
            this.SelectCategoriaControl.setValue(categoriaEncontrada);
            //Buscar SubCategoria.
            const subcategoriaEncontrada = categoriaEncontrada.subCategorias!.find(
              sub => sub.id === this.objeto?.idsubCategoria
            );

            if (subcategoriaEncontrada) {
              this.SelectSubCategoriaControl.setValue(subcategoriaEncontrada)
            }
          }

          //Carga tipo producto.
          const objtipo = this.list_productos!.find(
            tipo => tipo.id === this.objeto?.idTipoService
          );

          if (objtipo) {
            this.SelecProductoControl.setValue(objtipo)
            // El articulo es de la otra puerta (ej. un servicio abierto desde /articulos): se lleva a la suya
            if ((objtipo.manejaInventario !== false) !== this.config.manejaInventario) {
              const otra = PUERTAS_ARTICULO[this.puerta === 'inventario' ? 'servicio' : 'inventario'];
              this.router.navigate([otra.rutaBase, this.isReadOnly ? 'view' : 'edit', this.objeto.id_articulo], { replaceUrl: true });
            }
          }

        } else {
          const unicoregistro = this.list_negocios[0];
          this.SelectNegocioControl.setValue(unicoregistro);

          // El tipo lo fija la puerta: Inventario crea productos, Servicios crea servicios
          const candidatos = this.list_productos.filter(t => (t.manejaInventario !== false) === this.config.manejaInventario);
          const tipoNuevo = candidatos.find(t => t.codServicio === 'Producto') ?? candidatos[0];
          if (tipoNuevo) {
            this.SelecProductoControl.setValue(tipoNuevo);
          } else {
            this.notificacion.showError(this.config.manejaInventario
              ? 'La empresa no tiene un tipo de producto que maneje inventario.'
              : 'La empresa no tiene el tipo de producto Servicio.');
          }
        }

        // Si la empresa solo maneja un negocio, se deja visible pero bloqueado
        // (el usuario sabe que existe, pero no hay nada que decidir ahi).
        if (this.list_negocios.length === 1) {
          this.SelectNegocioControl.disable();
        }
      },
      error: (err) => {
        console.error('Error cargando negocio', err);
      }
    });
  }

  //Metodo para cargar lista de unidades
  cargaUnidades(): void {
    this.unidadSercice.list().subscribe({
      next: (data) => {
        this.list_unidades = data;
        // Si es metodo edicion y tengo una empresa cargada.
        //La busco en la lista que me retorno el API
        if (this.isEditMode) {
          console.log("edit")
          const unidad = this.list_unidades.find(
            uni => uni.id === this.objeto?.idunidad
          );
          if (unidad) {
            this.SelectUnidadControl.setValue(unidad);
          }
        } else {
          const unicoregistro = this.list_unidades[0];
          this.SelectUnidadControl.setValue(unicoregistro);
        }
      },
      error: (err) => {
        console.error('Error cargando empresas', err);
      }
    });
  }

  cargaTasaImpuesto(): void {
    this.tasaImpuestoService.list().subscribe({
      next: (data) => {
        this.list_TasaImpuesto = data;

        if (this.isEditMode) {
          console.log("edit")
          const impuesto = this.list_TasaImpuesto.find(
            imp => imp.id === this.objeto?.idImpuesto
          );
          if (impuesto) {
            this.SelectTasaImpuestoControl.setValue(impuesto);
          }
        } else {
          const unicoregistro = this.list_TasaImpuesto[0];
          this.SelectTasaImpuestoControl.setValue(unicoregistro);
        }

      },
      error: (err) => {
        console.error('Error cargando empresas', err);
      }
    });
  }

  get getCodigosBarra(): FormArray {
    return this.formulario.get('codigosBarra') as FormArray;
  }

  // Con un tipo que no maneja inventario (servicio) la seccion de codigos de barra se esconde y el FormArray
  // se deshabilita para que sus "Codigo obligatorio" no bloqueen el guardado. No se borran las filas: si el
  // usuario vuelve a un tipo con inventario recupera lo que habia. El backend ignora los codigos de un servicio.
  private sincronizarCodigosConTipo(): void {
    if (!this.manejaInventario) {
      this.getCodigosBarra.disable({ emitEvent: false });
    } else if (!this.isReadOnly) {
      this.getCodigosBarra.enable({ emitEvent: false });
    }
  }

  //agregar lista de codigos de barra
  agregarCodigoBarra(data?: Partial<CodigosBarra>) {
    console.log("agregarCodigoBarra");
    console.log(data)
    const subCat = this.fb.group({
      idCodBarra: [data?.idCodBarra || null],
      idArticulo: [data?.idArticulo || null],
      //codEmp: [data?.codEmp || ''],
      codBarra: [data?.codBarra || '', Validators.required],
      nomBarra: [data?.nomBarra || '', Validators.required],
      estado: [data?.estado ?? true, Validators.required],
      stock: [data?.stock || 0, Validators.required],
      movimientos: [data?.movimientos || 0, Validators.required],
      registro_nuevo: [data?.registro_nuevo ?? true, Validators.required],
    });
    if (this.isReadOnly) {
      // El toggle de "estado" no tiene un readonly nativo, así que se deshabilita puntualmente
      subCat.get('estado')?.disable();
    }
    this.getCodigosBarra.push(subCat);
    this.dataSourceCodigoBarras.data = this.getCodigosBarra.controls as FormGroup[];
  }

  //eliminar codigo de barra
  eliminarCodigoBarra(index: number): void {
    //Capturamos el objecto de la fila
    const fila = this.getCodigosBarra.at(index) as FormGroup;

    // 2. Extraemos el objeto movimientos
    const objecto = fila.get('movimientos')?.value;

    //Si el codigo de barra a tenido algun movimiento de stock no se puede eliminar.
    if (objecto > 0) {
      this.notificacion.showError('No se puede eliminar el codigo de barra porque tiene movimintos en el stock');
      return;
    }

    this.getCodigosBarra.removeAt(index);
    this.dataSourceCodigoBarras.data = this.getCodigosBarra.controls as FormGroup[];

    if (this.getCodigosBarra.length == 0) {
      this.agregarCodigoBarra();
    }
  }

  // Carga el historial de auditoria ya existente en el FormArray, para que al editar
  // se acumule (en vez de que agregarLogAuditoria() sobrescriba todo el historial).
  cargarLogsExistentes(logs: Auditoria[]): void {
    const logsArray = this.formulario.get('logs') as FormArray;
    logsArray.clear();
    (logs ?? []).forEach(log => {
      logsArray.push(this.fb.group({
        operacion: [log.operacion],
        usuario_mod: [log.usuario_mod],
        fecha_mod: [log.fecha_mod]
      }));
    });
  }

  // Muestra en un dialogo el historial de auditoria del registro actual
  verHistorialAuditoria(): void {
    const dialogRef = this.dialog.open(AuditoriaDialogComponent, {
      width: '500px',
      data: {
        titulo: `Historial de Auditoría - ${this.objeto.codArticulo}`,
        logs: this.formulario.get('logs')?.value
      }
    });

    // Material devuelve el foco al boton que abrio el dialogo al cerrarlo (accesibilidad),
    // lo que deja el icono con el resaltado de "enfocado" pegado visualmente.
    dialogRef.afterClosed().subscribe(() => {
      (document.activeElement as HTMLElement)?.blur();
    });
  }

  // Método para agregar el log al FormArray
  agregarLogAuditoria() {
    // 1. Obtienes el objeto de log ya completo y formateado del servicio
    const logData = this.logAuditoria.generarLog(!this.isEditMode ? 'Nuevo' : 'Edicion');

    // 2. Creas un nuevo FormGroup usando la data
    const auditoriaGroup = this.fb.group({
      operacion: [logData.operacion],
      usuario_mod: [logData.usuario_mod],
      fecha_mod: [logData.fecha_mod]
    });

    // 3. Lo añades al FormArray
    const logsArray = this.formulario.get('logs') as FormArray;
    logsArray.push(auditoriaGroup);
  }

  enviarFormulario() {
    //Asignacion de campos en cabezal
    console.log("enviarFormulario");
    this.formulario.patchValue({
      idCategoria: this.SelectCategoriaControl.value?.id,
      idsubCategoria: this.SelectSubCategoriaControl.value?.id,
      idNegocio: this.SelectNegocioControl.value?.idNegocio,
      idunidad: this.SelectUnidadControl.value?.id,
      idImpuesto: this.SelectTasaImpuestoControl.value?.id,
      idTipoService: this.SelecProductoControl.value?.id,
      fechaMod: new Date().toISOString(),
      idRef: 0
    });
    console.log(this.formulario.getRawValue());
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched(); // Para mostrar errores visualmente
      return; // Detiene la ejecución si el formulario no es válido
    }
    //Auditoria
    this.agregarLogAuditoria();
    console.log("final")
    console.log(this.formulario.getRawValue());



    if (this.isEditMode) {
      //Evento Edicion
      console.log("api ediccion");

      this.articuloService.update(this.formulario.getRawValue()).subscribe({
        next: (ObjectSave) => {
          console.log(ObjectSave);
          this.notificacion.showSuccess('¡Articulo actualizado con éxito!');
        },
        error: (err) => {
          console.error('Error al guardar:', err);
          this.notificacion.showError(err.error?.message || 'No se pudo editar el articulo.');
        }
      });

    } else {
      //Evento nuevo
      this.articuloService.save(this.formulario.getRawValue()).subscribe({
        next: (ObjectSave) => {
          console.log(ObjectSave);
          this.notificacion.showSuccess('¡Articulo guardado con éxito!');
          //Limpiar el formulario
          this.resetCampos();
        },
        error: (err) => {
          console.error('Error al guardar:', err);
          this.notificacion.showError(err.error?.message || 'No se pudo guardar el articulo.');
        }
      });
    }
  }

  resetCampos() {
    this.objeto = new Articulo();
    this.formDirective.resetForm();
    const logsArray = this.formulario.get('logs') as FormArray;
    logsArray.clear();
    // resetForm() deja en null los demas controles: se restauran los valores
    // iniciales y las filas de codigos de barra se reemplazan por una nueva.
    this.formulario.get('activoStock')?.setValue(false);
    this.formulario.get('activoComercial')?.setValue(true);
    this.formulario.get('manejaLote')?.setValue(false);
    this.getCodigosBarra.clear();
    this.agregarCodigoBarra();
    this.sincronizarCodigosConTipo();
  }

}

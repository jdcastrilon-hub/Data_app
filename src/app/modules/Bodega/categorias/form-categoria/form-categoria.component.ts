import { Component, ViewChild } from '@angular/core';
import { modules_depencias } from '../../../dependencias/modules_depencias.module';
import { FormArray, FormBuilder, FormGroup, FormsModule, NgForm, ReactiveFormsModule, Validators } from '@angular/forms';
import { FlexLayoutModule } from '@angular/flex-layout';
import { Categoria } from '../../../../core/models/Bodega/Categoria';
import { MatTableDataSource } from '@angular/material/table';
import { AuditoriaService } from '../../../../core/services/core/auditoria.service';
import { Auditoria } from '../../../../core/models/core/Auditoria';
import { SubCategorias } from '../../../../core/models/Bodega/SubCategorias';
import { CategoriaService } from '../../../../core/services/Bodega/categoria.service';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { NotificacionesService } from 'src/app/core/services/core/notificaciones.service';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog } from '@angular/material/dialog';
import { AuditoriaDialogComponent } from 'src/app/modules/resources/auditoria-dialog/auditoria-dialog.component';
import { LoginService } from 'src/app/core/services/core/login.service';

@Component({
  selector: 'form-categoria',
  imports: [modules_depencias, ReactiveFormsModule, FlexLayoutModule, FormsModule, RouterModule, MatCheckboxModule],
  templateUrl: './form-categoria.component.html',
  styleUrl: './form-categoria.component.scss'
})
export class FormCategoriaComponent {
  formulario!: FormGroup;

  //parametros de entrada
  objeto!: Categoria;
  isEditMode: boolean = false;
  isReadOnly: boolean = false;
  titulo_form !: string;


  //Parametros del formulario
  selectedValue!: string;
  dataSource = new MatTableDataSource<FormGroup>();

  // En creación todas las subcategorías son nuevas (ninguna tiene código
  // todavía) - se oculta la columna entera en vez de mostrarla vacía fila por
  // fila, para no confundir. En edición conviven filas ya asignadas y filas
  // nuevas recién agregadas, así que ahí la columna se mantiene.
  get columnasSubcategorias(): string[] {
    return this.isEditMode ? ['id', 'name', 'actions'] : ['name', 'actions'];
  }

  // Capturamos la referencia del formulario del HTML
  @ViewChild('formDirective') formDirective!: NgForm;

  //constructor
  constructor(
    private fb: FormBuilder,
    private logAuditoria: AuditoriaService,
    private categoriaService: CategoriaService,
    private router: Router,
    private route: ActivatedRoute,
    private notificacion: NotificacionesService,
    private dialog: MatDialog,
    private loginService: LoginService
  ) {
    this.objeto = new Categoria();
  }

  // Vuelve al listado. El filtro/pagina en el que se quedo la lista se restaura
  // desde CategoriaListStateService (no desde el historial del navegador: se puede
  // llegar a este formulario desde cualquier otra pantalla, no solo desde la lista).
  volver(): void {
    this.router.navigate(['/categorias']);
  }

  ngOnInit(): void {

    //Se instancias las variables para el formulario
    this.formulario = this.fb.group({
      codCategoria: [this.objeto.codCategoria],
      nomCategoria: [this.objeto.nomCategoria, Validators.required],
      // No se selecciona: siempre es la empresa de la sesion actual.
      idEmpresa: [this.objeto.idEmpresa],
      estado: [this.objeto.estado, { nonNullable: true }],
      fechaMod: [this.objeto.fechaMod],
      subCategorias: this.fb.array([]),
      logs: this.fb.array([]),
      id: [this.objeto.id]
    });

    // No se usa formulario.disable(): los inputs de texto usan [readonly] en la
    // plantilla (se ven normales, no apagados/grises). El checkbox "estado" es la
    // excepción: HTML no tiene un "readonly" real para el, así que ese control si
    // se deshabilita individualmente.
    this.isReadOnly = this.route.snapshot.url.some(segment => segment.path === 'view');
    if (this.isReadOnly) {
      this.formulario.get('estado')?.disable();
    }

    //Validacion si es modo edicion o nuevo
    this.route.paramMap.subscribe(params => {
      const id = params.get('id'); // Obtener el valor del parámetro 'id'

      if (id) {
        // Si hay un ID, estamos en modo Edición
        console.log("Edicion")
        this.isEditMode = true;
        this.titulo_form = this.isReadOnly ? "DETALLE CATEGORIA" : "ACTUALIZACION DE CATEGORIAS";
        this.ModoEdicion(Number(id)); // Llama al método de carga
        this.formulario.get('estado')?.setValue(this.objeto.estado);
      } else {
        // Si no hay ID (p. ej., si usas esta misma ruta para crear), estamos en modo Nuevo
        console.log("Nuevo")
        this.isEditMode = false;
        this.objeto = new Categoria();
        this.titulo_form = "REGISTRO DE CATEGORIAS";
        this.formulario.get('estado')?.setValue(true);
        this.formulario.get('idEmpresa')?.patchValue(this.loginService.getIdEmpresaActual());
        // Si es nuevo, agrega una fila vacía
        this.agregarSubCategoria();
      }
    });


  }

  //Metodo para cargar la categoria , que viene para edicion
  ModoEdicion(id: number): void {
    //llama el API para recuperar el objecto categoria
    this.categoriaService.getCategoriaById(id).subscribe(
      (data: Categoria) => {
        console.log(data);
        this.objeto = data; // Cargar la data de la categoría en el formulario
        this.formulario.get('codCategoria')?.patchValue(data.codCategoria);
        this.formulario.get('nomCategoria')?.patchValue(data.nomCategoria);
        this.formulario.get('idEmpresa')?.patchValue(data.idEmpresa);
        this.formulario.get('estado')?.patchValue(data.estado);
        this.formulario.get('id')?.patchValue(data.id);

        // Se carga el log acumulado en el objecto.
        const logsFormArray = new FormArray<FormGroup>([]);
        if (data.logs?.length) { // Usamos data.logs directamente
          data.logs.forEach((log: Auditoria) => {
            logsFormArray.push(this.fb.group({
              operacion: [log.operacion],
              usuario_mod: [log.usuario_mod],
              fecha_mod: [log.fecha_mod]
            }));
          });
        }
        this.formulario.setControl('logs', logsFormArray);

        // Cargo SubCategorias de la categoria
        this.objeto.subCategorias.forEach((sub) => {
          this.agregarSubCategoria(sub);
        });
      },
      error => {
        console.error('Error al cargar la categoría:', error);
        // Opcional: Redirigir si el ID es inválido o no existe
        this.router.navigate(['/categorias']);
      }
    );
  }


  //agregar lista de subCategorias
  agregarSubCategoria(data?: Partial<SubCategorias>) {
    const subCat = this.fb.group({
      id: [data?.id || null],
      //codEmp: [data?.codEmp || ''],
      // Ya no lo escribe el usuario: lo asigna el backend (numerador propio
      // de esta categoria) al guardar - queda vacio hasta entonces.
      codSubCategoria: [data?.codSubCategoria || ''],
      nomSubCategoria: [data?.nomSubCategoria || '', Validators.required],
      tieneArticulos: [data?.tieneArticulos || false, Validators.required],
    });
    this.subCategorias.push(subCat);
    this.dataSource.data = this.subCategorias.controls as FormGroup[];
  }

  //eliminar subCategoria
  eliminarSubCategoria(index: number): void {
    //Capturamos el objecto de la fila
    const fila = this.subCategorias.at(index) as FormGroup;

    // 2. Extraemos el objeto movimientos
    const objecto = fila.get('tieneArticulos')?.value;

    //Si el codigo de barra a tenido algun movimiento de stock no se puede eliminar.
    if (objecto) {
      this.notificacion.showError('No se puede eliminar porque ya tiene relacionado articulos');
      return;
    }
    this.subCategorias.removeAt(index);
    this.dataSource.data = this.subCategorias.controls as FormGroup[]; // ⚠️ Actualiza la tabla
  }

  // Muestra en un dialogo el historial de auditoria del registro actual
  verHistorialAuditoria(): void {
    const dialogRef = this.dialog.open(AuditoriaDialogComponent, {
      width: '500px',
      data: {
        titulo: `Historial de Auditoría - ${this.objeto.codCategoria}`,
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

  get subCategorias(): FormArray {
    return this.formulario.get('subCategorias') as FormArray;
  }

  //Enviar Datos al formulario prinicipal para consumir el API
  enviarFormulario() {
    console.log("enviarFormulario");
    //Asignacion de campos en cabezal
    this.formulario.patchValue({
      estado: this.formulario.get('estado')?.value ?? false,
      fechaMod: new Date().toISOString()
    });
    console.log("enviarFormulario");
    console.log('¿Formulario válido?', this.formulario.valid);
    console.log('Errores:', this.formulario.errors);
    console.log('Estado completo:', this.formulario);

    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched(); // Para mostrar errores visualmente
      return; // Detiene la ejecución si el formulario no es válido
    }

    //Auditoria
    this.agregarLogAuditoria();
    console.log("OBJECTO");
    console.log(this.formulario.getRawValue());



    if (this.isEditMode) {
      //Evento Edicion
      this.categoriaService.update(this.formulario.value).subscribe({
        next: (categoriaGuardada) => {
          this.notificacion.showSuccess('¡Catefgoria actualizada con éxito!');
        },
        error: (err) => {
          console.error('Error al guardar:', err);
          this.notificacion.showError(err.error?.message || 'No se pudo editar la categoría.');
        }
      });
    } else {
      console.log("evento nuevo");
      console.log(this.formulario.getRawValue());
      //Evento nuevo
      this.categoriaService.save(this.formulario.getRawValue()).subscribe({
        next: (categoriaGuardada) => {

          this.notificacion.showSuccess('¡Categoría guardada con éxito!');
          // 2. Limpiar el formulario
          this.objeto = new Categoria();
          this.formDirective.resetForm();
          const logsArray = this.formulario.get('logs') as FormArray;
          logsArray.clear();
          // resetForm() deja en null las filas existentes (no las quita): se
          // reemplazan por una fila nueva con sus valores por defecto.
          this.subCategorias.clear();
          this.agregarSubCategoria();
          this.formulario.get('estado')?.setValue(true);
          this.formulario.get('idEmpresa')?.patchValue(this.loginService.getIdEmpresaActual());

        },
        error: (err) => {
          console.error('Error al guardar:', err);
          this.notificacion.showError(err.error?.message || 'No se pudo guardar la categoría.');
        }
      });
    }
  }
}

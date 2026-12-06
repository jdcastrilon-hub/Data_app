import { Component } from '@angular/core';
import { PermisosStateService } from 'src/app/core/services/core/permisos-state.service';
import { modules_depencias } from 'src/app/modules/dependencias/modules_depencias.module';
import { Router, RouterModule } from '@angular/router';
import { MatTableDataSource } from '@angular/material/table';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { UsuarioView } from 'src/app/core/interfaces/Core/UsuarioView';
import { UsuariosService } from 'src/app/core/services/core/usuarios.service';
import { UsuarioListStateService } from 'src/app/core/services/core/usuario-list-state.service';
import { LoginService } from 'src/app/core/services/core/login.service';
import { MatDialog } from '@angular/material/dialog';
import { ModalAsociarUsuarioComponent } from './modal-asociar-usuario/modal-asociar-usuario.component';

// Codigo del formulario en md_menu (matriz de permisos)
const MENU_CODIGO = 'ADM_USR';

@Component({
  selector: 'app-usuarios',
  imports: [modules_depencias, RouterModule, ReactiveFormsModule],
  templateUrl: './usuarios.component.html',
  styleUrl: './usuarios.component.scss'
})
export class UsuariosComponent {

  // Botones segun la matriz de permisos (el servidor tambien lo exige)
  puedeCrear = false;
  puedeEditar = false;

  //Paginador
  lista_usuarios: UsuarioView[] = [];
  dataSource!: MatTableDataSource<UsuarioView>;
  todasLasColumnas: string[] = ['id', 'usuario', 'nombre', 'activo', 'fecha', 'actions'];
  displayedColumns: string[] = [];

  //Buscador (filtra por usuario o nombre en el backend)
  buscadorControl = new FormControl('');

  //Datos generales de paginacion
  totalRegistros: number = 0;
  paginaActual: number = 0;
  pageSize: number = 15;
  pageSizeOptions: number[] = [5, 10, 25, 50];

  constructor(
    private service: UsuariosService,
    private router: Router,
    private listState: UsuarioListStateService,
    private loginService: LoginService,
    private dialog: MatDialog,
    private permisosState: PermisosStateService
  ) { }

  ngOnInit() {
    this.permisosState.cargar().subscribe(() => {
      this.puedeCrear = this.permisosState.tienePermiso(MENU_CODIGO, 'CREAR');
      this.puedeEditar = this.permisosState.tienePermiso(MENU_CODIGO, 'EDITAR');
    });

    // Restaura el filtro/pagina donde haya quedado la ultima vez.
    this.buscadorControl.setValue(this.listState.texto, { emitEvent: false });
    this.paginaActual = this.listState.page;
    this.pageSize = this.listState.size;

    this.cargarUsuariosPaginados();
    this.displayedColumns = this.todasLasColumnas.filter(columna => columna !== 'id');

    // Espera a que el usuario deje de escribir antes de consultar el backend.
    this.buscadorControl.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(() => {
      this.paginaActual = 0;
      this.cargarUsuariosPaginados();
    });
  }

  cargarUsuariosPaginados() {
    const texto = this.buscadorControl.value?.trim() || undefined;

    this.listState.texto = texto || '';
    this.listState.page = this.paginaActual;
    this.listState.size = this.pageSize;

    // Solo se listan los usuarios asociados a la empresa de la sesion actual.
    this.service.listPaginacion(this.paginaActual, this.pageSize, texto).subscribe(data => {
      this.lista_usuarios = data.content;
      this.totalRegistros = data.totalElements;
      this.dataSource = new MatTableDataSource<UsuarioView>(this.lista_usuarios);
    });
  }

  cambiarPagina(event: PageEvent) {
    this.paginaActual = event.pageIndex;
    this.pageSize = event.pageSize;
    this.cargarUsuariosPaginados();
  }

  // Asocia a esta empresa un usuario que ya existe en otra (usuario + documento de su persona)
  asociarExistente(): void {
    this.dialog.open(ModalAsociarUsuarioComponent, { width: '560px', maxWidth: '95vw' })
      .afterClosed().subscribe(asociado => {
        if (asociado) {
          this.cargarUsuariosPaginados();
        }
      });
  }

  editarUsuario(id: number): void {
    this.router.navigate(['/usuarios/edit', id]);
  }

  visualizarUsuario(id: number): void {
    this.router.navigate(['/usuarios/view', id]);
  }

}

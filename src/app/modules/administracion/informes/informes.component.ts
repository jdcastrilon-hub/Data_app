import { Component, Input, OnChanges, SimpleChanges, ViewChild, inject } from '@angular/core';
import { MatButtonToggleGroup, MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { confirmarDescartar } from './confirmar-descartar';
import { InformesRolComponent } from './informes-rol/informes-rol.component';
import { InformesUsuarioComponent } from './informes-usuario/informes-usuario.component';

type Vista = 'rol' | 'usuario';

/**
 * Administracion > Informes: reparto de informes de los monitores, por plantilla
 * de rol o por usuario. Spec: docs/tecnica/specs/core/permisos-de-informes.md
 */
@Component({
  selector: 'app-informes',
  imports: [MatButtonToggleModule, MatCardModule, InformesRolComponent, InformesUsuarioComponent],
  templateUrl: './informes.component.html',
  styleUrl: './informes.component.scss'
})
export class InformesComponent implements OnChanges {

  @Input() puedeEditar = false;
  // True mientras la pestana esta a la vista
  @Input() activa = false;

  @ViewChild(InformesRolComponent) porRol?: InformesRolComponent;
  @ViewChild(InformesUsuarioComponent) porUsuario?: InformesUsuarioComponent;

  private dialog = inject(MatDialog);

  vista: Vista = 'rol';

  ngOnChanges(cambios: SimpleChanges): void {
    // Al volver a la pestana se recarga lo que no tenga cambios sin guardar
    if (cambios['activa'] && this.activa) {
      this.porRol?.refrescar();
      this.porUsuario?.refrescar();
    }
  }

  cambiarVista(nueva: Vista, grupo: MatButtonToggleGroup): void {
    const sucio = this.porRol?.sucio || this.porUsuario?.sucio;
    if (!sucio) {
      this.vista = nueva;
      return;
    }
    // El selector ya cambio: se devuelve mientras se pregunta
    grupo.value = this.vista;
    confirmarDescartar(this.dialog).subscribe(descartar => {
      if (descartar) {
        this.vista = nueva;
        grupo.value = nueva;
      }
    });
  }
}

import { AsyncPipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { EMPTY, catchError, finalize } from 'rxjs';
import { Favorito } from 'src/app/core/interfaces/Core/Favorito';
import { FavoritosService } from 'src/app/core/services/core/favoritos.service';
import { LoginService } from 'src/app/core/services/core/login.service';
import { MenuService } from 'src/app/core/services/core/menu.service';
import { NotificacionesService } from 'src/app/core/services/core/notificaciones.service';
import { rutaDeModulo } from 'src/app/core/utils/menu-modulos';
import { FijarAccesoDialogComponent } from './fijar-acceso-dialog/fijar-acceso-dialog.component';

function saludoSegunHora(hora: number): string {
  if (hora >= 5 && hora < 12) {
    return 'Buenos días';
  }
  return hora >= 12 && hora < 19 ? 'Buenas tardes' : 'Buenas noches';
}

// "JUAN CARLOS PEREZ" -> "Juan"
function primerNombre(nombre: string): string {
  const primero = nombre.trim().split(/\s+/)[0] ?? '';
  return primero.charAt(0).toUpperCase() + primero.slice(1).toLowerCase();
}

/** Pantalla de inicio: saludo, accesos rapidos del usuario y sus modulos. */
@Component({
  selector: 'app-inicio',
  imports: [AsyncPipe, RouterLink, MatIconModule, MatTooltipModule],
  templateUrl: './inicio.component.html',
  styleUrl: './inicio.component.scss'
})
export class InicioComponent implements OnInit {

  private favoritosService = inject(FavoritosService);
  private notificacion = inject(NotificacionesService);
  private dialog = inject(MatDialog);
  private loginService = inject(LoginService);
  private menuService = inject(MenuService);

  readonly favoritos$ = this.favoritosService.favoritos$;
  readonly rutaDeModulo = rutaDeModulo;
  // Los modulos salen del menu del usuario, ya filtrado por permisos. Si la
  // carga falla no se muestra la seccion (el interceptor ya avisa el error).
  readonly modulos$ = this.menuService.obtenerMenuCompartido().pipe(catchError(() => EMPTY));
  quitando = false;
  saludo = '';
  contexto = '';

  ngOnInit(): void {
    this.armarSaludo();
    // Se vuelve a pedir al entrar: pudo cambiar en otra pestana
    this.favoritosService.cargar();
  }

  etiqueta(favorito: Favorito): string {
    return favorito.tipo === 'NUEVO' ? `Nuevo · ${favorito.nombre}` : favorito.nombre;
  }

  icono(favorito: Favorito): string {
    return favorito.icono || (favorito.tipo === 'NUEVO' ? 'add_circle' : 'star');
  }

  quitar(favorito: Favorito): void {
    if (this.quitando) {
      return;
    }
    this.quitando = true;
    this.favoritosService.quitar(favorito.idMenu, favorito.tipo)
      .pipe(finalize(() => this.quitando = false))
      .subscribe({
        next: () => this.notificacion.showSuccess('Quitado de tus accesos rápidos'),
        error: (err) => console.error('Error quitando acceso rapido', err)
      });
  }

  private armarSaludo(): void {
    const ahora = new Date();
    const nombre = primerNombre(this.loginService.getUsuarioActual()?.nombre ?? '');
    this.saludo = [saludoSegunHora(ahora.getHours()), nombre].filter(Boolean).join(', ');
    const fecha = new Intl.DateTimeFormat('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })
      .format(ahora);
    this.contexto = [this.loginService.getEmpresaActual()?.nomEmpresa, fecha].filter(Boolean).join(' · ');
  }

  fijarAcceso(): void {
    this.dialog.open(FijarAccesoDialogComponent, { width: '600px', maxWidth: '95vw' });
  }
}

import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, ElementRef, OnDestroy, OnInit, ViewChild, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { environment } from 'src/environments/environment';
import { LoginService } from '../services/core/login.service';
import { ThemeService } from '../services/core/theme.service';
import { ActivatedRoute, Router } from '@angular/router';

// Solo se recuerda el NOMBRE de usuario (nunca la contrasena).
const CLAVE_USUARIO_RECORDADO = 'nekoor-usuario-recordado';

@Component({
  selector: 'login',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatCheckboxModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent implements OnInit, AfterViewInit, OnDestroy {
  loginForm: FormGroup;
  // Controlamos la visualización de la clave con un Signal moderno de Angular
  ocultarClave = signal(true);

  // Frase bajo el logo: un solo lugar para cambiarla.
  readonly fraseMarca = 'Crece con tu negocio, pieza por pieza';
  readonly soporte = environment.soporte;
  readonly version = environment.version;
  readonly anio = new Date().getFullYear();

  cargando = signal(false);
  // Mensaje de error junto al formulario (ademas del aviso emergente global).
  errorLogin = signal<string | null>(null);
  // Aviso informativo cuando se llega desde una sesion vencida.
  avisoSesion = signal<string | null>(null);
  bloqMayus = signal(false);

  @ViewChild('usuarioInput') private usuarioInput?: ElementRef<HTMLInputElement>;
  @ViewChild('claveInput') private claveInput?: ElementRef<HTMLInputElement>;

  // Ruta a la que se vuelve tras ingresar (la que se estaba usando cuando vencio la sesion).
  private returnUrl: string | null = null;

  constructor(private fb: FormBuilder,
    private loginService: LoginService,
    private themeService: ThemeService,
    private router: Router,
    private route: ActivatedRoute
  ) {
    this.loginForm = this.fb.group({
      usuario: ['', [Validators.required]],
      // Sin largo minimo: en el login no se valida la politica de claves (eso es de
      // crear/cambiar contrasena); el servidor es quien dice si la clave es correcta.
      clave: ['', [Validators.required]],
      recordar: [false]
    });
  }

  // El login siempre se ve en tema claro por estetica, sin importar la
  // preferencia guardada del usuario - se restaura al salir de esta pantalla.
  ngOnInit(): void {
    this.themeService.aplicarThemeClaroForzado();

    const usuarioRecordado = this.leerUsuarioRecordado();
    if (usuarioRecordado) {
      this.loginForm.patchValue({ usuario: usuarioRecordado, recordar: true });
    }

    const params = this.route.snapshot.queryParamMap;
    const destino = params.get('returnUrl');
    this.returnUrl = this.esRutaInterna(destino) ? destino : null;
    if (params.get('motivo') === 'expirada') {
      this.avisoSesion.set('Tu sesión expiró. Inicia sesión para continuar.');
    }
  }

  // Foco inicial: en la clave si el usuario ya esta recordado, si no en el usuario.
  ngAfterViewInit(): void {
    const destino = this.loginForm.value.usuario ? this.claveInput : this.usuarioInput;
    setTimeout(() => destino?.nativeElement.focus());
  }

  ngOnDestroy(): void {
    this.themeService.aplicarThemeActual();
  }

  conmutarVisibilidadClave(event: MouseEvent) {
    this.ocultarClave.update(v => !v);
    event.preventDefault(); // Evita que el botón dispare el envío del formulario
  }

  // Bloq Mayus activo: avisa antes de que el usuario falle la clave.
  detectarBloqMayus(event: KeyboardEvent): void {
    this.bloqMayus.set(event.getModifierState?.('CapsLock') ?? false);
  }

  ingresar() {
    if (this.cargando()) {
      return;
    }
    if (!this.loginForm.valid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    const { usuario, clave, recordar } = this.loginForm.value;
    this.errorLogin.set(null);
    this.avisoSesion.set(null);
    this.cargando.set(true);

    this.loginService.login(usuario, clave).subscribe({
      next: () => {
        this.guardarUsuarioRecordado(recordar ? usuario : null);
        // Vuelve a la pantalla que se estaba usando; si no hay, al inicio.
        if (this.returnUrl) {
          this.router.navigateByUrl(this.returnUrl);
        } else {
          this.router.navigate(['/']);
        }
      },
      error: (err: HttpErrorResponse) => {
        this.cargando.set(false);
        this.errorLogin.set(this.mensajeDeError(err));
        // Deja la clave lista para reescribir.
        this.loginForm.patchValue({ clave: '' });
        this.loginForm.get('clave')?.markAsUntouched();
        this.claveInput?.nativeElement.focus();
      }
    });
  }

  private mensajeDeError(err: HttpErrorResponse): string {
    if (err.status === 0) {
      return 'No hay comunicación con el servidor.';
    }
    const detalle = err.error?.detail ?? err.error?.message;
    return typeof detalle === 'string' ? detalle : 'No se pudo iniciar sesión. Intenta de nuevo.';
  }

  // Solo rutas internas: evita que un enlace manipulado mande a otro sitio
  // (//otro.com, http://...) ni a la propia pantalla de login.
  private esRutaInterna(url: string | null): boolean {
    return !!url && url.startsWith('/') && !url.startsWith('//') && !url.includes('://') && !url.startsWith('/login');
  }

  private leerUsuarioRecordado(): string | null {
    try {
      return localStorage.getItem(CLAVE_USUARIO_RECORDADO);
    } catch {
      return null;
    }
  }

  private guardarUsuarioRecordado(usuario: string | null): void {
    try {
      if (usuario) {
        localStorage.setItem(CLAVE_USUARIO_RECORDADO, usuario);
      } else {
        localStorage.removeItem(CLAVE_USUARIO_RECORDADO);
      }
    } catch {
      // Sin almacenamiento disponible (modo privado, etc.): simplemente no se recuerda.
    }
  }
}

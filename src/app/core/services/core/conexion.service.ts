import { HttpBackend, HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, combineLatest, distinctUntilChanged, EMPTY, exhaustMap, fromEvent, map, merge,
  Observable, of, shareReplay, startWith, switchMap, tap, timeout, timer } from 'rxjs';
import { environment } from 'src/environments/environment';

// Spec: docs/tecnica/specs/core/medidor-conexion.md (fase 1).
// Umbrales iniciales, a calibrar con un cliente real.
export const CONEXION = {
  intervaloMs: 30_000,
  limiteRespuestaMs: 5_000,
  muestras: 5,
  lentaDesdeMs: 300,
  inestableSobreMs: 800,
  fallosInestable: 2,
};

export type NivelConexion = 'buena' | 'lenta' | 'inestable' | 'sin-conexion';

export interface EstadoConexion {
  nivel: NivelConexion;
  promedioMs: number | null;
  fallos: number;
  intentos: number;
}

/** Cada muestra es la duracion del ping en ms, o null si fallo. */
export function evaluarConexion(muestras: (number | null)[]): EstadoConexion {
  const tiempos = muestras.filter((ms): ms is number => ms !== null);
  const fallos = muestras.length - tiempos.length;
  const promedioMs = tiempos.length
    ? Math.round(tiempos.reduce((suma, ms) => suma + ms, 0) / tiempos.length)
    : null;

  let nivel: NivelConexion = 'buena';
  if (fallos >= CONEXION.fallosInestable || (promedioMs ?? 0) > CONEXION.inestableSobreMs) {
    nivel = 'inestable';
  } else if (fallos > 0 || (promedioMs ?? 0) >= CONEXION.lentaDesdeMs) {
    // Con un solo fallo no es "buena" (la exige sin fallos) ni llega a "inestable".
    nivel = 'lenta';
  }

  return { nivel, promedioMs, fallos, intentos: muestras.length };
}

@Injectable({ providedIn: 'root' })
export class ConexionService {

  // HttpBackend: el ping no pasa por los interceptores - sin token, sin alertas
  // de error y sin redirigir al login cuando falla.
  private http = new HttpClient(inject(HttpBackend));
  private muestras: (number | null)[] = [];

  readonly estado$: Observable<EstadoConexion> = combineLatest([
    merge(fromEvent(window, 'online'), fromEvent(window, 'offline')).pipe(
      startWith(null), map(() => navigator.onLine), distinctUntilChanged()),
    fromEvent(document, 'visibilitychange').pipe(
      startWith(null), map(() => !document.hidden), distinctUntilChanged()),
  ]).pipe(
    switchMap(([enLinea, visible]) => {
      if (!enLinea) {
        // Al volver la red se mide desde cero, sin arrastrar lo anterior.
        this.muestras = [];
        return of<EstadoConexion>({ nivel: 'sin-conexion', promedioMs: null, fallos: 0, intentos: 0 });
      }
      if (!visible) {
        return EMPTY;
      }
      // exhaustMap: nunca hay dos pings en vuelo.
      return timer(0, CONEXION.intervaloMs).pipe(exhaustMap(() => this.medir()));
    }),
    // refCount: sin toolbar en pantalla (login) no salen pings.
    shareReplay({ bufferSize: 1, refCount: true })
  );

  private medir(): Observable<EstadoConexion> {
    const inicio = performance.now();
    return this.http.get(`${environment.baseUrl}/`).pipe(
      timeout(CONEXION.limiteRespuestaMs),
      map(() => performance.now() - inicio),
      catchError(() => of(null)),
      tap(ms => this.muestras = [...this.muestras, ms].slice(-CONEXION.muestras)),
      map(() => evaluarConexion(this.muestras))
    );
  }
}

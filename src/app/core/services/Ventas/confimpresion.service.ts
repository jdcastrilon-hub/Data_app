import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { firstValueFrom, map, Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { ConfImpresion, DatosImpresion } from '../../interfaces/Comercial/ConfImpresion';

interface ApiResponse<T = void> {
  status: 'success' | 'error';
  message: string;
  data?: T;
}

@Injectable({
  providedIn: 'root'
})
export class ConfImpresionService {

  // La empresa sale del token: ningun endpoint la recibe.
  private url: string = `${environment.baseUrl}/comercial/confimpresion/`;

  // Los datos del emisor y la configuracion casi nunca cambian: se piden una vez y se reutilizan unos minutos
  // (cada tirilla no necesita ir a buscarlos). El logo puede pesar algunas decenas de KB.
  private static readonly VIGENCIA_CACHE_MS = 2 * 60 * 1000;
  private datosEnCache: { datos: DatosImpresion; hasta: number } | null = null;

  constructor(private http: HttpClient) { }

  async datosImpresionEnCache(): Promise<DatosImpresion> {
    const ahora = Date.now();
    if (this.datosEnCache && this.datosEnCache.hasta > ahora) {
      return this.datosEnCache.datos;
    }
    const datos = await firstValueFrom(this.getDatosImpresion());
    this.datosEnCache = { datos, hasta: ahora + ConfImpresionService.VIGENCIA_CACHE_MS };
    return datos;
  }

  getConfig(): Observable<ConfImpresion> {
    return this.http.get<ConfImpresion>(this.url + "config");
  }

  saveConfig(objecto: ConfImpresion): Observable<any> {
    return this.http.put<ApiResponse>(this.url + "config", objecto).pipe(
      map((response: ApiResponse) => {
        this.datosEnCache = null;      // la configuracion cambio: la proxima impresion los pide de nuevo
        if (response.status !== 'success') {
          throw new Error(response.message || 'Error desconocido al guardar la configuración de impresión.');
        }
        return response.data;
      })
    );
  }

  // Datos del emisor, configuracion y logo para armar la tirilla/carta. No llama al proveedor.
  getDatosImpresion(): Observable<DatosImpresion> {
    return this.http.get<DatosImpresion>(this.url + "datos-impresion");
  }
}

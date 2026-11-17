import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors} from '@angular/common/http'; // <-- Importa estos
import { routes } from './app.routes';
import { errorInterceptor } from './core/services/core/Interceptor/errorInterceptor';
import { DateAdapter, MAT_DATE_FORMATS, MAT_DATE_LOCALE } from '@angular/material/core';
import { FECHA_FORMATS, FechaAdapter } from './core/utils/fecha-adapter';
import { authInterceptor } from './core/services/core/Interceptor/authInterceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    // Selector de fecha de Material en espanol (Colombia) y formato DD/MM/AAAA,
    // tanto al mostrar como al escribir (ver core/utils/fecha-adapter.ts).
    { provide: MAT_DATE_LOCALE, useValue: 'es-CO' },
    { provide: DateAdapter, useClass: FechaAdapter },
    { provide: MAT_DATE_FORMATS, useValue: FECHA_FORMATS },
    // 1. Habilitamos el cliente HTTP
    // 2. 'withInterceptorsFromDi' permite que Angular busque los interceptores 
    //    definidos con la sintaxis de clases (como el ErrorInterceptor que creamos)
    provideHttpClient(
      withInterceptors([authInterceptor,errorInterceptor]) // interceptores
    )
  ]
}; 
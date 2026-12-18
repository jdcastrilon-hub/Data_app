import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { discardPeriodicTasks, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { ConexionService, EstadoConexion, evaluarConexion } from './conexion.service';

describe('evaluarConexion', () => {
  const casos: [(number | null)[], string][] = [
    [[100, 120], 'buena'],
    [[299], 'buena'],
    [[300], 'lenta'],
    [[800], 'lenta'],
    [[801], 'inestable'],
    [[100, null], 'lenta'],
    [[null], 'lenta'],
    [[100, null, null], 'inestable'],
    [[100, 100, 100, 100, 1500], 'lenta'],
  ];
  casos.forEach(([muestras, nivel]) => {
    it(`${JSON.stringify(muestras)} es ${nivel}`, () => expect(evaluarConexion(muestras).nivel).toBe(nivel as never));
  });
});

describe('ConexionService', () => {
  let enLinea: boolean;
  let oculta: boolean;

  beforeEach(() => {
    enLinea = true;
    oculta = false;
    spyOnProperty(navigator, 'onLine').and.callFake(() => enLinea);
    spyOnProperty(document, 'hidden').and.callFake(() => oculta);
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  });

  it('mide, se pausa oculta, pasa a gris sin red y se recupera', fakeAsync(() => {
    const http = TestBed.inject(HttpTestingController);
    const estados: EstadoConexion[] = [];
    const sub = TestBed.inject(ConexionService).estado$.subscribe(e => estados.push(e));
    const ultimo = () => estados[estados.length - 1];
    const responder = () => http.expectOne(r => r.url.endsWith(':8000/')).flush({ status: 'ok' });

    tick(0);
    responder();
    expect(ultimo().nivel).toBe('buena');

    // Sin respuesta: a los 5 s cuenta como fallo, sin acumular peticiones.
    tick(30_000);
    const colgada = http.expectOne(r => r.url.endsWith(':8000/'));
    tick(5_000);
    expect(colgada.cancelled).toBeTrue();
    expect(ultimo().fallos).toBe(1);

    oculta = true;
    document.dispatchEvent(new Event('visibilitychange'));
    tick(120_000);
    http.expectNone(() => true);

    oculta = false;
    document.dispatchEvent(new Event('visibilitychange'));
    tick(0);
    responder();

    enLinea = false;
    window.dispatchEvent(new Event('offline'));
    expect(ultimo().nivel).toBe('sin-conexion');
    tick(60_000);
    http.expectNone(() => true);

    enLinea = true;
    window.dispatchEvent(new Event('online'));
    tick(0);
    responder();
    expect(ultimo()).toEqual(jasmine.objectContaining({ nivel: 'buena', fallos: 0, intentos: 1 }));

    sub.unsubscribe();
    discardPeriodicTasks();
    tick(60_000);
    http.expectNone(() => true);
  }));
});

import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { LoginService } from '../services/core/login.service';

export const authGuard: CanActivateFn = (_route, state) => {

  const loginService = inject(LoginService);
  const router = inject(Router);

  if (loginService.isLoggedIn()) {
    return true;
  }

  // Se recuerda la ruta pedida para volver a ella despues de ingresar.
  const queryParams = state.url && state.url !== '/' ? { returnUrl: state.url } : {};
  router.navigate(['/login'], { queryParams });
  return false;

};

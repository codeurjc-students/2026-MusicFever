import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '../services/auth.services';

export const authGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.getCurrentUser().pipe(
    map(user => {
      if (!user) {
        return router.createUrlTree(['/login'], {
          queryParams: { returnUrl: state.url }
        });
      }

      if (user.isAdmin && route.routeConfig?.path === 'profile') {
        return router.createUrlTree(['/admin-portal']);
      }

      if (!user.isAdmin && route.routeConfig?.path === 'admin-portal') {
        return router.createUrlTree(['/profile']);
      }

      return true;
    })
  );
};
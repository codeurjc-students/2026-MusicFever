import { inject } from '@angular/core';
import { HttpInterceptorFn, HttpErrorResponse, HttpContextToken } from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

export const LOCAL_ERROR_CODES = new HttpContextToken<number[]>(() => []);

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {

      const localErrors = req.context.get(LOCAL_ERROR_CODES);
      const globalErrors = [404, 409, 500, 502];

      if (!localErrors.includes(error.status)) {

        if (error.status === 401 && router.url === '/profile') {
          void router.navigate(['/login'], {
            queryParams: { returnUrl: router.url }
          });

        } else if (globalErrors.includes(error.status)) {
          void router.navigate(['/error'], {
            queryParams: { error: error.status }
          });
        }
      }

      return throwError(() => error);
    })
  );
};
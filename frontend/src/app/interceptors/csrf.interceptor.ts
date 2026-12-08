import { inject } from '@angular/core';
import { HttpInterceptorFn } from '@angular/common/http';
import { switchMap } from 'rxjs';

import { CsrfService } from '../services/csrf.services';

const BACKEND_ORIGIN = 'https://localhost:8443';

export const csrfInterceptor: HttpInterceptorFn = (req, next) => {

  let url: URL;

  try {
    url = new URL(req.url);
  } catch {
    return next(req);
  }

  if (url.origin !== BACKEND_ORIGIN) {
    return next(req);
  }

  if (['GET', 'HEAD', 'OPTIONS', 'TRACE'].includes(req.method)) {
    return next(req);
  }

  const csrfService = inject(CsrfService);

  return csrfService.getToken().pipe(
    switchMap(token => next(req.clone({
      withCredentials: true,
      setHeaders: {
        'X-XSRF-TOKEN': token
      }
    })))
  );
};
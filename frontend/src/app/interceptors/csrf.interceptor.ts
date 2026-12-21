import { DOCUMENT, inject } from '@angular/core';
import { HttpInterceptorFn } from '@angular/common/http';
import { switchMap } from 'rxjs';

import { CsrfService } from '../services/csrf.services';
import { environment } from '../../environments/environment';

export const csrfInterceptor: HttpInterceptorFn = (req, next) => {

  if (['GET', 'HEAD', 'OPTIONS', 'TRACE'].includes(req.method)) {
    return next(req);
  }

  const document = inject(DOCUMENT);

  const backendUrl = new URL(environment.apiUrl, document.baseURI);
  const requestUrl = new URL(req.url, document.baseURI);

  const backendPath = backendUrl.pathname.replace(/(?<!\/)\/+$/, '');

  if (
    requestUrl.origin !== backendUrl.origin ||
    (
      requestUrl.pathname !== backendPath &&
      !requestUrl.pathname.startsWith(`${backendPath}/`)
    )
  ) {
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
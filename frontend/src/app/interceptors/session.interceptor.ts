import { DOCUMENT, inject } from '@angular/core';
import { HttpInterceptorFn } from '@angular/common/http';
import { catchError, switchMap, throwError } from 'rxjs';

import { SessionRefreshService } from '../services/session-refresh.service';
import { environment } from '../../environments/environment';

export const sessionInterceptor: HttpInterceptorFn = (req, next) => {

  const document = inject(DOCUMENT);
  const sessionRefresh = inject(SessionRefreshService);

  const backendUrl = new URL(environment.apiUrl, document.baseURI);
  const requestUrl = new URL(req.url, document.baseURI);

  const backendPath = backendUrl.pathname.replace(/\/+$/, '');

  if (
    requestUrl.origin !== backendUrl.origin ||
    !requestUrl.pathname.startsWith(`${backendPath}/`)
  ) {
    return next(req);
  }

  const excludedEndpoints = [
    'login',
    'register',
    'refresh',
    'logout',
    'csrf'
  ].map(endpoint => `${backendPath}/auth/${endpoint}`);

  if (excludedEndpoints.includes(requestUrl.pathname)) {
    return next(req);
  }

  return next(req).pipe(
    catchError(error => {

      if (error.status !== 401) {
        return throwError(() => error);
      }

      return sessionRefresh.refresh().pipe(
        switchMap(() => next(req))
      );
    })
  );
};
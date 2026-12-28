import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpContext, HttpErrorResponse } from '@angular/common/http';
import { Observable, Subject, EMPTY, of, throwError, catchError, finalize, shareReplay, tap, map } from 'rxjs';

import { environment } from '../../environments/environment';
import { LOCAL_ERROR_CODES } from '../interceptors/error.interceptor';

@Injectable({
  providedIn: 'root'
})
export class SessionRefreshService {

  private readonly http = inject(HttpClient);

  private readonly refreshInterval = 10 * 60 * 1000;

  private refreshRequest: Observable<void> | null = null;
  private lastRefresh = 0;
  private paused = false;

  private readonly expired = new Subject<void>();
  readonly sessionExpired$ = this.expired.asObservable();

  refresh(): Observable<void> {

    if (this.paused) {
      return throwError(() => new HttpErrorResponse({
        status: 401
      }));
    }

    if (!this.refreshRequest) {
      this.refreshRequest = this.http.post<unknown>(
        `${environment.apiUrl}/auth/refresh`,
        {},
        {
          withCredentials: true,
          context: new HttpContext().set(
            LOCAL_ERROR_CODES,
            [401, 404, 409, 500, 502]
          )
        }
      ).pipe(
        tap(() => {
          this.lastRefresh = Date.now();
        }),
        map(() => undefined),
        catchError(error => {
          if (error.status === 401 && !this.paused) {
            this.expired.next();
          }

          return throwError(() => error);
        }),
        finalize(() => {
          this.refreshRequest = null;
        }),
        shareReplay({
          bufferSize: 1,
          refCount: false
        })
      );
    }

    return this.refreshRequest;
  }

  refreshIfNeeded(): Observable<void> {
    if (Date.now() - this.lastRefresh < this.refreshInterval) {
      return EMPTY;
    }

    return this.refresh();
  }

  pauseAndWait(): Observable<void> {
    this.paused = true;

    return this.refreshRequest?.pipe(
      catchError(() => of(undefined))
    ) ?? of(undefined);
  }

  resume(): void {
    this.paused = false;
    this.lastRefresh = 0;
  }
}
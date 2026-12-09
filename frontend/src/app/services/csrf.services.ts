import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, finalize, map, shareReplay } from 'rxjs';

interface CsrfResponse {
  token: string;
  headerName: string;
  parameterName: string;
}

@Injectable({
  providedIn: 'root'
})
export class CsrfService {
  private readonly http = inject(HttpClient);
  private readonly url = 'https://127.0.0.1:8443/api/v1/auth/csrf';
  private pendingRequest: Observable<string> | null = null;

  getToken(): Observable<string> {
    if (!this.pendingRequest) {
      this.pendingRequest = this.http.get<CsrfResponse>(
        this.url,
        { withCredentials: true }
      ).pipe(
        map(response => response.token),
        finalize(() => this.pendingRequest = null),
        shareReplay({ bufferSize: 1, refCount: false })
      );
    }

    return this.pendingRequest;
  }
}
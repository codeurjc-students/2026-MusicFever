import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, finalize, map, shareReplay } from 'rxjs';
import { environment } from '../../environments/environment';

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
  private readonly apiUrl = `${environment.apiUrl}/auth/csrf`;
  private pendingRequest: Observable<string> | null = null;

  getToken(): Observable<string> {
    if (!this.pendingRequest) {
      this.pendingRequest = this.http.get<CsrfResponse>(
        this.apiUrl,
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
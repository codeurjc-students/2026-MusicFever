import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpContext } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { LOCAL_ERROR_CODES } from '../interceptors/error.interceptor';
import { environment } from '../../environments/environment';

export type SpotifyConnectionStatus =
  'DISCONNECTED' | 'CONNECTED' | 'RECONNECT_REQUIRED';

interface SpotifyAuthorizationResponse {
  authorizationUrl: string;
}

@Injectable({
  providedIn: 'root'
})
export class SpotifyService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/spotify`;

  connectSpotify(): Observable<SpotifyAuthorizationResponse> {
    return this.http.post<SpotifyAuthorizationResponse>(
      `${this.apiUrl}/connect`,
      {},
      { withCredentials: true }
    );
  }

  getConnectionStatus(): Observable<SpotifyConnectionStatus> {
    return this.http.get<SpotifyConnectionStatus>(
      `${this.apiUrl}/status`,
      { withCredentials: true }
    );
  }

  disconnectSpotify(): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/disconnect`,
      { withCredentials: true }
    );
  }

  getAccessToken(): Observable<string> {
    return this.http.post<{ accessToken: string }>(
      `${this.apiUrl}/token`,
      {},
      {
        withCredentials: true,
        context: new HttpContext().set(LOCAL_ERROR_CODES, [409, 502])
      }
    ).pipe(
      map(response => response.accessToken)
    );
  }

  playTrack(spotifyId: string, deviceId: string): Observable<void> {
    return this.http.post<void>(
      `${this.apiUrl}/play`,
      { spotifyId, deviceId },
      {
        withCredentials: true,
        context: new HttpContext().set(LOCAL_ERROR_CODES, [409, 502])
      }
    );
  }
}
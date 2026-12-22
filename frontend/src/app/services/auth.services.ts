import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpContext } from '@angular/common/http';
import { Router } from '@angular/router';

import { ActiveUser, UserDisplay } from '../model/user.model'
import { throwError } from 'rxjs';
import { SpotifyPlaybackService } from './spotify-playback.service';
import { SpotifyService } from './spotify.services';
import { RoomPlayerStateService } from './room-player-state.services';
import { LOCAL_ERROR_CODES } from '../interceptors/error.interceptor';
import { environment } from '../../environments/environment';

interface Request {
  username: string | null;
  email: string | null;
  password: string;
}

interface AuthResponse {
  status: 'SUCCESS' | 'FAILURE';
  message: string;
  error: string | null;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/auth`;
  private readonly spotifyPlaybackService = inject(SpotifyPlaybackService);
  private readonly roomPlayerState = inject(RoomPlayerStateService);

  private readonly _currentUser = signal<ActiveUser | null>(null);
  currentUser = this._currentUser.asReadonly();

  router = inject(Router);

  private readonly spotifyService = inject(SpotifyService);
  private playbackSession = 0;

  login(username: string | null, email: string | null, password: string) {
    const credentials: Request = { username, email, password };

    return this.http.post<AuthResponse>(
      `${this.apiUrl}/login`,
      credentials,
      {
        withCredentials: true,
        context: new HttpContext().set(LOCAL_ERROR_CODES, [401, 409])
      }
    );
  }

  getCurrentUser() {
    return this.http.get<ActiveUser | null>(
      `${this.apiUrl}/me`,
      { withCredentials: true }
    );
  }

  setCurrentUser(user: ActiveUser | null) {
    const previousUsername = this._currentUser()?.username;

    this._currentUser.set(user);

    if (user && previousUsername === user.username) return;

    const session = ++this.playbackSession;

    this.spotifyPlaybackService.setPlaybackUser(
      user?.username ?? null
    );
    this.spotifyPlaybackService.activeRoomId.set(null);
    this.roomPlayerState.reset();
    this.spotifyPlaybackService.activeRoomRole.set(null);
    this.spotifyPlaybackService.simulationMode.set(false);

    if (!user) return;

    this.spotifyService.getConnectionStatus().subscribe({
      next: status => {
        if (session !== this.playbackSession) return;

        this.spotifyPlaybackService.simulationMode.set(
          status !== 'CONNECTED'
        );

        if (status === 'CONNECTED') {
          void this.spotifyPlaybackService.initialize();
        }
      },
      error: () => {
        if (session !== this.playbackSession) return;

        this.spotifyPlaybackService.simulationMode.set(true);
      }
    });
  }

  register(username: string, email: string, password: string, confirm_password: string) {
    if (password !== confirm_password) {
      return throwError(() => new Error('Passwords do not match'));
    }

    const credentials: Request = { username, email, password };
    return this.http.post<AuthResponse>(
      `${this.apiUrl}/register`,
      credentials,
      {
        withCredentials: true,
        context: new HttpContext().set(LOCAL_ERROR_CODES, [409])
      }
    );
  }

  logout() {
    this.playbackSession++;
    this.spotifyPlaybackService.setPlaybackUser(null);

    this.http.post<AuthResponse>(
      `${this.apiUrl}/logout`,
      {},
      { withCredentials: true }
    ).subscribe({
      next: () => {
        this.setCurrentUser(null);
        void this.router.navigate(['/']);
      }
    });
  }
}
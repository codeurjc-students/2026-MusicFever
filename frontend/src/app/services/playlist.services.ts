import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

import { Playlist, PlaylistPage } from '../model/playlist.model';
import { TrackPlayer } from '../model/track.model';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class PlaylistService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/playlists`;

  getUserPlaylists(page: number = 0, size: number = 10) {
    return this.http.get<PlaylistPage>(`${this.apiUrl}/me`, {
      params: { page, size },
      withCredentials: true,
    });
  }

  getGlobalPlaylists(page: number = 0, size: number = 10) {
    return this.http.get<PlaylistPage>(`${this.apiUrl}/global`, {
      params: { page, size },
      withCredentials: true,
    });
  }

  getPlaylist(id: number) {
    return this.http.get<Playlist>(`${this.apiUrl}/${id}`, {
      withCredentials: true,
    });
  }

  addPlaylist(playlist: Playlist) {
    return this.http.post<void>(this.apiUrl, playlist, {
      withCredentials: true,
    });
  }

  playPlaylist(id: number) {
    return this.http.post<TrackPlayer | null>(
      `${this.apiUrl}/${id}/play`,
      null,
      { withCredentials: true }
    );
  }

  modifyPlaylist(id: number, playlist: Playlist) {
    return this.http.put<void>(`${this.apiUrl}/${id}`, playlist, {
      withCredentials: true,
    });
  }

  deletePlaylist(id: number) {
    return this.http.delete<void>(`${this.apiUrl}/${id}`, {
      withCredentials: true,
    });
  }

  addSongToPlaylist(id: number, trackId: number) {
    return this.http.post<void>(
      `${this.apiUrl}/${id}/add/${trackId}`,
      null,
      { withCredentials: true }
    );
  }
}

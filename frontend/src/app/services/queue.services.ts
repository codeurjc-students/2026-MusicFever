import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { Track, TrackPlayer } from '../model/track.model';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class QueueService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/queues`;

  getUserQueue(): Observable<Track[]> {
    return this.http.get<Track[]>(this.apiUrl, {
      withCredentials: true,
    });
  }

  playTrack(id: number): Observable<TrackPlayer> {
    return this.http.post<TrackPlayer>(`${this.apiUrl}/play`, id, {
      withCredentials: true,
    });
  }

  getNextTrack(): Observable<TrackPlayer | null> {
    return this.http.post<TrackPlayer | null>(
      `${this.apiUrl}/next`,
      {},
      { withCredentials: true }
    );
  }

  getPreviousTrack(): Observable<TrackPlayer | null> {
    return this.http.post<TrackPlayer | null>(
      `${this.apiUrl}/previous`,
      {},
      { withCredentials: true }
    );
  }

  hasPrevious(): Observable<boolean> {
    return this.http.get<boolean>(`${this.apiUrl}/has-previous`, {
      withCredentials: true,
    });
  }

  addTrackToQueue(id: number): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/add`, id, {
      withCredentials: true,
    });
  }

  addNextTrackToQueue(id: number): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/add-first`, id, {
      withCredentials: true,
    });
  }

  getTrackPlaying(): Observable<TrackPlayer | null> {
    return this.http.get<TrackPlayer | null>(
      `${this.apiUrl}/playing`,
      { withCredentials: true }
    );
  }

  clearQueue(): Observable<void> {
    return this.http.delete<void>(this.apiUrl, {
      withCredentials: true,
    });
  }
}

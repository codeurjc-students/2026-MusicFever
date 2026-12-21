import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpContext } from '@angular/common/http';
import { Playlist } from '../model/playlist.model';
import { Room, RoomTrack, RoomUserPage } from '../model/room.model';
import { Observable } from 'rxjs';
import { Track, TrackPlayer } from '../model/track.model';
import { LOCAL_ERROR_CODES } from '../interceptors/error.interceptor';
import { environment } from '../../environments/environment';

@Injectable({
    providedIn: 'root'
})
export class RoomService {
    private http = inject(HttpClient);
    private readonly apiUrl = `${environment.apiUrl}/rooms`;

    createRoom(playlist: Playlist) {
        return this.http.post<Room>(
            `${this.apiUrl}/create`,
            { playlistId: playlist.id },
            {
                withCredentials: true,
                context: new HttpContext().set(LOCAL_ERROR_CODES, [409])
            }
        );
    }

    joinRoom(code: string, username?: string) {
        return this.http.post<void>(
            `${this.apiUrl}/join`,
            { code, username },
            {
                withCredentials: true,
                context: new HttpContext().set(LOCAL_ERROR_CODES, [404, 409])
            }
        );
    }

    getActiveRoomCode() {
        return this.http.get<{ code: string } | null>(
            `${this.apiUrl}/active/code`,
            { withCredentials: true }
        );
    }

    getRoom(code: string): Observable<Room> {
        return this.http.get<Room>(`${this.apiUrl}/${code}`, {
            withCredentials: true
        });
    }

    leaveRoom(code: string): Observable<void> {
        return this.http.post<void>(
            `${this.apiUrl}/leave-room`,
            { code },
            { withCredentials: true }
        );
    }

    closeRoom(code: string): Observable<void> {
        return this.http.post<void>(
            `${this.apiUrl}/close-room`,
            { code },
            { withCredentials: true }
        );
    }

    getRoomQueue(id: number): Observable<Track[]> {
        return this.http.get<Track[]>(
            `${this.apiUrl}/${id}/queue`,
            { withCredentials: true }
        );
    }

    addTrackAsParticipant(id: number, track: Track): Observable<void> {
        return this.http.post<void>(
            `${this.apiUrl}/${id}/add-as-participant`,
            track,
            { withCredentials: true }
        );
    }

    addTrackAsHost(id: number, track: Track): Observable<void> {
        return this.http.post<void>(
            `${this.apiUrl}/${id}/add-as-host`,
            track,
            { withCredentials: true }
        );
    }

    getNextRoomTrack(id: number): Observable<TrackPlayer | null> {
        return this.http.post<TrackPlayer | null>(
            `${this.apiUrl}/${id}/next`,
            {},
            { withCredentials: true }
        );
    }

    getPreviousRoomTrack(id: number): Observable<TrackPlayer | null> {
        return this.http.post<TrackPlayer | null>(
            `${this.apiUrl}/${id}/previous`,
            {},
            { withCredentials: true }
        );
    }

    queueHasNext(id: number): Observable<boolean> {
        return this.http.get<boolean>(
            `${this.apiUrl}/${id}/has-next`,
            { withCredentials: true }
        );
    }

    queueHasPrevious(id: number): Observable<boolean> {
        return this.http.get<boolean>(
            `${this.apiUrl}/${id}/has-previous`,
            { withCredentials: true }
        );
    }

    getRoomPlayingTrack(id: number): Observable<TrackPlayer | null> {
        return this.http.get<TrackPlayer | null>(
            `${this.apiUrl}/${id}/playing`,
            { withCredentials: true }
        );
    }

    getParticipants(id: number, page: number, size: number): Observable<RoomUserPage> {
        return this.http.get<RoomUserPage>(
            `${this.apiUrl}/${id}/participants`,
            {
                params: { page, size },
                withCredentials: true
            }
        );
    }

    getPlayedSongs(id: number): Observable<RoomTrack[]> {
        return this.http.get<RoomTrack[]>(
            `${this.apiUrl}/${id}/played-songs`,
            { withCredentials: true }
        );
    }

    getMyAddedSongs(id: number): Observable<RoomTrack[]> {
        return this.http.get<RoomTrack[]>(
            `${this.apiUrl}/${id}/my-songs`,
            { withCredentials: true }
        );
    }
}
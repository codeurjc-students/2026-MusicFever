import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Playlist } from '../model/playlist.model';
import { Room } from '../model/room.model';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root'
})
export class RoomService {
    private http = inject(HttpClient);
    private readonly apiUrl = 'https://localhost:8443/api/v1/rooms';

    createRoom(playlist: Playlist) {
        console.log('Playlist ID:', playlist.id);
        return this.http.post<Room>(
            `${this.apiUrl}/create`,
            { playlistId: playlist.id },
            { withCredentials: true }
        );
    }

    joinRoom(code: string, username?: string) {
        return this.http.post<void>(
            `${this.apiUrl}/join`,
            { code, username },
            { withCredentials: true }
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
}
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { UserDisplay } from '../model/user.model';
import { Room } from '../model/room.model';

@Injectable({
  providedIn: 'root',
})
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'https://127.0.0.1:8443/api/v1/me';

  getProfile(): Observable<UserDisplay> {
    return this.http.get<UserDisplay>(`${this.apiUrl}/profile`, {
      withCredentials: true,
    });
  }

  updateProfile(changes: { email?: string; image?: string }) {
    const { email, image: profilePicture } = changes;

    return this.http.patch<UserDisplay>(`${this.apiUrl}`,
      { email, profilePicture },
      { withCredentials: true },
    );
  }

  getUserRooms(): Observable<Room[]> {
    return this.http.get<Room[]>(`${this.apiUrl}/rooms`, {
        withCredentials: true
    });
  }
}
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { UserDisplay } from '../model/user.model';
import { Room } from '../model/room.model';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/me`;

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
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface ContactRequest {
  username: string;
  email: string;
  category: string;
  message: string;
}

@Injectable({
  providedIn: 'root'
})
export class ContactService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'https://127.0.0.1:8443/api/v1/inbox';

  sendMessage(request: ContactRequest): Observable<void> {
    return this.http.post<void>(
      this.apiUrl,
      request,
      { withCredentials: true }
    );
  }
}
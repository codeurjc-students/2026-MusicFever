import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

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
  private readonly apiUrl = `${environment.apiUrl}/inbox`;

  sendMessage(request: ContactRequest): Observable<void> {
    return this.http.post<void>(
      this.apiUrl,
      request,
      { withCredentials: true }
    );
  }
}
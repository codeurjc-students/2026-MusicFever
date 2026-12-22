import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

import { Faq, FaqPage } from '../model/faq.model';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
    providedIn: 'root'
})
export class FaqService {
    private http = inject(HttpClient);
    private readonly apiUrl = `${environment.apiUrl}/faqs`;

    getFaqPage(page: number = 0, size: number = 10) {
        return this.http.get<FaqPage>(
            this.apiUrl,
            {
                params: { page, size },
                withCredentials: true
            }
        );
    }

    addFaq(dto: Omit<Faq, 'id'>): Observable<Faq> {
        return this.http.post<Faq>(
            `${this.apiUrl}/add`,
            dto,
            { withCredentials: true }
        );
    }

    modifyFaq(id: number, dto: Partial<Omit<Faq, 'id'>>): Observable<Faq> {
        return this.http.patch<Faq>(
            `${this.apiUrl}/${id}`,
            dto,
            { withCredentials: true }
        );
    }

    deleteFaq(id: number): Observable<void> {
        return this.http.delete<void>(
            `${this.apiUrl}/delete/${id}`,
            { withCredentials: true }
        );
    }
}
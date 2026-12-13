import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

import { FaqPage } from '../model/faq.model';

@Injectable({
    providedIn: 'root'
})
export class FaqService {
    private http = inject(HttpClient);
    private readonly apiUrl = 'https://127.0.0.1:8443/api/v1/faqs';

    getFaqPage(page: number = 0, size: number = 10) {
        return this.http.get<FaqPage>(
            this.apiUrl,
            {
                params: { page, size }
            }
        );
    }
}
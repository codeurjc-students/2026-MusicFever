import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { SearchResponse } from '../model/search.model';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class SearchService {
  private http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/search`;

  searchQuery = signal('');

  search(query: string) {
    return this.http.get<SearchResponse>(this.apiUrl, {
      params: { search: query },
    });
  }

  externalSearch(query: string) {
    return this.http.get<SearchResponse>(`${this.apiUrl}/external-search`, {
      params: { search: query },
    });
  }
}
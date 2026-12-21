import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { InboxFilter, TrackStatusFilter, UserRoleFilter, UserStatusFilter } from '../model/filters.model';

import { AdminOverview, UserOverview } from '../model/overview.model';
import { InboxPage } from '../model/inbox.model';
import { UserPage } from '../model/user.model';
import { ModTrackPage, Track } from '../model/track.model';
import { environment } from '../../environments/environment';

interface InboxRequest {
    filter: InboxFilter;
    page: number;
    size: number;
}

interface UsersRequest {
    search: string;
    role: UserRoleFilter;
    status: UserStatusFilter;
    page: number;
    size: number;
}

@Injectable({
    providedIn: 'root'
})
export class AdminService {
    private readonly http = inject(HttpClient);
    private readonly apiUrl = `${environment.apiUrl}/admin`;

    getAdminOverview(): Observable<AdminOverview> {
        return this.http.get<AdminOverview>(
            `${this.apiUrl}/overview`,
            { withCredentials: true }
        );
    }

    getInbox(request: InboxRequest): Observable<InboxPage> {
        let params = new HttpParams()
            .set('page', request.page)
            .set('size', request.size);

        if (request.filter !== 'ALL') {
            params = params.set('filter', request.filter);
        }

        return this.http.get<InboxPage>(
            `${this.apiUrl}/inbox`,
            { params, withCredentials: true }
        );
    }

    getUsersOverview(): Observable<UserOverview> {
        return this.http.get<UserOverview>(
            `${this.apiUrl}/overview/users`,
            { withCredentials: true }
        );
    }

    getUsers(request: UsersRequest): Observable<UserPage> {
        let params = new HttpParams()
            .set('search', request.search)
            .set('page', request.page)
            .set('size', request.size);

        if (request.role !== 'ALL') {
            params = params.set('role', request.role);
        }

        if (request.status !== 'ALL') {
            params = params.set('status', request.status);
        }

        return this.http.get<UserPage>(
            `${this.apiUrl}/users`,
            { params, withCredentials: true }
        );
    }

    getModerationTracks(
        query: string,
        filter: TrackStatusFilter,
        page: number,
        size: number
    ): Observable<ModTrackPage> {
        let params = new HttpParams()
            .set('search', query)
            .set('page', page)
            .set('size', size);

        if (filter !== 'ALL') {
            params = params.set('filter', filter);
        }

        return this.http.get<ModTrackPage>(
            `${this.apiUrl}/tracks`,
            { params, withCredentials: true }
        );
    }

    changeTrackStatus(
        trackId: Track['id'],
        blocked: boolean
    ): Observable<void> {
        return this.http.post<void>(
            `${this.apiUrl}/track/${trackId}`,
            null,
            { withCredentials: true }
        );
    }

    makeAdmin(userId: number): Observable<void> {
        return this.http.post<void>(
            `${this.apiUrl}/user/${userId}`,
            null,
            { withCredentials: true }
        );
    }

    markAsRead(messageId: number): Observable<void> {
        return this.http.post<void>(
            `${this.apiUrl}/inbox/${messageId}/read`,
            null,
            { withCredentials: true }
        );
    }

    markAsResolved(messageId: number): Observable<void> {
        return this.http.post<void>(
            `${this.apiUrl}/inbox/${messageId}/resolved`,
            null,
            { withCredentials: true }
        );
    }
}
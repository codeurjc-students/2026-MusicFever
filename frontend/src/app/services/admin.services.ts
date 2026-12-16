import { Injectable, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Observable, EMPTY } from 'rxjs';

import {
    InboxFilter,
    TrackStatusFilter,
    UserRoleFilter,
    UserStatusFilter
} from '../model/filters.model';

import { AdminOverview, UserOverview } from '../model/overview.model';
import { InboxPage } from '../model/inbox.model';
import { UserPage } from '../model/user.model';
import { ModTrackPage, Track } from '../model/track.model';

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

    private readonly snackBar = inject(MatSnackBar);

    private simulate(message: string): Observable<never> {
        this.snackBar.open(message, 'OK', {
            duration: 3000
        });

        return EMPTY;
    }

    getAdminOverview(): Observable<AdminOverview> {
        return this.simulate(
            'Loading administration overview'
        );
    }

    getInbox(request: InboxRequest): Observable<InboxPage> {
        return this.simulate(
            `Loading inbox | Filter: ${request.filter} | ` +
            `Page: ${request.page + 1} | Size: ${request.size}`
        );
    }

    getUsersOverview(): Observable<UserOverview> {
        return this.simulate(
            'Loading users overview'
        );
    }

    getUsers(request: UsersRequest): Observable<UserPage> {
        return this.simulate(
            `Loading users | Search: ${request.search || 'All'} | ` +
            `Role: ${request.role} | Status: ${request.status} | ` +
            `Page: ${request.page + 1} | Size: ${request.size}`
        );
    }

    getModerationTracks(
        query: string,
        filter: TrackStatusFilter,
        page: number,
        size: number
    ): Observable<ModTrackPage> {
        return this.simulate(
            `Loading tracks | Search: ${query || 'All'} | ` +
            `Filter: ${filter} | Page: ${page + 1} | Size: ${size}`
        );
    }

    changeTrackStatus(
        trackId: Track['id'],
        blocked: boolean
    ): Observable<void> {
        return this.simulate(
            `${blocked ? 'Blocking' : 'Unblocking'} track ${trackId}`
        );
    }

    makeAdmin(userId: number): Observable<void> {
        return this.simulate(
            `Promoting user ${userId} to administrator`
        );
    }
}
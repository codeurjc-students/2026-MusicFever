import { Component, computed, inject, input, output, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MatTabsModule } from '@angular/material/tabs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import { Room, RoomTrack, RoomUser } from '../../model/room.model';
import { RoomService } from '../../services/room.services';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { TrackCard } from '../cards/track-card/track-card';
import { ParticipantCard } from '../cards/participant-card/participant-card';

@Component({
    selector: 'app-room-overview',
    imports: [ MatTabsModule, MatButtonModule, MatIconModule, MatPaginatorModule, TrackCard, ParticipantCard ],
    templateUrl: './room-overview.html',
    styleUrl: './room-overview.css'
})
export class RoomOverview {
    private readonly roomService = inject(RoomService);

    participants = signal<RoomUser[]>([]);
    playedSongs = signal<RoomTrack[]>([]);
    mySongs = signal<RoomTrack[]>([]);

    participantsTotal = signal(0);

    participantsPage = signal(0);
    playedSongsPage = signal(0);
    mySongsPage = signal(0);

    pageSize = 5;

    room = input.required<Room>();
    back = output<void>();

    participantCount = signal(0);

    paginatedPlayedSongs = computed(() => {
        const start = this.playedSongsPage() * this.pageSize;
        return this.playedSongs().slice(start, start + this.pageSize);
    });

    paginatedMySongs = computed(() => {
        const start = this.mySongsPage() * this.pageSize;
        return this.mySongs().slice(start, start + this.pageSize);
    });

    ngOnInit(): void {
        this.loadParticipants();
        this.loadMySongs();

        if (this.room().role === 'HOST') {
            this.loadPlayedSongs();
        }
    }

    loadParticipants(): void {
        this.roomService.getParticipants(
            this.room().id,
            this.participantsPage(),
            this.pageSize
        ).subscribe(page => {
            this.participants.set(page.content);
            this.participantsTotal.set(page.totalElements);
        });
    }

    loadPlayedSongs(): void {
        this.roomService.getPlayedSongs(this.room().id)
            .subscribe(songs => this.playedSongs.set(songs));
    }

    loadMySongs(): void {
        this.roomService.getMyAddedSongs(this.room().id)
            .subscribe(songs => this.mySongs.set(songs));
    }

    onParticipantsPageChange(event: PageEvent): void {
        this.participantsPage.set(event.pageIndex);
        this.loadParticipants();
    }

    onPlayedSongsPageChange(event: PageEvent): void {
        this.playedSongsPage.set(event.pageIndex);
    }

    onMySongsPageChange(event: PageEvent): void {
        this.mySongsPage.set(event.pageIndex);
    }
}
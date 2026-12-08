import { computed, inject, Injectable, signal } from '@angular/core';

import { Track, TrackPlayer } from '../model/track.model';
import { QueueService } from './queue.services';
import { PlaylistService } from './playlist.services';
import { AuthService } from './auth.services';

@Injectable({
  providedIn: 'root',
})
export class PlayerStateService {
    readonly currentTrack = signal<TrackPlayer | null>(null);
    private readonly authService = inject(AuthService);
    readonly isPlaying = signal<boolean>(false);

    private readonly queueService = inject(QueueService);
    private readonly playlistService = inject(PlaylistService);

    loadCurrentTrack(): void {
        if (!this.authService.currentUser()) return;

        this.queueService.getTrackPlaying().subscribe({
            next: (track) => this.currentTrack.set(track)
        });
    }

    togglePlay(): void {
        if (this.currentTrack() === null) {
            return;
        }

        this.isPlaying.update(playing => !playing);
    }

    playTrack(id: number): void {
        this.queueService.playTrack(id).subscribe({
            next: (track) => {
            this.currentTrack.set(track);
            this.isPlaying.set(true);
            this.refreshQueue();
            },
        });
    }

    nextTrack(): void {
        this.queueService.getNextTrack().subscribe({
            next: (track) => {
            this.currentTrack.set(track);
            this.isPlaying.set(false);
            this.refreshQueue();
            },
        });
    }

    readonly queue = signal<Track[]>([]);
    readonly canGoPrevious = signal<boolean>(false);

    readonly canGoNext = computed(() => this.currentTrack() !== null);

    refreshQueue(): void {
        if (!this.authService.currentUser()) return;

        this.queueService.getUserQueue().subscribe({
            next: (tracks) => this.queue.set(tracks)
        });

        this.queueService.hasPrevious().subscribe({
            next: (value) => this.canGoPrevious.set(value)
        });
    }

    previousTrack(): void {
        this.queueService.getPreviousTrack().subscribe({
            next: (track) => {
            this.currentTrack.set(track);
            this.isPlaying.set(false);
            this.refreshQueue();
            },
        });
    }

    clearQueue(): void {
        this.queueService.clearQueue().subscribe({
            next: () => this.refreshQueue(),
            error: (error) => console.error(error)
        });
    }

    loadPlayer(): void {
        this.loadCurrentTrack();
        this.refreshQueue();
    }

    playPlaylist(id: number): void {
        this.playlistService.playPlaylist(id).subscribe({
            next: (track) => {
            if (!track) return;

            this.currentTrack.set(track);
            this.isPlaying.set(true);
            this.refreshQueue();
            },
            error: (error) => console.error(error)
        });
        }
}
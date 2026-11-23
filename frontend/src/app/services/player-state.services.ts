import { computed, inject, Injectable, signal } from '@angular/core';
import { Track, TrackPlayer } from '../model/track.model';
import { QueueService } from './queue.services';

@Injectable({
  providedIn: 'root',
})
export class PlayerStateService {
    readonly currentTrack = signal<TrackPlayer | null>(null);
    readonly isPlaying = signal<boolean>(false);

    private readonly queueService = inject(QueueService);

    loadCurrentTrack(): void {
        this.queueService.getTrackPlaying().subscribe({
            next: (track) => this.currentTrack.set(track),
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
        this.queueService.getUserQueue().subscribe({
            next: (tracks) => this.queue.set(tracks),
        });

        this.queueService.hasPrevious().subscribe({
            next: (value) => this.canGoPrevious.set(value),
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
            next: () => {
            this.currentTrack.set(null);
            this.isPlaying.set(false);
            this.queue.set([]);
            this.canGoPrevious.set(false);
            },
        });
    }

    loadPlayer(): void {
        this.queueService.getTrackPlaying().subscribe({
            next: (track) => this.currentTrack.set(track),
        });

        this.refreshQueue();
    }
}
import { computed, inject, Injectable, signal, effect, untracked } from '@angular/core';
import { firstValueFrom, Observable } from 'rxjs';

import { Track, TrackPlayer } from '../model/track.model';
import { QueueService } from './queue.services';
import { PlaylistService } from './playlist.services';
import { AuthService } from './auth.services';
import { SpotifyPlaybackService } from './spotify-playback.service';
import { MatSnackBar } from '@angular/material/snack-bar';

@Injectable({
    providedIn: 'root',
})
export class PlayerStateService {
    readonly currentTrack = signal<TrackPlayer | null>(null);
    private readonly authService = inject(AuthService);
    private readonly snackBar = inject(MatSnackBar);

    readonly isPlaying = computed(() =>
        !this.isRoomActive() &&
        this.currentTrack() !== null &&
        (
            this.spotifyPlaybackService.simulationMode()
                ? this.simulatedPlaying()
                : this.spotifyPlaybackService.isPlaying() &&
                this.currentTrack()?.spotifyId ===
                this.spotifyPlaybackService.currentSpotifyId()
        )
    );

    private readonly username = computed(() =>
        this.authService.currentUser()?.username ?? null
    );

    private readonly queueService = inject(QueueService);
    private readonly playlistService = inject(PlaylistService);
    private readonly spotifyPlaybackService = inject(SpotifyPlaybackService);

    readonly playbackError = signal<string | null>(null);
    readonly playbackLoading = signal(false);
    private readonly simulatedPlaying = signal(false);

    private async startPlayback(track: TrackPlayer): Promise<void> {
        if (!track.spotifyId) {
            throw new Error('Track unavailable on Spotify');
        }

        await this.spotifyPlaybackService.playTrack(track.spotifyId);
    }

    private reset(): void {
        this.currentTrack.set(null);
        this.queue.set([]);
        this.canGoPrevious.set(false);
        this.simulatedPlaying.set(false);
        this.playbackLoading.set(false);
        this.playbackError.set(null);
        this.simulationMessage.set(false);
    }

    constructor() {
        this.spotifyPlaybackService.trackEnded$.subscribe(spotifyId => {
            if (this.isRoomActive()) return;
            if (!this.authService.currentUser()) return;
            if (this.playbackLoading()) return;
            if (this.spotifyPlaybackService.simulationMode()) return;

            if (this.currentTrack()?.spotifyId === spotifyId) {
                this.nextTrack(false);
            }
        });

        effect(() => {
            const username = this.username();

            untracked(() => {
                this.reset();

                if (username) {
                    this.loadPlayer();
                }
            });
        });
    }

    simulationMessage = signal(false);

    private showSimulationMessage(): void {
        this.simulationMessage.set(true);

        setTimeout(() => {
            this.simulationMessage.set(false);
        }, 2000);
    }

    loadCurrentTrack(): void {
        const username = this.username();
        if (!username) return;

        this.queueService.getTrackPlaying().subscribe({
            next: track => {
                if (this.username() === username) {
                    this.currentTrack.set(track);
                }
            }
        });
    }

    async togglePlay(): Promise<void> {
        if (this.isRoomActive()) return;
        const track = this.currentTrack();

        if (!track || this.playbackLoading()) return;

        if (this.spotifyPlaybackService.simulationMode()) {
            if (!this.simulatedPlaying()) {
                this.showSimulationMessage();
            }

            this.simulatedPlaying.update(playing => !playing);
            return;
        }

        this.playbackLoading.set(true);
        this.playbackError.set(null);

        try {
            await this.spotifyPlaybackService.activateElement();
            if (track.spotifyId === this.spotifyPlaybackService.currentSpotifyId()) {
                await this.spotifyPlaybackService.togglePlay();
            } else {
                await this.startPlayback(track);
            }
        } catch {
            this.playbackError.set('Unable to control playback');
        } finally {
            this.playbackLoading.set(false);
        }
    }

    playTrack(id: number): void {
        void this.changeTrack(
            this.queueService.playTrack(id),
            false,
            true,
            true
        );
    }

    nextTrack(userInitiated = true): void {
        void this.changeTrack(
            this.queueService.getNextTrack(),
            false,
            userInitiated
        );
    }

    readonly queue = signal<Track[]>([]);
    readonly canGoPrevious = signal<boolean>(false);

    readonly canGoNext = computed(() => this.currentTrack() !== null);

    refreshQueue(): void {
        const username = this.username();
        if (!username) return;

        this.queueService.getUserQueue().subscribe({
            next: tracks => {
                if (this.username() === username) {
                    this.queue.set(tracks);
                }
            }
        });

        this.queueService.hasPrevious().subscribe({
            next: value => {
                if (this.username() === username) {
                    this.canGoPrevious.set(value);
                }
            }
        });
    }

    previousTrack(): void {
        void this.changeTrack(this.queueService.getPreviousTrack());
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
        void this.changeTrack(
            this.playlistService.playPlaylist(id),
            true,
            true,
            true
        );
    }

    private async changeTrack(request: Observable<TrackPlayer | null>, keepCurrentIfEmpty = false,
        userInitiated = true, notifySimulation = false): Promise<void> {
        if (this.isRoomActive()) return;

        const username = this.authService.currentUser()?.username;

        if (!username || this.playbackLoading()) return;

        this.playbackLoading.set(true);
        this.playbackError.set(null);

        try {
            if (userInitiated &&
                !this.spotifyPlaybackService.simulationMode()) {

                await this.spotifyPlaybackService.activateElement();
            }

            if (this.isRoomActive() ||
                this.authService.currentUser()?.username !== username) return;

            const track = await firstValueFrom(request);

            if (this.isRoomActive() ||
                this.authService.currentUser()?.username !== username) return;

            if (!track && keepCurrentIfEmpty) return;

            if (this.spotifyPlaybackService.isPlaying()) {
                await this.spotifyPlaybackService.pause();
            }

            if (this.isRoomActive() ||
                this.authService.currentUser()?.username !== username) return;

            this.currentTrack.set(track);
            this.refreshQueue();

            if (this.spotifyPlaybackService.simulationMode()) {
                this.simulatedPlaying.set(track !== null);

                if (track && notifySimulation) {
                    this.showSimulationMessage();
                }
            } else {
                this.simulatedPlaying.set(false);

                if (track) {
                    await this.startPlayback(track);
                }
            }

        } catch {
            this.playbackError.set('Unable to play track');
        } finally {
            this.playbackLoading.set(false);
        }
    }

    /* Progress Bar */
    readonly position = computed(() =>
        this.currentTrack()?.spotifyId &&
            this.currentTrack()?.spotifyId ===
            this.spotifyPlaybackService.currentSpotifyId()
            ? this.spotifyPlaybackService.position()
            : 0
    );

    readonly duration = computed(() =>
        this.currentTrack()?.duration ?? 0
    );

    readonly progress = computed(() =>
        this.duration() > 0
            ? Math.min(100, this.position() / this.duration() * 100)
            : 0
    );

    async seek(position: number): Promise<void> {
        if (this.isRoomActive()) return;
        const track = this.currentTrack();

        if (!track?.spotifyId || this.playbackLoading() ||
            track.spotifyId !== this.spotifyPlaybackService.currentSpotifyId()) {
            return;
        }

        try {
            await this.spotifyPlaybackService.seek(position);
        } catch {
            this.playbackError.set('Unable to change playback position');
        }
    }

    /* Rooms */
    readonly isRoomActive = computed(() =>
        this.spotifyPlaybackService.activeRoomId() !== null
    );
}
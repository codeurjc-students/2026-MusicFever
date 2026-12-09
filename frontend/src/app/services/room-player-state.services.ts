import { Injectable, inject, signal, computed } from '@angular/core';
import { firstValueFrom, Observable, Subject } from 'rxjs';

import { TrackPlayer } from '../model/track.model';
import { RoomService } from './room.services';
import { SpotifyPlaybackService } from './spotify-playback.service';

@Injectable({
    providedIn: 'root'
})
export class RoomPlayerStateService {
    private readonly roomService = inject(RoomService);
    private readonly spotifyPlaybackService = inject(SpotifyPlaybackService);

    readonly roomId = signal<number | null>(null);
    readonly roomCurrentTrack = signal<TrackPlayer | null>(null);

    private readonly roomIsPlaying = signal(false);
    private readonly roomStartedSpotifyId = signal<string | null>(null);

    readonly roomCanGoPrevious = signal(false);
    readonly roomCanGoNext = signal(false);

    readonly roomPlaybackLoading = signal(false);
    readonly roomPlaybackError = signal<string | null>(null);

    private readonly queueChangedSubject = new Subject<void>();
    readonly queueChanged$ = this.queueChangedSubject.asObservable();

    private generation = 0;

    readonly isPlaying = computed(() =>
        this.canControlRoom() &&
        this.roomCurrentTrack() !== null &&
        (
            this.spotifyPlaybackService.simulationMode()
                ? this.roomIsPlaying()
                : this.spotifyPlaybackService.isPlaying() &&
                  this.roomCurrentTrack()?.spotifyId ===
                      this.roomStartedSpotifyId() &&
                  this.roomStartedSpotifyId() ===
                      this.spotifyPlaybackService.currentSpotifyId()
        )
    );

    constructor() {
        this.spotifyPlaybackService.trackEnded$.subscribe(spotifyId => {
            if (!this.canControlRoom()) return;
            if (this.roomPlaybackLoading()) return;
            if (this.spotifyPlaybackService.simulationMode()) return;

            if (this.roomCurrentTrack()?.spotifyId === spotifyId &&
                this.roomStartedSpotifyId() === spotifyId) {
                this.nextTrack(false);
            }
        });
    }

    initialize(id: number): void {
        if (this.roomId() === id) return;

        this.reset();
        this.roomId.set(id);
    }

    reset(): void {
        this.generation++;

        this.roomId.set(null);
        this.roomCurrentTrack.set(null);
        this.roomIsPlaying.set(false);
        this.roomCanGoPrevious.set(false);
        this.roomCanGoNext.set(false);
        this.roomPlaybackLoading.set(false);
        this.roomPlaybackError.set(null);
        this.roomStartedSpotifyId.set(null);
    }

    canControlRoom(): boolean {
        const id = this.roomId();

        return id !== null &&
            !this.spotifyPlaybackService.contextChanging() &&
            this.spotifyPlaybackService.activeRoomId() === id &&
            this.spotifyPlaybackService.activeRoomRole() === 'HOST';
    }

    private canContinue(generation: number): boolean {
        return generation === this.generation &&
            this.canControlRoom();
    }

    refreshRoomControls(): void {
        const id = this.roomId();
        const generation = this.generation;

        if (id === null || !this.canControlRoom()) return;

        this.roomService.queueHasNext(id).subscribe({
            next: response => {
                if (this.canContinue(generation)) {
                    this.roomCanGoNext.set(response);
                }
            },
            error: error => console.error(error)
        });

        this.roomService.queueHasPrevious(id).subscribe({
            next: response => {
                if (this.canContinue(generation)) {
                    this.roomCanGoPrevious.set(response);
                }
            },
            error: error => console.error(error)
        });
    }

    loadRoomCurrentTrack(): void {
        const id = this.roomId();
        const generation = this.generation;

        if (id === null || this.roomPlaybackLoading()) return;

        this.roomService.getRoomPlayingTrack(id).subscribe({
            next: track => {
                if (generation === this.generation &&
                    this.spotifyPlaybackService.activeRoomId() === id &&
                    !this.roomPlaybackLoading()) {
                    this.roomCurrentTrack.set(track);
                }
            },
            error: error => console.error(error)
        });
    }

    private async startRoomPlayback(
        track: TrackPlayer,
        generation: number
    ): Promise<void> {
        if (!track.spotifyId) {
            throw new Error('Track unavailable on Spotify');
        }

        if (!this.canContinue(generation)) return;

        await this.spotifyPlaybackService.playTrack(track.spotifyId);

        if (this.canContinue(generation)) {
            this.roomStartedSpotifyId.set(track.spotifyId);
        }
    }

    async togglePlay(): Promise<void> {
        const track = this.roomCurrentTrack();
        const generation = this.generation;

        if (!this.canControlRoom() || !track ||
            this.roomPlaybackLoading()) return;

        if (this.spotifyPlaybackService.simulationMode()) {
            this.roomIsPlaying.update(playing => !playing);
            return;
        }

        this.roomPlaybackLoading.set(true);
        this.roomPlaybackError.set(null);

        try {
            await this.spotifyPlaybackService.activateElement();

            if (!this.canContinue(generation)) return;

            if (track.spotifyId &&
                track.spotifyId === this.roomStartedSpotifyId() &&
                track.spotifyId ===
                    this.spotifyPlaybackService.currentSpotifyId()) {

                await this.spotifyPlaybackService.togglePlay();
            } else {
                await this.startRoomPlayback(track, generation);
            }
        } catch {
            if (this.canContinue(generation)) {
                this.roomPlaybackError.set(
                    'Unable to control room playback'
                );
            }
        } finally {
            if (generation === this.generation) {
                this.roomPlaybackLoading.set(false);
            }
        }
    }

    nextTrack(userInitiated = true): void {
        const id = this.roomId();

        if (id === null || !this.canControlRoom()) return;

        void this.changeRoomTrack(
            this.roomService.getNextRoomTrack(id),
            userInitiated
        );
    }

    previousTrack(): void {
        const id = this.roomId();

        if (id === null || !this.canControlRoom()) return;

        void this.changeRoomTrack(
            this.roomService.getPreviousRoomTrack(id)
        );
    }

    private async changeRoomTrack(
        request: Observable<TrackPlayer | null>,
        userInitiated = true
    ): Promise<void> {
        if (!this.canControlRoom() ||
            this.roomPlaybackLoading()) return;

        const generation = this.generation;

        this.roomPlaybackLoading.set(true);
        this.roomPlaybackError.set(null);

        try {
            if (userInitiated &&
                !this.spotifyPlaybackService.simulationMode()) {

                await this.spotifyPlaybackService.activateElement();
            }

            if (!this.canContinue(generation)) return;

            const track = await firstValueFrom(request);

            if (!this.canContinue(generation)) return;

            if (this.spotifyPlaybackService.isPlaying()) {
                await this.spotifyPlaybackService.pause();
            }

            if (!this.canContinue(generation)) return;

            this.roomCurrentTrack.set(track);
            this.roomStartedSpotifyId.set(null);

            this.refreshRoomControls();
            this.queueChangedSubject.next();

            if (this.spotifyPlaybackService.simulationMode()) {
                this.roomIsPlaying.set(track !== null);
            } else {
                this.roomIsPlaying.set(false);

                if (track) {
                    await this.startRoomPlayback(track, generation);
                }
            }
        } catch {
            if (this.canContinue(generation)) {
                this.roomPlaybackError.set(
                    'Unable to play room track'
                );
            }
        } finally {
            if (generation === this.generation) {
                this.roomPlaybackLoading.set(false);
            }
        }
    }

    /* Progress Bar */

    readonly position = computed(() =>
        this.canControlRoom() &&
        this.roomStartedSpotifyId() !== null &&
        this.roomStartedSpotifyId() ===
            this.spotifyPlaybackService.currentSpotifyId()
            ? this.spotifyPlaybackService.position()
            : 0
    );

    readonly duration = computed(() =>
        this.roomCurrentTrack()?.duration ?? 0
    );

    readonly canSeek = computed(() => {
        const spotifyId = this.roomCurrentTrack()?.spotifyId;

        return this.canControlRoom() &&
            !!spotifyId &&
            !this.roomPlaybackLoading() &&
            !this.spotifyPlaybackService.simulationMode() &&
            this.spotifyPlaybackService.isReady() &&
            spotifyId === this.roomStartedSpotifyId() &&
            spotifyId === this.spotifyPlaybackService.currentSpotifyId();
    });

    async seek(position: number): Promise<void> {
        if (!this.canSeek()) return;

        const generation = this.generation;

        try {
            await this.spotifyPlaybackService.seek(position);
        } catch {
            if (this.canContinue(generation)) {
                this.roomPlaybackError.set(
                    'Unable to change playback position'
                );
            }
        }
    }
}
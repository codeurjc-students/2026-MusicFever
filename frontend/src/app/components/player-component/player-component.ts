import { Component, inject, input, computed, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { PlayerStateService } from '../../services/player-state.services';
import { RoomPlayerStateService } from '../../services/room-player-state.services';
import { SpotifyPlaybackService } from '../../services/spotify-playback.service';

@Component({
    imports: [
        MatIconModule,
        MatButtonModule,
        MatProgressBarModule
    ],
    selector: 'app-player-component',
    styleUrls: ['./player-shared.css', './player-component.css'],
    templateUrl: './player-component.html',
})
export class PlayerComponent {
    private readonly playerState = inject(PlayerStateService);
    private readonly roomPlayerState = inject(RoomPlayerStateService);
    private readonly spotifyPlaybackService = inject(SpotifyPlaybackService);

    showControls = input<boolean>(true);
    mode = input<number>(1);

    roomId = input<number>();
    queueChanged = output<void>();

    currentTrack = computed(() =>
        this.mode() === 1
            ? this.playerState.currentTrack()
            : this.roomPlayerState.roomCurrentTrack()
    );

    isPlaying = computed(() =>
        this.mode() === 1
            ? this.playerState.isPlaying()
            : this.roomPlayerState.isPlaying()
    );

    canGoPrevious = computed(() =>
        this.mode() === 1
            ? this.playerState.canGoPrevious()
            : this.roomPlayerState.roomCanGoPrevious()
    );

    canGoNext = computed(() =>
        this.mode() === 1
            ? this.playerState.canGoNext()
            : this.roomPlayerState.roomCanGoNext()
    );

    constructor() {
        this.roomPlayerState.queueChanged$
            .pipe(takeUntilDestroyed())
            .subscribe(() => {
                if (this.mode() === 2 &&
                    this.roomId() === this.roomPlayerState.roomId()) {
                    this.queueChanged.emit();
                }
            });
    }

    ngOnInit(): void {
        const id = this.roomId();

        if (this.mode() === 2 && id !== undefined) {
            this.roomPlayerState.initialize(id);
            this.loadRoomCurrentTrack();
            this.refreshRoomControls();
        }
    }

    refreshRoomControls(): void {
        this.roomPlayerState.refreshRoomControls();
    }

    loadRoomCurrentTrack(): void {
        this.roomPlayerState.loadRoomCurrentTrack();
    }

    async togglePlay(): Promise<void> {
        if (this.mode() === 1) {
            await this.playerState.togglePlay();
        } else if (this.showControls()) {
            await this.roomPlayerState.togglePlay();
        }
    }

    nextTrack(userInitiated = true): void {
        if (this.mode() === 1) {
            this.playerState.nextTrack(userInitiated);
        } else if (this.showControls()) {
            this.roomPlayerState.nextTrack(userInitiated);
        }
    }

    previousTrack(): void {
        if (this.mode() === 1) {
            this.playerState.previousTrack();
        } else if (this.showControls()) {
            this.roomPlayerState.previousTrack();
        }
    }

    /* Progress Bar */

    readonly position = computed(() =>
        this.mode() === 1
            ? this.playerState.isRoomActive()
                ? 0
                : this.playerState.position()
            : this.roomPlayerState.position()
    );

    readonly duration = computed(() =>
        this.currentTrack()?.duration ?? 0
    );

    readonly playbackLoading = computed(() =>
        this.mode() === 1
            ? this.playerState.playbackLoading()
            : this.roomPlayerState.roomPlaybackLoading()
    );

    readonly canSeek = computed(() => {
        if (this.mode() === 2) {
            return this.showControls() &&
                this.roomPlayerState.canSeek();
        }

        const spotifyId = this.currentTrack()?.spotifyId;

        return !this.playerState.isRoomActive() &&
            !!spotifyId &&
            !this.playbackLoading() &&
            !this.spotifyPlaybackService.simulationMode() &&
            this.spotifyPlaybackService.isReady() &&
            spotifyId === this.spotifyPlaybackService.currentSpotifyId();
    });

    async seek(event: Event): Promise<void> {
        if (!this.canSeek()) return;

        const input = event.target as HTMLInputElement;

        if (this.mode() === 1) {
            await this.playerState.seek(input.valueAsNumber);
        } else {
            await this.roomPlayerState.seek(input.valueAsNumber);
        }
    }

    formatDuration(milliseconds: number): string {
        const totalSeconds = Math.floor(milliseconds / 1000);
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;

        return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    }
}
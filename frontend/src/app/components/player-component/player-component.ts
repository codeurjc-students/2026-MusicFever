import { Component, inject, input, computed, signal, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';

import { PlayerStateService } from '../../services/player-state.services';
import { RoomService } from '../../services/room.services';
import { TrackPlayer } from '../../model/track.model';

@Component({
    imports: [ MatIconModule, MatButtonModule, MatProgressBarModule ],
    selector: 'app-player-component',
    styleUrl: './player-component.css',
    templateUrl: './player-component.html',
})
export class PlayerComponent {
    private readonly playerState = inject(PlayerStateService);
    private readonly roomService = inject(RoomService);

    showControls = input<boolean>(true);
    mode = input<number>(1);

    roomId = input<number>();
    queueChanged = output<void>();

    private roomCurrentTrack = signal<TrackPlayer | null>(null);
    private roomIsPlaying = signal<boolean>(false);
    private roomCanGoPrevious = signal<boolean>(false);
    private roomCanGoNext = signal<boolean>(false);

    currentTrack = computed(() =>
        this.mode() === 1
            ? this.playerState.currentTrack()
            : this.roomCurrentTrack()
    );

    isPlaying = computed(() =>
        this.mode() === 1
            ? this.playerState.isPlaying()
            : this.roomIsPlaying()
    );

    canGoPrevious = computed(() =>
        this.mode() === 1
            ? this.playerState.canGoPrevious()
            : this.roomCanGoPrevious()
    );

    canGoNext = computed(() =>
        this.mode() === 1
            ? this.playerState.canGoNext()
            : this.roomCanGoNext()
    );

    ngOnInit(): void {
        if (this.mode() === 2) {
            this.loadRoomCurrentTrack();
            this.refreshRoomControls();
        }
    }

    refreshRoomControls(): void {
        const id = this.roomId();
        if (id === undefined || !this.showControls()) return;

        this.roomService.queueHasNext(id).subscribe({
            next: (response) => this.roomCanGoNext.set(response),
            error: (error) => console.error(error)
        });

        this.roomService.queueHasPrevious(id).subscribe({
            next: (response) => this.roomCanGoPrevious.set(response),
            error: (error) => console.error(error)
        });
    }

    togglePlay(): void {
        if (this.mode() === 1) {
            this.playerState.togglePlay();
        } else {
            if (!this.showControls() || !this.roomCurrentTrack()) return;

            this.roomIsPlaying.update(playing => !playing);
        }
    }

    nextTrack(): void {
        if (this.mode() === 1) {
            this.playerState.nextTrack();
        } else {
            const id = this.roomId();
            if (id === undefined || !this.showControls()) return;

            this.roomService.getNextRoomTrack(id).subscribe({
                next: (track) => {
                    this.roomCurrentTrack.set(track);
                    this.refreshRoomControls();
                    this.queueChanged.emit();
                    this.roomIsPlaying.set(track != null);
                },
                error: (error) => console.error(error)
            });
        }
    }

    previousTrack(): void {
        if (this.mode() === 1) {
            this.playerState.previousTrack();
        } else {
            const id = this.roomId();
            if (id === undefined || !this.showControls()) return;

            this.roomService.getPreviousRoomTrack(id).subscribe({
                next: (track) => {
                    this.roomCurrentTrack.set(track);
                    this.refreshRoomControls();
                    this.queueChanged.emit();
                    this.roomIsPlaying.set(track != null);
                },
                error: (error) => console.error(error)
            });
        }
    }

    loadRoomCurrentTrack(): void {
        const id = this.roomId();
        if (id === undefined) return;

        this.roomService.getRoomPlayingTrack(id).subscribe({
            next: (track) => this.roomCurrentTrack.set(track),
            error: (error) => console.error(error)
        });
    }

    /* Progress Bar */
    readonly position = computed(() =>
        this.mode() === 1 ? this.playerState.position() : 0
    );

    readonly duration = computed(() =>
        this.mode() === 1 ? this.playerState.duration() : 0
    );

    readonly playbackLoading = computed(() =>
        this.mode() === 1 && this.playerState.playbackLoading()
    );

    seek(event: Event): void {
        if (this.mode() !== 1) return;

        const input = event.target as HTMLInputElement;
        void this.playerState.seek(input.valueAsNumber);
    }

    formatDuration(milliseconds: number): string {
        const totalSeconds = Math.floor(milliseconds / 1000);
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;

        return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    }
}
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom, Subject } from 'rxjs';

import { SpotifyService } from './spotify.services';

@Injectable({
    providedIn: 'root'
})
export class SpotifyPlaybackService {
    private readonly spotifyService = inject(SpotifyService);

    readonly simulationMode = signal(false);

    private player: Spotify.Player | null = null;
    private sdkPromise: Promise<void> | null = null;
    private finishingTrackId: string | null = null;

    private suspended = false;
    private playbackUsername: string | null = null;
    private connectionSession = 0;

    private initializing = false;
    private generation = 0;

    private progressInterval: ReturnType<typeof setInterval> | null = null;
    private readonly trackEndedSubject = new Subject<string>();
    readonly trackEnded$ = this.trackEndedSubject.asObservable();
    private static readonly END_MARGIN = 2000;

    readonly deviceId = signal<string | null>(null);
    readonly isReady = signal(false);
    readonly error = signal<string | null>(null);

    readonly isPlaying = signal(false);
    readonly position = signal(0);
    readonly duration = signal(0);
    readonly currentSpotifyId = signal<string | null>(null);

    readonly activeRoomId = signal<number | null>(null);
    readonly activeRoomRole = signal<'HOST' | 'PARTICIPANT' | null>(null);

    private readonly pendingCommands = new Set<Promise<void>>();
    readonly contextChanging = signal(false);

    private loadSDK(): Promise<void> {
        if (window.Spotify?.Player) {
            return Promise.resolve();
        }

        if (!this.sdkPromise) {
            this.sdkPromise = new Promise<void>((resolve, reject) => {

                window.onSpotifyWebPlaybackSDKReady = () => resolve();

                const script = document.createElement('script');

                script.src = 'https://sdk.scdn.co/spotify-player.js';
                script.async = true;

                script.onerror = () => {
                    script.remove();
                    reject(new Error('Unable to load Spotify SDK'));
                };

                document.head.appendChild(script);

            }).catch(error => {
                this.sdkPromise = null;
                throw error;
            });
        }

        return this.sdkPromise;
    }

    async initialize(): Promise<void> {
        if (this.initializing) return;

        if (this.player) {
            if (this.suspended) {
                const generation = this.generation;

                this.suspended = false;
                this.initializing = true;

                try {
                    const connected = await this.player.connect();

                    if (generation !== this.generation) return;

                    if (!connected) {
                        this.disconnect();
                    }
                } finally {
                    if (generation === this.generation) {
                        this.initializing = false;
                    }
                }
            }

            return;
        }

        this.initializing = true;
        this.error.set(null);
        const generation = ++this.generation;

        try {
            await this.loadSDK();

            if (generation !== this.generation) return;

            const player = new window.Spotify.Player({
                name: 'Music Fever',
                volume: 1,

                getOAuthToken: async callback => {
                    if (generation !== this.generation || this.suspended) return;

                    const session = this.connectionSession;

                    try {
                        const token = await firstValueFrom(
                            this.spotifyService.getAccessToken()
                        );

                        if (generation === this.generation &&
                            session === this.connectionSession &&
                            !this.suspended) {
                            callback(token);
                        }
                    } catch {
                        if (generation === this.generation &&
                            session === this.connectionSession &&
                            !this.suspended) {
                            this.error.set('Unable to obtain Spotify access token');
                            this.disconnect();
                        }
                    }
                }
            });

            this.player = player;

            player.addListener('ready', ({ device_id }) => {
                if (generation !== this.generation || this.suspended) return;

                this.deviceId.set(device_id);
                this.isReady.set(true);
                this.startProgressTracking();
            });

            player.addListener('not_ready', () => {
                if (generation !== this.generation || this.suspended) return;

                this.deviceId.set(null);
                this.isReady.set(false);
                this.stopProgressTracking();
                this.resetPlaybackState();
            });

            player.addListener('player_state_changed', state => {
                if (generation !== this.generation || this.suspended) return;

                if (!state) {
                    this.resetPlaybackState();
                    return;
                }

                this.updatePlaybackState(state);
            });

            player.addListener('initialization_error', () => {
                if (generation !== this.generation || this.suspended) return;

                this.error.set('Unable to initialize Spotify player');
                this.disconnect();
            });

            player.addListener('authentication_error', () => {
                if (generation !== this.generation || this.suspended) return;

                this.error.set('Spotify authentication failed');
                this.disconnect();
            });

            player.addListener('account_error', () => {
                if (generation !== this.generation || this.suspended) return;

                this.error.set('Spotify Premium is required');
                this.disconnect();
            });

            player.addListener('playback_error', () => {
                if (generation !== this.generation || this.suspended) return;

                this.error.set('Unable to play track');
            });

            player.addListener('autoplay_failed', () => {
                if (generation !== this.generation || this.suspended) return;

                this.error.set('Playback requires user interaction');
            });

            const connected = await player.connect();

            if (generation !== this.generation) return;

            if (!connected) {
                this.error.set('Unable to connect Spotify player');
                this.disconnect();
            }

        } catch {
            if (generation === this.generation) {
                this.error.set('Unable to initialize Spotify player');
                this.disconnect();
            }
        } finally {
            if (generation === this.generation) {
                this.initializing = false;
            }
        }
    }

    async playTrack(spotifyId: string): Promise<void> {
        const deviceId = this.deviceId();

        if (!this.player || !this.isReady() || !deviceId) {
            throw new Error('Spotify player is not ready');
        }

        this.error.set(null);

        try {
            await this.executeCommand(() =>
                firstValueFrom(this.spotifyService.playTrack(spotifyId, deviceId))
            );
        } catch {
            this.error.set('Unable to play track');
            throw new Error('Unable to play track');
        }
    }

    async pause(): Promise<void> {
        const player = this.getReadyPlayer();
        await this.executeCommand(() => player.pause());
    }

    async resume(): Promise<void> {
        const player = this.getReadyPlayer();
        await this.executeCommand(() => player.resume());
    }

    async togglePlay(): Promise<void> {
        const player = this.getReadyPlayer();
        await this.executeCommand(() => player.togglePlay());
    }

    disconnect(): void {
        this.suspended = false;
        this.connectionSession++;

        this.generation++;
        this.stopProgressTracking();
        this.player?.disconnect();
        this.player = null;

        this.initializing = false;
        this.deviceId.set(null);
        this.isReady.set(false);
        this.resetPlaybackState();
    }

    private getReadyPlayer(): Spotify.Player {
        if (!this.player || !this.isReady()) {
            throw new Error('Spotify player is not ready');
        }

        return this.player;
    }

    private resetPlaybackState(): void {
        this.finishingTrackId = null;
        this.isPlaying.set(false);
        this.position.set(0);
        this.duration.set(0);
        this.currentSpotifyId.set(null);
    }

    private startProgressTracking(): void {
        this.stopProgressTracking();

        const player = this.player;
        const generation = this.generation;

        if (!player) return;

        let pending = false;

        this.progressInterval = setInterval(async () => {
            if (!this.isReady() || pending) return;

            pending = true;

            try {
                const state = await player.getCurrentState();

                if (generation !== this.generation || !this.isReady()) return;

                if (!state) return;

                this.updatePlaybackState(state);

            } catch {
                // Ignore temporary playback state errors.
            } finally {
                pending = false;
            }
        }, 500);
    }

    async activateElement(): Promise<void> {
        const player = this.getReadyPlayer();
        await player.activateElement();
    }

    private stopProgressTracking(): void {
        if (this.progressInterval !== null) {
            clearInterval(this.progressInterval);
            this.progressInterval = null;
        }
    }

    async seek(position: number): Promise<void> {
        this.finishingTrackId = null;
        const player = this.getReadyPlayer();

        if (!Number.isFinite(position) || this.duration() <= 0) return;

        const validPosition = Math.round(
            Math.max(0, Math.min(position, this.duration()))
        );

        await this.executeCommand(() => player.seek(validPosition));
    }

    private updatePlaybackState(state: Spotify.PlaybackState): void {
        const spotifyId = state.track_window.current_track.id;

        const nearEnd =
            state.duration > 0 &&
            state.duration - state.position <= 3000;

        if (!state.paused) {
            this.finishingTrackId = nearEnd ? spotifyId : null;
        }

        const hasEnded =
            spotifyId !== null &&
            spotifyId === this.finishingTrackId &&
            state.paused &&
            (
                state.position === 0 ||
                state.disallows?.resuming === true
            );

        this.isPlaying.set(!state.paused);
        this.position.set(state.position);
        this.duration.set(state.duration);
        this.currentSpotifyId.set(spotifyId);

        if (hasEnded) {
            this.finishingTrackId = null;
            this.trackEndedSubject.next(spotifyId);
        }
    }

    setPlaybackUser(username: string | null): void {
        if (!username) {
            this.suspend();
            return;
        }

        if (this.playbackUsername !== username) {
            this.disconnect();
            this.playbackUsername = username;
        }
    }

    private suspend(): void {
        if (this.suspended) return;

        if (!this.player || this.initializing) {
            this.disconnect();
            return;
        }

        this.suspended = true;
        this.connectionSession++;

        this.stopProgressTracking();
        this.player.disconnect();

        this.deviceId.set(null);
        this.isReady.set(false);
        this.resetPlaybackState();
    }

    /* Room Playback */
    async enterRoom(id: number, role: 'HOST' | 'PARTICIPANT'): Promise<void> {
        if (this.activeRoomId() === id &&
            this.activeRoomRole() === role) return;

        this.activeRoomId.set(id);
        this.activeRoomRole.set(role);

        await this.stopPlayback();
    }

    async exitRoom(): Promise<void> {
        await this.stopPlayback();

        this.activeRoomId.set(null);
        this.activeRoomRole.set(null);
    }

    private async stopPlayback(): Promise<void> {
        this.contextChanging.set(true);
        this.finishingTrackId = null;

        const generation = this.generation;
        const hadPendingCommands = this.pendingCommands.size > 0;

        try {
            await Promise.allSettled([...this.pendingCommands]);

            if (generation !== this.generation) return;

            if (this.player && this.isReady() &&
                (this.isPlaying() || hadPendingCommands)) {

                await this.player.pause();
            }
        } catch {
            if (generation === this.generation) {
                this.disconnect();
            }
        } finally {
            this.finishingTrackId = null;
            this.contextChanging.set(false);
        }
    }
    private async executeCommand(command: () => Promise<void>): Promise<void> {
        if (this.contextChanging()) {
            throw new Error('Playback context is changing');
        }

        const pending = command();
        this.pendingCommands.add(pending);

        try {
            await pending;
        } finally {
            this.pendingCommands.delete(pending);
        }
    }
}
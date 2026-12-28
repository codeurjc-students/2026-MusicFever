import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ApplicationRef } from '@angular/core';
import { provideHttpClient, HttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { firstValueFrom, of, Subject, defer, throwError } from 'rxjs';
import { vi } from 'vitest';

import { PlayerComponent } from '../../app/components/player-component/player-component';
import { PlayerStateService } from '../../app/services/player-state.services';
import { QueueService } from '../../app/services/queue.services';
import { PlaylistService } from '../../app/services/playlist.services';
import { AuthService } from '../../app/services/auth.services';
import { SpotifyService } from '../../app/services/spotify.services';
import { SpotifyPlaybackService } from '../../app/services/spotify-playback.service';
import { RoomPlayerStateService } from '../../app/services/room-player-state.services';
import { mockAutomaticSessionRefresh } from './support/auth-support';
import { SearchResponse } from '../../app/model/search.model';
import { Track, TrackPlayer } from '../../app/model/track.model';
import { ActiveUser } from '../../app/model/user.model';

import {
    createAuthTestEnvironment,
    mockSpotifyPlayback,
    registerTestUser
} from './support/auth-support';

describe('PlayerStateService Backend Integration', () => {
    let playerState: PlayerStateService;
    let authService: AuthService;
    let http: HttpClient;

    let environment: ReturnType<typeof createAuthTestEnvironment>;
    let spotify: ReturnType<typeof mockSpotifyPlayback>;

    const apiUrl = 'https://127.0.0.1:8443/api/v1';

    beforeEach(async () => {
        environment = createAuthTestEnvironment();

        await TestBed.configureTestingModule({
            imports: [PlayerComponent],
            providers: [
                ...environment.providers,
                {
                    provide: MatSnackBar,
                    useValue: { open: vi.fn() }
                }
            ]
        }).compileComponents();

        authService = TestBed.inject(AuthService);
        playerState = TestBed.inject(PlayerStateService);
        http = TestBed.inject(HttpClient);

        mockAutomaticSessionRefresh();
        spotify = mockSpotifyPlayback();

        await registerTestUser(authService);

        const user = await firstValueFrom(authService.getCurrentUser());

        expect(user).not.toBeNull();

        authService.setCurrentUser(user);

        TestBed.tick();

        await vi.waitFor(() => {
            expect(spotify.playback.simulationMode()).toBe(true);
        }, { timeout: 5000 });

        await TestBed.inject(ApplicationRef).whenStable();
    });

    afterEach(() => {
        authService?.setCurrentUser(null);
        vi.restoreAllMocks();
    });

    async function findTrack(): Promise<Track> {
        const results = await firstValueFrom(
            http.get<SearchResponse>(`${apiUrl}/search`, {
                params: { search: 'Blinding Lights' },
                withCredentials: true
            })
        );

        expect(results.tracks.length).toBeGreaterThan(0);

        return results.tracks[0];
    }

    it('should play a track and update the player using the real API', async () => {
        const track = await findTrack();

        const fixture: ComponentFixture<PlayerComponent> =
            TestBed.createComponent(PlayerComponent);

        try {
            fixture.detectChanges();

            const element = fixture.nativeElement;

            expect(playerState.currentTrack()).toBeNull();
            expect(playerState.isPlaying()).toBe(false);

            expect(
                element.querySelector('.info-frame .title').textContent
            ).toContain('---');

            playerState.playTrack(track.id);

            await vi.waitFor(() => {
                fixture.detectChanges();

                expect(playerState.currentTrack()).not.toBeNull();
                expect(playerState.isPlaying()).toBe(true);
                expect(playerState.playbackLoading()).toBe(false);
            }, { timeout: 10000 });

            const currentTrack = playerState.currentTrack()!;

            expect(currentTrack.name).toBe(track.name);
            expect(playerState.playbackError()).toBeNull();

            expect(
                element.querySelector('.info-frame .title').textContent
            ).toContain(currentTrack.name);

            expect(
                element.querySelector('img').getAttribute('src')
            ).toBe(currentTrack.album.bigImage);

            expect(
                element.querySelector('.info-frame .description').textContent
            ).toContain(currentTrack.album.name);

            expect(
                element.querySelector('.duration-labels span:last-child').textContent
            ).toContain(currentTrack.formatDuration);

            const buttons = element.querySelectorAll('.player-button');

            expect(buttons[1].disabled).toBe(false);
            expect(buttons[1].textContent).toContain('pause');

            // Pause simulated playback
            buttons[1].click();
            fixture.detectChanges();

            expect(playerState.isPlaying()).toBe(false);
            expect(buttons[1].textContent).toContain('play_arrow');

            // Resume simulated playback
            buttons[1].click();
            fixture.detectChanges();

            expect(playerState.isPlaying()).toBe(true);
            expect(buttons[1].textContent).toContain('pause');

            // Verify that the backend stores the current track
            const queueService = TestBed.inject(QueueService);

            const storedTrack = await firstValueFrom(
                queueService.getTrackPlaying()
            );

            expect(storedTrack).toEqual(currentTrack);
            expect(spotify.initialize).not.toHaveBeenCalled();

        } finally {
            fixture.destroy();
        }
    }, 120000);

    it('should restore the current track and queue from the real API', async () => {
        const track = await findTrack();

        playerState.playTrack(track.id);

        await vi.waitFor(() => {
            expect(playerState.currentTrack()).not.toBeNull();
            expect(playerState.playbackLoading()).toBe(false);
        }, { timeout: 10000 });

        const currentTrack = playerState.currentTrack();

        playerState.currentTrack.set(null);

        playerState.loadPlayer();

        await vi.waitFor(() => {
            expect(playerState.currentTrack()).toEqual(currentTrack);
        }, { timeout: 10000 });

        expect(playerState.duration()).toBe(currentTrack!.duration);
        expect(playerState.canGoNext()).toBe(true);
    }, 120000);
});

// Spotify SDK mock

class SpotifyPlayerMock {
    static instances: SpotifyPlayerMock[] = [];

    readonly listeners = new Map<string, (event: unknown) => void>();

    connect = vi.fn().mockResolvedValue(true);
    disconnect = vi.fn();
    activateElement = vi.fn().mockResolvedValue(undefined);
    pause = vi.fn().mockResolvedValue(undefined);
    resume = vi.fn().mockResolvedValue(undefined);
    togglePlay = vi.fn().mockResolvedValue(undefined);
    seek = vi.fn().mockResolvedValue(undefined);
    getCurrentState = vi.fn().mockResolvedValue(null);

    addListener = vi.fn(
        (event: string, callback: (event: unknown) => void) => {
            this.listeners.set(event, callback);

            return true;
        }
    );

    constructor() {
        SpotifyPlayerMock.instances.push(this);
    }

    emit(event: string, payload?: unknown): void {
        this.listeners.get(event)?.(payload);
    }
}

describe('PlayerStateService Playback Integration', () => {
    let playerState: PlayerStateService;
    let authService: AuthService;
    let playback: SpotifyPlaybackService;
    let spotifyService: SpotifyService;
    let http: HttpTestingController;

    const user: ActiveUser = {
        username: 'Test user',
        email: 'Test Email',
        profilePicture: 'test-user.jpg',
        isAdmin: false
    };

    const spotifyId = '1234567890123456789012';
    const secondSpotifyId = '2234567890123456789012';
    const deviceId = 'test-device';

    const track: TrackPlayer = {
        name: 'Test track',
        spotifyId,
        duration: 210000,
        formatDuration: '3:30',
        album: {
            name: 'Test album',
            bigImage: 'test-album.jpg',
            artists: [{
                id: 1,
                name: 'Test artist',
                smallImage: 'test-artist.jpg'
            }]
        }
    };

    const secondTrack: TrackPlayer = {
        ...track,
        name: 'Second track',
        spotifyId: secondSpotifyId,
        duration: 180000,
        formatDuration: '3:00'
    };

    const unavailableTrack: TrackPlayer = {
        ...track,
        spotifyId: null
    };

    const queuedTrack: Track = {
        id: 2,
        name: 'Second track',
        number: 2,
        explicit: false,
        album: {
            id: 1,
            name: 'Test album',
            artists: [{
                id: 1,
                name: 'Test artist',
                smallImage: 'test-artist.jpg'
            }],
            totalTracks: 12,
            releaseDate: '2026-01-01',
            smallImage: 'test-album.jpg'
        }
    };

    // QueueServiceMock
    const queueMock = {
        getTrackPlaying: vi.fn(),
        getUserQueue: vi.fn(),
        hasPrevious: vi.fn(),
        playTrack: vi.fn(),
        getNextTrack: vi.fn(),
        getPreviousTrack: vi.fn(),
        clearQueue: vi.fn()
    };

    // PlaylistServiceMock
    const playlistMock = {
        playPlaylist: vi.fn()
    };

    // RoomPlayerStateServiceMock
    const roomPlayerStateMock = {
        reset: vi.fn()
    };

    beforeEach(() => {
        vi.clearAllMocks();
        vi.useFakeTimers();

        SpotifyPlayerMock.instances = [];

        vi.stubGlobal('Spotify', {
            Player: SpotifyPlayerMock
        });

        queueMock.getTrackPlaying.mockReturnValue(of(null));
        queueMock.getUserQueue.mockReturnValue(of([]));
        queueMock.hasPrevious.mockReturnValue(of(false));
        queueMock.playTrack.mockReturnValue(of(track));
        queueMock.getNextTrack.mockReturnValue(of(secondTrack));
        queueMock.getPreviousTrack.mockReturnValue(of(track));
        queueMock.clearQueue.mockReturnValue(of(undefined));

        playlistMock.playPlaylist.mockReturnValue(of(track));

        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                {
                    provide: QueueService,
                    useValue: queueMock
                },
                {
                    provide: PlaylistService,
                    useValue: playlistMock
                },
                {
                    provide: RoomPlayerStateService,
                    useValue: roomPlayerStateMock
                },
                {
                    provide: MatSnackBar,
                    useValue: { open: vi.fn() }
                },
                {
                    provide: Router,
                    useValue: {
                        navigate: vi.fn().mockResolvedValue(true)
                    }
                }
            ]
        });

        http = TestBed.inject(HttpTestingController);
        spotifyService = TestBed.inject(SpotifyService);

        vi.spyOn(spotifyService, 'getConnectionStatus')
            .mockReturnValue(of('DISCONNECTED'));

        vi.spyOn(spotifyService, 'playTrack')
            .mockReturnValue(of(undefined));

        authService = TestBed.inject(AuthService);
        playback = TestBed.inject(SpotifyPlaybackService);
        playerState = TestBed.inject(PlayerStateService);

        mockAutomaticSessionRefresh();
        authService.setCurrentUser(user);

        TestBed.tick();

        queueMock.getTrackPlaying.mockClear();
        queueMock.getUserQueue.mockClear();
        queueMock.hasPrevious.mockClear();
    });

    afterEach(() => {
        try {
            http.verify();
        } finally {
            authService?.setCurrentUser(null);
            playback.disconnect();

            vi.clearAllTimers();
            vi.useRealTimers();
            vi.restoreAllMocks();
            vi.unstubAllGlobals();
        }
    });

    // Test helpers

    async function settle(): Promise<void> {
        await vi.advanceTimersByTimeAsync(0);
    }

    async function enableSpotify(): Promise<SpotifyPlayerMock> {
        playback.simulationMode.set(false);

        await playback.initialize();

        const player =
            SpotifyPlayerMock.instances[SpotifyPlayerMock.instances.length - 1];

        player.emit('ready', { device_id: deviceId });

        return player;
    }

    function emitPlaybackState(
        player: SpotifyPlayerMock,
        position: number,
        paused = false,
        id: string | null = spotifyId,
        duration = 210000
    ): void {
        player.emit('player_state_changed', {
            paused,
            position,
            duration,
            track_window: {
                current_track: { id }
            },
            disallows: {
                resuming: false
            }
        });
    }

    /* Initial state */

    it('should initialize with an empty player state', () => {
        expect(playerState.currentTrack()).toBeNull();
        expect(playerState.queue()).toEqual([]);
        expect(playerState.isPlaying()).toBe(false);
        expect(playerState.canGoPrevious()).toBe(false);
        expect(playerState.canGoNext()).toBe(false);
        expect(playerState.playbackLoading()).toBe(false);
        expect(playerState.playbackError()).toBeNull();
        expect(playerState.simulationMessage()).toBe(false);
        expect(playerState.position()).toBe(0);
        expect(playerState.duration()).toBe(0);
        expect(playerState.progress()).toBe(0);
        expect(playerState.isRoomActive()).toBe(false);
    });

    /* Automatic loading on authentication changes */

    it('should automatically load the current track and queue when the authenticated user changes', () => {
        queueMock.getTrackPlaying.mockReturnValue(of(secondTrack));
        queueMock.getUserQueue.mockReturnValue(of([queuedTrack]));
        queueMock.hasPrevious.mockReturnValue(of(true));

        authService.setCurrentUser({
            ...user,
            username: 'Another user'
        });

        TestBed.tick();

        expect(queueMock.getTrackPlaying).toHaveBeenCalledTimes(1);
        expect(queueMock.getUserQueue).toHaveBeenCalledTimes(1);
        expect(queueMock.hasPrevious).toHaveBeenCalledTimes(1);

        expect(playerState.currentTrack()).toEqual(secondTrack);
        expect(playerState.queue()).toEqual([queuedTrack]);
        expect(playerState.canGoPrevious()).toBe(true);
        expect(playerState.isPlaying()).toBe(false);
    });

    it('should reset the player state when the user logs out', () => {
        playerState.currentTrack.set(track);
        playerState.queue.set([queuedTrack]);
        playerState.canGoPrevious.set(true);
        playerState.playbackError.set('Previous error');

        authService.setCurrentUser(null);

        TestBed.tick();

        expect(playerState.currentTrack()).toBeNull();
        expect(playerState.queue()).toEqual([]);
        expect(playerState.canGoPrevious()).toBe(false);
        expect(playerState.canGoNext()).toBe(false);
        expect(playerState.playbackError()).toBeNull();
        expect(playerState.isPlaying()).toBe(false);

        expect(queueMock.getTrackPlaying).not.toHaveBeenCalled();
        expect(queueMock.getUserQueue).not.toHaveBeenCalled();
        expect(queueMock.hasPrevious).not.toHaveBeenCalled();
    });

    /* Loading player information */

    it('should load the current track for an authenticated user', () => {
        queueMock.getTrackPlaying.mockReturnValue(of(track));

        playerState.loadCurrentTrack();

        expect(queueMock.getTrackPlaying).toHaveBeenCalledTimes(1);
        expect(playerState.currentTrack()).toEqual(track);
        expect(playerState.canGoNext()).toBe(true);
    });

    it('should not load the current track when unauthenticated', () => {
        authService.setCurrentUser(null);

        playerState.loadCurrentTrack();

        expect(queueMock.getTrackPlaying).not.toHaveBeenCalled();
    });

    it('should refresh the queue and previous-track availability', () => {
        queueMock.getUserQueue.mockReturnValue(of([queuedTrack]));
        queueMock.hasPrevious.mockReturnValue(of(true));

        playerState.refreshQueue();

        expect(playerState.queue()).toEqual([queuedTrack]);
        expect(playerState.canGoPrevious()).toBe(true);
        expect(queueMock.getUserQueue).toHaveBeenCalledTimes(1);
        expect(queueMock.hasPrevious).toHaveBeenCalledTimes(1);
    });

    it('should not refresh the queue when unauthenticated', () => {
        authService.setCurrentUser(null);

        playerState.refreshQueue();

        expect(queueMock.getUserQueue).not.toHaveBeenCalled();
        expect(queueMock.hasPrevious).not.toHaveBeenCalled();
    });

    it('should load the current track and queue when loading the player', () => {
        queueMock.getTrackPlaying.mockReturnValue(of(track));
        queueMock.getUserQueue.mockReturnValue(of([queuedTrack]));
        queueMock.hasPrevious.mockReturnValue(of(true));

        playerState.loadPlayer();

        expect(playerState.currentTrack()).toEqual(track);
        expect(playerState.queue()).toEqual([queuedTrack]);
        expect(playerState.canGoPrevious()).toBe(true);
        expect(playerState.canGoNext()).toBe(true);
    });

    /* Simulated playback */

    it('should play a track in simulation mode without requesting Spotify playback', async () => {
        playerState.playTrack(1);

        await settle();

        expect(queueMock.playTrack).toHaveBeenCalledExactlyOnceWith(1);
        expect(playerState.currentTrack()).toEqual(track);
        expect(playerState.isPlaying()).toBe(true);
        expect(playerState.playbackLoading()).toBe(false);
        expect(playerState.playbackError()).toBeNull();
        expect(spotifyService.playTrack).not.toHaveBeenCalled();
    });

    it('should play a track without a Spotify ID in simulation mode', async () => {
        queueMock.playTrack.mockReturnValue(of(unavailableTrack));

        playerState.playTrack(1);

        await settle();

        expect(playerState.currentTrack()).toEqual(unavailableTrack);
        expect(playerState.isPlaying()).toBe(true);
        expect(playerState.playbackError()).toBeNull();
    });

    it('should toggle simulated playback', async () => {
        playerState.playTrack(1);

        await settle();

        expect(playerState.isPlaying()).toBe(true);

        await playerState.togglePlay();

        expect(playerState.isPlaying()).toBe(false);

        await playerState.togglePlay();

        expect(playerState.isPlaying()).toBe(true);
        expect(spotifyService.playTrack).not.toHaveBeenCalled();
    });

    it('should do nothing when toggling playback without a current track', async () => {
        await playerState.togglePlay();

        expect(playerState.isPlaying()).toBe(false);
        expect(playerState.playbackLoading()).toBe(false);
        expect(playerState.simulationMessage()).toBe(false);
        expect(spotifyService.playTrack).not.toHaveBeenCalled();
    });

    /* Simulation message */

    it('should display the simulation message when playing a track', async () => {
        playerState.playTrack(1);

        await settle();

        expect(playerState.simulationMessage()).toBe(true);
    });

    it('should hide the simulation message after 2000 milliseconds', async () => {
        playerState.playTrack(1);

        await settle();

        expect(playerState.simulationMessage()).toBe(true);

        await vi.advanceTimersByTimeAsync(1999);

        expect(playerState.simulationMessage()).toBe(true);

        await vi.advanceTimersByTimeAsync(1);

        expect(playerState.simulationMessage()).toBe(false);
    });

    it('should display the simulation message when resuming playback', async () => {
        playerState.currentTrack.set(track);

        await playerState.togglePlay();

        expect(playerState.isPlaying()).toBe(true);
        expect(playerState.simulationMessage()).toBe(true);
    });

    it('should not display a new simulation message when pausing playback', async () => {
        playerState.playTrack(1);

        await settle();
        await vi.advanceTimersByTimeAsync(2000);
        await playerState.togglePlay();

        expect(playerState.isPlaying()).toBe(false);
        expect(playerState.simulationMessage()).toBe(false);
    });

    it('should not display the simulation message when navigating to the next track', async () => {
        playerState.currentTrack.set(track);

        playerState.nextTrack();

        await settle();

        expect(playerState.currentTrack()).toEqual(secondTrack);
        expect(playerState.simulationMessage()).toBe(false);
    });

    it('should not display the simulation message when navigating to the previous track', async () => {
        playerState.currentTrack.set(secondTrack);

        playerState.previousTrack();

        await settle();

        expect(playerState.currentTrack()).toEqual(track);
        expect(playerState.simulationMessage()).toBe(false);
    });

    /* Spotify playback */

    it('should request Spotify playback when playing a track', async () => {
        const player = await enableSpotify();

        playerState.playTrack(1);

        await settle();

        expect(player.activateElement).toHaveBeenCalledTimes(1);
        expect(queueMock.playTrack).toHaveBeenCalledExactlyOnceWith(1);

        expect(spotifyService.playTrack)
            .toHaveBeenCalledExactlyOnceWith(spotifyId, deviceId);

        expect(playerState.currentTrack()).toEqual(track);
        expect(playerState.simulationMessage()).toBe(false);
        expect(playerState.playbackError()).toBeNull();
    });

    it('should activate the Spotify element before requesting playback', async () => {
        const player = await enableSpotify();

        playerState.playTrack(1);

        await settle();

        expect(player.activateElement.mock.invocationCallOrder[0])
            .toBeLessThan(
                vi.mocked(spotifyService.playTrack).mock.invocationCallOrder[0]
            );
    });

    it('should pause the existing Spotify playback before playing a new track', async () => {
        const player = await enableSpotify();

        playerState.currentTrack.set(track);

        emitPlaybackState(player, 15000);

        queueMock.playTrack.mockReturnValue(of(secondTrack));

        playerState.playTrack(2);

        await settle();

        expect(player.pause).toHaveBeenCalledTimes(1);

        expect(spotifyService.playTrack)
            .toHaveBeenCalledExactlyOnceWith(secondSpotifyId, deviceId);

        expect(player.activateElement.mock.invocationCallOrder[0])
            .toBeLessThan(
                vi.mocked(spotifyService.playTrack).mock.invocationCallOrder[0]
            );

        expect(playerState.currentTrack()).toEqual(secondTrack);
    });

    it('should not pause Spotify when previous playback is already paused', async () => {
        const player = await enableSpotify();

        emitPlaybackState(player, 15000, true);

        playerState.playTrack(1);

        await settle();

        expect(player.pause).not.toHaveBeenCalled();
        expect(spotifyService.playTrack).toHaveBeenCalledTimes(1);
    });

    it('should report an error when the selected track has no Spotify ID', async () => {
        await enableSpotify();

        queueMock.playTrack.mockReturnValue(of(unavailableTrack));

        playerState.playTrack(1);

        await settle();

        expect(playerState.currentTrack()).toEqual(unavailableTrack);
        expect(playerState.playbackError()).toBe('Unable to play track');
        expect(playerState.playbackLoading()).toBe(false);
        expect(spotifyService.playTrack).not.toHaveBeenCalled();
    });

    /* Playback state synchronization */

    it('should report playing when Spotify is playing the selected track', async () => {
        const player = await enableSpotify();

        playerState.currentTrack.set(track);

        emitPlaybackState(player, 15000);

        expect(playerState.isPlaying()).toBe(true);
    });

    it('should report paused when Spotify pauses the selected track', async () => {
        const player = await enableSpotify();

        playerState.currentTrack.set(track);

        emitPlaybackState(player, 15000, true);

        expect(playerState.isPlaying()).toBe(false);
    });

    it('should not report playing when Spotify is playing a different track', async () => {
        const player = await enableSpotify();

        playerState.currentTrack.set(track);

        emitPlaybackState(player, 15000, false, secondSpotifyId);

        expect(playerState.isPlaying()).toBe(false);
    });

    it('should not report playing when no current track exists', async () => {
        const player = await enableSpotify();

        emitPlaybackState(player, 15000);

        expect(playerState.currentTrack()).toBeNull();
        expect(playerState.isPlaying()).toBe(false);
    });

    /* Toggle Spotify playback */

    it('should toggle Spotify playback when the current track matches the SDK track', async () => {
        const player = await enableSpotify();

        playerState.currentTrack.set(track);

        emitPlaybackState(player, 15000);

        await playerState.togglePlay();

        expect(player.activateElement).toHaveBeenCalledTimes(1);
        expect(player.togglePlay).toHaveBeenCalledTimes(1);

        expect(spotifyService.playTrack).not.toHaveBeenCalled();
        expect(playerState.playbackLoading()).toBe(false);
    });

    it('should start Spotify playback when the selected track differs from the SDK track', async () => {
        const player = await enableSpotify();

        playerState.currentTrack.set(track);

        emitPlaybackState(player, 15000, true, secondSpotifyId);

        await playerState.togglePlay();

        expect(player.activateElement).toHaveBeenCalledTimes(1);
        expect(player.togglePlay).not.toHaveBeenCalled();

        expect(spotifyService.playTrack)
            .toHaveBeenCalledExactlyOnceWith(spotifyId, deviceId);
    });

    it('should report an error when toggling Spotify playback fails', async () => {
        const player = await enableSpotify();

        playerState.currentTrack.set(track);

        emitPlaybackState(player, 15000);

        player.togglePlay.mockRejectedValueOnce(new Error('Toggle failed'));

        await playerState.togglePlay();

        expect(playerState.playbackError()).toBe('Unable to control playback');
        expect(playerState.playbackLoading()).toBe(false);
    });

    it('should clear previous playback errors when toggling playback', async () => {
        const player = await enableSpotify();

        playerState.currentTrack.set(track);
        playerState.playbackError.set('Previous error');

        emitPlaybackState(player, 15000);

        await playerState.togglePlay();

        expect(playerState.playbackError()).toBeNull();
    });

    /* Queue navigation */

    it('should navigate to the next track', async () => {
        playerState.currentTrack.set(track);

        playerState.nextTrack();

        await settle();

        expect(queueMock.getNextTrack).toHaveBeenCalledTimes(1);
        expect(playerState.currentTrack()).toEqual(secondTrack);
        expect(playerState.isPlaying()).toBe(true);
    });

    it('should navigate to the previous track', async () => {
        playerState.currentTrack.set(secondTrack);

        playerState.previousTrack();

        await settle();

        expect(queueMock.getPreviousTrack).toHaveBeenCalledTimes(1);
        expect(playerState.currentTrack()).toEqual(track);
        expect(playerState.isPlaying()).toBe(true);
    });

    it('should clear the current track when the next-track response is empty', async () => {
        playerState.currentTrack.set(track);

        queueMock.getNextTrack.mockReturnValue(of(null));

        playerState.nextTrack();

        await settle();

        expect(playerState.currentTrack()).toBeNull();
        expect(playerState.isPlaying()).toBe(false);
        expect(playerState.canGoNext()).toBe(false);
    });

    it('should clear the current track when the previous-track response is empty', async () => {
        playerState.currentTrack.set(track);

        queueMock.getPreviousTrack.mockReturnValue(of(null));

        playerState.previousTrack();

        await settle();

        expect(playerState.currentTrack()).toBeNull();
        expect(playerState.isPlaying()).toBe(false);
    });

    it('should refresh the queue and navigation controls after changing tracks', async () => {
        queueMock.getUserQueue.mockReturnValue(of([queuedTrack]));
        queueMock.hasPrevious.mockReturnValue(of(true));

        playerState.playTrack(1);

        await settle();

        expect(queueMock.getUserQueue).toHaveBeenCalledTimes(1);
        expect(queueMock.hasPrevious).toHaveBeenCalledTimes(1);

        expect(playerState.queue()).toEqual([queuedTrack]);
        expect(playerState.canGoPrevious()).toBe(true);
    });

    it('should stop Spotify playback when the queue has no next track', async () => {
        const player = await enableSpotify();

        playerState.currentTrack.set(track);

        emitPlaybackState(player, 15000);

        queueMock.getNextTrack.mockReturnValue(of(null));

        playerState.nextTrack();

        await settle();

        expect(player.pause).toHaveBeenCalledTimes(1);
        expect(playerState.currentTrack()).toBeNull();
        expect(playerState.isPlaying()).toBe(false);

        expect(spotifyService.playTrack).not.toHaveBeenCalled();
    });

    /* Playlist playback */

    it('should play the first track returned by PlaylistService', async () => {
        playerState.playPlaylist(5);

        await settle();

        expect(playlistMock.playPlaylist).toHaveBeenCalledExactlyOnceWith(5);

        expect(playerState.currentTrack()).toEqual(track);
        expect(playerState.isPlaying()).toBe(true);
        expect(playerState.simulationMessage()).toBe(true);
    });

    it('should preserve the current track when playing an empty playlist', async () => {
        playerState.currentTrack.set(track);

        playlistMock.playPlaylist.mockReturnValue(of(null));

        playerState.playPlaylist(5);

        await settle();

        expect(playerState.currentTrack()).toEqual(track);
        expect(queueMock.getUserQueue).not.toHaveBeenCalled();
        expect(spotifyService.playTrack).not.toHaveBeenCalled();
        expect(playerState.playbackLoading()).toBe(false);
    });

    it('should play a playlist through Spotify when simulation mode is disabled', async () => {
        const player = await enableSpotify();

        playerState.playPlaylist(5);

        await settle();

        expect(playlistMock.playPlaylist).toHaveBeenCalledExactlyOnceWith(5);
        expect(player.activateElement).toHaveBeenCalledTimes(1);

        expect(spotifyService.playTrack)
            .toHaveBeenCalledExactlyOnceWith(spotifyId, deviceId);

        expect(playerState.simulationMessage()).toBe(false);
    });

    /* Clear queue */

    it('should clear the queue and refresh navigation controls', () => {
        playerState.queue.set([queuedTrack]);
        playerState.canGoPrevious.set(true);

        playerState.clearQueue();

        expect(queueMock.clearQueue).toHaveBeenCalledTimes(1);
        expect(queueMock.getUserQueue).toHaveBeenCalledTimes(1);
        expect(queueMock.hasPrevious).toHaveBeenCalledTimes(1);

        expect(playerState.queue()).toEqual([]);
        expect(playerState.canGoPrevious()).toBe(false);
    });

    it('should preserve the current track when clearing the queue', () => {
        playerState.currentTrack.set(track);

        playerState.clearQueue();

        expect(playerState.currentTrack()).toEqual(track);
    });

    it('should not refresh the queue when clearing it fails', () => {
        const error = new Error('Clear failed');

        const consoleErrorMock = vi.spyOn(console, 'error')
            .mockImplementation(() => { });

        queueMock.clearQueue.mockReturnValue(throwError(() => error));

        playerState.queue.set([queuedTrack]);

        playerState.clearQueue();

        expect(consoleErrorMock).toHaveBeenCalledWith(error);
        expect(queueMock.getUserQueue).not.toHaveBeenCalled();

        expect(playerState.queue()).toEqual([queuedTrack]);
    });

    /* Automatic track advancement */

    it('should automatically advance when the selected Spotify track finishes', async () => {
        const player = await enableSpotify();

        playerState.currentTrack.set(track);

        emitPlaybackState(player, track.duration - 1000);
        emitPlaybackState(player, 0, true);

        await settle();

        expect(queueMock.getNextTrack).toHaveBeenCalledTimes(1);
        expect(playerState.currentTrack()).toEqual(secondTrack);

        expect(spotifyService.playTrack)
            .toHaveBeenCalledExactlyOnceWith(secondSpotifyId, deviceId);

        expect(player.activateElement).not.toHaveBeenCalled();
    });

    it('should not automatically advance when another Spotify track finishes', async () => {
        const player = await enableSpotify();

        playerState.currentTrack.set(track);

        emitPlaybackState(player, 209000, false, secondSpotifyId);
        emitPlaybackState(player, 0, true, secondSpotifyId);

        await settle();

        expect(queueMock.getNextTrack).not.toHaveBeenCalled();
        expect(playerState.currentTrack()).toEqual(track);
    });

    it('should not automatically advance in simulation mode', async () => {
        const player = await enableSpotify();

        playerState.currentTrack.set(track);

        playback.simulationMode.set(true);

        emitPlaybackState(player, 209000);
        emitPlaybackState(player, 0, true);

        await settle();

        expect(queueMock.getNextTrack).not.toHaveBeenCalled();
    });

    it('should not automatically advance while another playback operation is loading', async () => {
        const player = await enableSpotify();

        playerState.currentTrack.set(track);
        playerState.playbackLoading.set(true);

        emitPlaybackState(player, 209000);
        emitPlaybackState(player, 0, true);

        await settle();

        expect(queueMock.getNextTrack).not.toHaveBeenCalled();
    });

    it('should not automatically advance while a room is active', async () => {
        const player = await enableSpotify();

        playerState.currentTrack.set(track);

        playback.activeRoomId.set(7);
        playback.activeRoomRole.set('HOST');

        emitPlaybackState(player, 209000);
        emitPlaybackState(player, 0, true);

        await settle();

        expect(queueMock.getNextTrack).not.toHaveBeenCalled();
    });

    /* Playback progress */

    it('should expose the current track duration in milliseconds', () => {
        playerState.currentTrack.set(track);

        expect(playerState.duration()).toBe(210000);
    });

    it('should expose the Spotify position when the track IDs match', async () => {
        const player = await enableSpotify();

        playerState.currentTrack.set(track);

        emitPlaybackState(player, 105000);

        expect(playerState.position()).toBe(105000);
        expect(playerState.duration()).toBe(210000);
        expect(playerState.progress()).toBe(50);
    });

    it('should return zero progress when Spotify is playing a different track', async () => {
        const player = await enableSpotify();

        playerState.currentTrack.set(track);

        emitPlaybackState(player, 105000, false, secondSpotifyId);

        expect(playerState.position()).toBe(0);
        expect(playerState.progress()).toBe(0);
    });

    it('should return zero progress when there is no current track', async () => {
        const player = await enableSpotify();

        emitPlaybackState(player, 105000);

        expect(playerState.position()).toBe(0);
        expect(playerState.duration()).toBe(0);
        expect(playerState.progress()).toBe(0);
    });

    it('should return zero progress for a track with zero duration', async () => {
        const player = await enableSpotify();

        playerState.currentTrack.set({
            ...track,
            duration: 0
        });

        emitPlaybackState(player, 105000);

        expect(playerState.progress()).toBe(0);
    });

    it('should limit playback progress to 100 percent', async () => {
        const player = await enableSpotify();

        playerState.currentTrack.set(track);

        emitPlaybackState(player, 220000);

        expect(playerState.progress()).toBe(100);
    });

    /* Seeking */

    it('should seek through Spotify when the selected track matches the SDK track', async () => {
        const player = await enableSpotify();

        playerState.currentTrack.set(track);

        emitPlaybackState(player, 15000);

        await playerState.seek(60000);

        expect(player.seek).toHaveBeenCalledExactlyOnceWith(60000);
    });

    it('should not seek when there is no current track', async () => {
        const player = await enableSpotify();

        await playerState.seek(60000);

        expect(player.seek).not.toHaveBeenCalled();
    });

    it('should not seek when the selected track has no Spotify ID', async () => {
        const player = await enableSpotify();

        playerState.currentTrack.set(unavailableTrack);

        await playerState.seek(60000);

        expect(player.seek).not.toHaveBeenCalled();
    });

    it('should not seek when Spotify is playing a different track', async () => {
        const player = await enableSpotify();

        playerState.currentTrack.set(track);

        emitPlaybackState(player, 15000, false, secondSpotifyId);

        await playerState.seek(60000);

        expect(player.seek).not.toHaveBeenCalled();
    });

    it('should not seek during a pending playback operation', async () => {
        const player = await enableSpotify();

        playerState.currentTrack.set(track);
        playerState.playbackLoading.set(true);

        emitPlaybackState(player, 15000);

        await playerState.seek(60000);

        expect(player.seek).not.toHaveBeenCalled();
    });

    it('should report an error when Spotify seeking fails', async () => {
        const player = await enableSpotify();

        playerState.currentTrack.set(track);

        emitPlaybackState(player, 15000);

        player.seek.mockRejectedValueOnce(new Error('Seek failed'));

        await playerState.seek(60000);

        expect(playerState.playbackError()).toBe('Unable to change playback position');
    });

    /* Playback loading */

    it('should remain loading until the queue response is received', async () => {
        const response = new Subject<TrackPlayer | null>();

        queueMock.playTrack.mockReturnValue(response.asObservable());

        playerState.playTrack(1);

        expect(playerState.playbackLoading()).toBe(true);
        expect(playerState.currentTrack()).toBeNull();

        response.next(track);
        response.complete();

        await settle();

        expect(playerState.playbackLoading()).toBe(false);
        expect(playerState.currentTrack()).toEqual(track);
    });

    it('should remain loading until Spotify playback completes', async () => {
        await enableSpotify();

        const response = new Subject<void>();

        vi.mocked(spotifyService.playTrack)
            .mockReturnValue(response.asObservable());

        playerState.playTrack(1);

        await settle();

        expect(playerState.currentTrack()).toEqual(track);
        expect(playerState.playbackLoading()).toBe(true);

        response.next();
        response.complete();

        await settle();

        expect(playerState.playbackLoading()).toBe(false);
    });

    it('should prevent multiple simultaneous track-change requests', async () => {
        const response = new Subject<TrackPlayer | null>();
        const secondRequest = vi.fn(() => of(secondTrack));

        queueMock.playTrack.mockReturnValue(response.asObservable());
        queueMock.getNextTrack.mockReturnValue(defer(secondRequest));

        playerState.playTrack(1);
        playerState.nextTrack();

        expect(playerState.playbackLoading()).toBe(true);
        expect(secondRequest).not.toHaveBeenCalled();

        response.next(track);
        response.complete();

        await settle();

        expect(playerState.currentTrack()).toEqual(track);
        expect(playerState.playbackLoading()).toBe(false);
    });

    it('should prevent toggling playback while changing tracks', async () => {
        const response = new Subject<TrackPlayer | null>();

        playerState.currentTrack.set(track);

        queueMock.playTrack.mockReturnValue(response.asObservable());

        playerState.playTrack(2);

        await playerState.togglePlay();

        expect(playerState.isPlaying()).toBe(false);

        response.next(secondTrack);
        response.complete();

        await settle();

        expect(playerState.currentTrack()).toEqual(secondTrack);
        expect(playerState.isPlaying()).toBe(true);
    });

    /* Error handling */

    it('should report an error when the queue request fails', async () => {
        queueMock.playTrack.mockReturnValue(
            throwError(() => new Error('Queue error'))
        );

        playerState.playTrack(1);

        await settle();

        expect(playerState.playbackError()).toBe('Unable to play track');
        expect(playerState.playbackLoading()).toBe(false);
        expect(playerState.currentTrack()).toBeNull();
    });

    it('should report an error when Spotify playback fails', async () => {
        await enableSpotify();

        vi.mocked(spotifyService.playTrack).mockReturnValue(
            throwError(() => new Error('Spotify unavailable'))
        );

        playerState.playTrack(1);

        await settle();

        expect(playerState.playbackError()).toBe('Unable to play track');
        expect(playerState.playbackLoading()).toBe(false);
        expect(playerState.currentTrack()).toEqual(track);
    });

    it('should report an error when activating the Spotify element fails', async () => {
        const player = await enableSpotify();

        const queueRequest = vi.fn(() => of(track));

        queueMock.playTrack.mockReturnValue(defer(queueRequest));

        player.activateElement.mockRejectedValueOnce(
            new Error('Activation failed')
        );

        playerState.playTrack(1);

        await settle();

        expect(playerState.playbackError()).toBe('Unable to play track');
        expect(playerState.playbackLoading()).toBe(false);

        expect(queueRequest).not.toHaveBeenCalled();
        expect(spotifyService.playTrack).not.toHaveBeenCalled();
    });

    it('should allow playback again after a failed request', async () => {
        queueMock.playTrack.mockReturnValueOnce(
            throwError(() => new Error('Queue error'))
        );

        playerState.playTrack(1);

        await settle();

        expect(playerState.playbackError()).toBe('Unable to play track');

        playerState.playTrack(1);

        await settle();

        expect(playerState.currentTrack()).toEqual(track);
        expect(playerState.playbackError()).toBeNull();
        expect(playerState.playbackLoading()).toBe(false);
        expect(playerState.isPlaying()).toBe(true);
    });

    /* Authentication restrictions */

    it('should not execute track-change requests when unauthenticated', async () => {
        const request = vi.fn(() => of(track));

        queueMock.playTrack.mockReturnValue(defer(request));

        authService.setCurrentUser(null);

        playerState.playTrack(1);

        await settle();

        expect(request).not.toHaveBeenCalled();
        expect(playerState.currentTrack()).toBeNull();
        expect(playerState.playbackLoading()).toBe(false);
    });

    it('should ignore a pending track response after logout', async () => {
        const response = new Subject<TrackPlayer | null>();

        queueMock.playTrack.mockReturnValue(response.asObservable());

        playerState.playTrack(1);

        authService.setCurrentUser(null);

        response.next(track);
        response.complete();

        await settle();

        expect(playerState.currentTrack()).toBeNull();
        expect(playerState.isPlaying()).toBe(false);
        expect(playerState.playbackLoading()).toBe(false);
    });

    it('should ignore a pending track response after the authenticated user changes', async () => {
        const response = new Subject<TrackPlayer | null>();

        queueMock.playTrack.mockReturnValue(response.asObservable());

        playerState.playTrack(1);

        authService.setCurrentUser({
            username: 'Another user',
            email: 'Another email',
            profilePicture: 'another-user.jpg',
            isAdmin: false
        });

        response.next(track);
        response.complete();

        await settle();

        expect(playerState.currentTrack()).toBeNull();
        expect(playerState.playbackLoading()).toBe(false);
    });

    /* Room restrictions */

    it('should detect when a room is active', async () => {
        expect(playerState.isRoomActive()).toBe(false);

        await playback.enterRoom(7, 'HOST');

        expect(playerState.isRoomActive()).toBe(true);

        await playback.exitRoom();

        expect(playerState.isRoomActive()).toBe(false);
    });

    it('should not report individual playback while a room is active', async () => {
        playerState.playTrack(1);

        await settle();

        expect(playerState.isPlaying()).toBe(true);

        await playback.enterRoom(7, 'HOST');

        expect(playerState.isPlaying()).toBe(false);
    });

    it.each(['HOST', 'PARTICIPANT'] as const)(
        'should block individual track playback while in a room as %s',
        async (role) => {
            const request = vi.fn(() => of(track));

            queueMock.playTrack.mockReturnValue(defer(request));

            await playback.enterRoom(7, role);

            playerState.playTrack(1);

            await settle();

            expect(request).not.toHaveBeenCalled();
            expect(playerState.currentTrack()).toBeNull();
            expect(playerState.playbackLoading()).toBe(false);
        }
    );

    it('should block next-track requests while a room is active', async () => {
        const request = vi.fn(() => of(secondTrack));

        queueMock.getNextTrack.mockReturnValue(defer(request));

        await playback.enterRoom(7, 'HOST');

        playerState.nextTrack();

        await settle();

        expect(request).not.toHaveBeenCalled();
    });

    it('should block previous-track requests while a room is active', async () => {
        const request = vi.fn(() => of(track));

        queueMock.getPreviousTrack.mockReturnValue(defer(request));

        await playback.enterRoom(7, 'HOST');

        playerState.previousTrack();

        await settle();

        expect(request).not.toHaveBeenCalled();
    });

    it('should block playlist playback while a room is active', async () => {
        const request = vi.fn(() => of(track));

        playlistMock.playPlaylist.mockReturnValue(defer(request));

        await playback.enterRoom(7, 'PARTICIPANT');

        playerState.playPlaylist(5);

        await settle();

        expect(request).not.toHaveBeenCalled();
    });

    it('should block individual playback controls while a room is active', async () => {
        const player = await enableSpotify();

        playerState.currentTrack.set(track);

        emitPlaybackState(player, 15000, true);

        await playback.enterRoom(7, 'HOST');

        await playerState.togglePlay();
        await playerState.seek(60000);

        expect(player.activateElement).not.toHaveBeenCalled();
        expect(player.togglePlay).not.toHaveBeenCalled();
        expect(player.seek).not.toHaveBeenCalled();
        expect(spotifyService.playTrack).not.toHaveBeenCalled();
    });

    it('should ignore a pending track response when entering a room', async () => {
        const response = new Subject<TrackPlayer | null>();

        queueMock.playTrack.mockReturnValue(response.asObservable());

        playerState.playTrack(1);

        await playback.enterRoom(7, 'HOST');

        response.next(track);
        response.complete();

        await settle();

        expect(playerState.currentTrack()).toBeNull();
        expect(playerState.isPlaying()).toBe(false);
        expect(playerState.playbackLoading()).toBe(false);
    });

    it('should allow individual playback again after leaving a room', async () => {
        await playback.enterRoom(7, 'HOST');
        await playback.exitRoom();

        playerState.playTrack(1);

        await settle();

        expect(playerState.isRoomActive()).toBe(false);
        expect(playerState.currentTrack()).toEqual(track);
        expect(playerState.isPlaying()).toBe(true);
    });
});
import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors, withNoXsrfProtection } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

import { SpotifyPlaybackService } from '../../app/services/spotify-playback.service';
import { SpotifyService } from '../../app/services/spotify.services';
import { CsrfService } from '../../app/services/csrf.services';
import { csrfInterceptor } from '../../app/interceptors/csrf.interceptor';

interface TestPlaybackState {
    paused: boolean;
    position: number;
    duration: number;
    track_window: {
        current_track: {
            id: string | null;
        };
    };
    disallows: {
        resuming: boolean;
    };
}

interface TestPlayerOptions {
    name: string;
    volume: number;
    getOAuthToken: (callback: (token: string) => void) => Promise<void>;
}

// Spotify SDK mock

class SpotifyPlayerMock {
    static instances: SpotifyPlayerMock[] = [];

    readonly listeners = new Map<string, (event: unknown) => void>();

    connect = vi.fn<() => Promise<boolean>>().mockResolvedValue(true);
    disconnect = vi.fn();

    pause = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
    resume = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
    togglePlay = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
    activateElement = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
    seek = vi.fn<(position: number) => Promise<void>>().mockResolvedValue(undefined);

    getCurrentState = vi.fn<() => Promise<TestPlaybackState | null>>().mockResolvedValue(null);

    addListener = vi.fn((event: string, callback: (event: unknown) => void) => {
        this.listeners.set(event, callback);
        return true;
    });

    constructor(readonly options: TestPlayerOptions) {
        SpotifyPlayerMock.instances.push(this);
    }

    emit(event: string, payload?: unknown): void {
        this.listeners.get(event)?.(payload);
    }
}

describe('SpotifyPlaybackService Integration', () => {
    let service: SpotifyPlaybackService;
    let http: HttpTestingController;

    const apiUrl = 'https://127.0.0.1:8443/api/v1/spotify';
    const csrfUrl = 'https://127.0.0.1:8443/api/v1/auth/csrf';

    const spotifyId = '1234567890123456789012';
    const secondSpotifyId = '2234567890123456789012';
    const deviceId = 'test-device';
    const accessToken = 'test-access-token';
    const csrfToken = 'test-csrf-token';
    const duration = 210000;

    beforeEach(() => {
        vi.useFakeTimers();

        SpotifyPlayerMock.instances = [];

        vi.stubGlobal('Spotify', {
            Player: SpotifyPlayerMock
        });

        vi.stubGlobal('onSpotifyWebPlaybackSDKReady', undefined);

        TestBed.configureTestingModule({
            providers: [
                SpotifyPlaybackService,
                SpotifyService,
                CsrfService,
                provideHttpClient(withNoXsrfProtection(), withInterceptors([csrfInterceptor])),
                provideHttpClientTesting()
            ]
        });

        service = TestBed.inject(SpotifyPlaybackService);
        http = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
        try {
            http.verify();
        } finally {
            service.disconnect();

            vi.clearAllTimers();
            vi.useRealTimers();
            vi.restoreAllMocks();
            vi.unstubAllGlobals();
        }
    });

    // Test helpers

    function getPlayer(): SpotifyPlayerMock {
        const player = SpotifyPlayerMock.instances[SpotifyPlayerMock.instances.length - 1];

        expect(player).toBeDefined();

        return player!;
    }

    async function initializePlayer(): Promise<SpotifyPlayerMock> {
        await service.initialize();

        return getPlayer();
    }

    async function readyPlayer(): Promise<SpotifyPlayerMock> {
        const player = await initializePlayer();

        player.emit('ready', { device_id: deviceId });

        return player;
    }

    function createState(position = 0, paused = false, id: string | null = spotifyId, resuming = false): TestPlaybackState {
        return {
            paused,
            position,
            duration,
            track_window: {
                current_track: {
                    id
                }
            },
            disallows: {
                resuming
            }
        };
    }

    function expectResetPlaybackState(): void {
        expect(service.isPlaying()).toBe(false);
        expect(service.position()).toBe(0);
        expect(service.duration()).toBe(0);
        expect(service.currentSpotifyId()).toBeNull();
    }

    function expectDisconnectedPlayer(): void {
        expect(service.isReady()).toBe(false);
        expect(service.deviceId()).toBeNull();

        expectResetPlaybackState();
    }

    function respondWithCsrfToken(): void {
        const request = http.expectOne({ method: 'GET', url: csrfUrl });

        expect(request.request.withCredentials).toBe(true);
        expect(request.request.headers.has('X-XSRF-TOKEN')).toBe(false);

        request.flush({
            token: csrfToken,
            headerName: 'X-XSRF-TOKEN',
            parameterName: '_csrf'
        });
    }

    function expectSpotifyPost(endpoint: string) {
        respondWithCsrfToken();

        const request = http.expectOne({ method: 'POST', url: `${apiUrl}/${endpoint}` });

        expect(request.request.withCredentials).toBe(true);
        expect(request.request.headers.get('X-XSRF-TOKEN')).toBe(csrfToken);

        return request;
    }

    function deferred<T>() {
        let resolve!: (value: T) => void;
        let reject!: (reason?: unknown) => void;

        const promise = new Promise<T>((res, rej) => {
            resolve = res;
            reject = rej;
        });

        return { promise, resolve, reject };
    }

    /* Initial state */

    it('should initialize with an empty playback state', () => {
        expectDisconnectedPlayer();

        expect(service.error()).toBeNull();
        expect(service.simulationMode()).toBe(false);
        expect(service.activeRoomId()).toBeNull();
        expect(service.activeRoomRole()).toBeNull();
        expect(service.contextChanging()).toBe(false);
    });

    /* SDK loading */

    it('should load the Spotify SDK when it is not available', async () => {
        vi.stubGlobal('Spotify', undefined);

        const appendChild = vi.spyOn(document.head, 'appendChild').mockImplementation(<T extends Node>(node: T): T => node);

        const initialization = service.initialize();

        expect(appendChild).toHaveBeenCalledTimes(1);

        const script = appendChild.mock.calls[0][0] as HTMLScriptElement;

        expect(script.src).toBe('https://sdk.scdn.co/spotify-player.js');
        expect(script.async).toBe(true);

        vi.stubGlobal('Spotify', {
            Player: SpotifyPlayerMock
        });

        window.onSpotifyWebPlaybackSDKReady();

        await initialization;

        expect(SpotifyPlayerMock.instances.length).toBe(1);
        expect(getPlayer().connect).toHaveBeenCalledTimes(1);
    });

    it('should report an initialization error when the SDK cannot be loaded', async () => {
        vi.stubGlobal('Spotify', undefined);

        const appendChild = vi.spyOn(document.head, 'appendChild').mockImplementation(<T extends Node>(node: T): T => node);

        const initialization = service.initialize();

        const script = appendChild.mock.calls[0][0] as HTMLScriptElement;

        script.dispatchEvent(new Event('error'));

        await initialization;

        expect(service.error()).toBe('Unable to initialize Spotify player');
        expect(SpotifyPlayerMock.instances.length).toBe(0);

        expectDisconnectedPlayer();
    });

    /* SDK initialization */

    it('should initialize the Spotify player with the expected configuration', async () => {
        const player = await initializePlayer();

        expect(player.options.name).toBe('Music Fever');
        expect(player.options.volume).toBe(1);
        expect(typeof player.options.getOAuthToken).toBe('function');
        expect(player.connect).toHaveBeenCalledTimes(1);
    });

    it('should register all Spotify SDK listeners', async () => {
        const player = await initializePlayer();

        const events = [
            'ready',
            'not_ready',
            'player_state_changed',
            'initialization_error',
            'authentication_error',
            'account_error',
            'playback_error',
            'autoplay_failed'
        ];

        expect(player.addListener).toHaveBeenCalledTimes(events.length);

        for (const event of events) {
            expect(player.addListener).toHaveBeenCalledWith(event, expect.any(Function));
        }
    });

    it('should wait for the ready event before marking the player as ready', async () => {
        const player = await initializePlayer();

        expect(service.isReady()).toBe(false);
        expect(service.deviceId()).toBeNull();

        player.emit('ready', { device_id: deviceId });

        expect(service.isReady()).toBe(true);
        expect(service.deviceId()).toBe(deviceId);
    });

    it('should not initialize the player more than once', async () => {
        const player = await initializePlayer();

        await service.initialize();

        expect(SpotifyPlayerMock.instances.length).toBe(1);
        expect(player.connect).toHaveBeenCalledTimes(1);
    });

    it('should prevent multiple simultaneous initialization requests', async () => {
        await Promise.all([
            service.initialize(),
            service.initialize(),
            service.initialize()
        ]);

        expect(SpotifyPlayerMock.instances.length).toBe(1);
        expect(getPlayer().connect).toHaveBeenCalledTimes(1);
    });

    it('should cancel initialization when disconnected before the SDK is ready', async () => {
        const initialization = service.initialize();

        service.disconnect();

        await initialization;

        expect(SpotifyPlayerMock.instances.length).toBe(0);

        expectDisconnectedPlayer();
    });

    it('should allow initialization after disconnecting', async () => {
        const firstPlayer = await readyPlayer();

        service.disconnect();

        const secondPlayer = await readyPlayer();

        expect(firstPlayer.disconnect).toHaveBeenCalledTimes(1);
        expect(secondPlayer).not.toBe(firstPlayer);
        expect(SpotifyPlayerMock.instances.length).toBe(2);
        expect(service.isReady()).toBe(true);
    });

    /* Spotify access token */

    it('should retrieve the access token through SpotifyService and provide it to the SDK', async () => {
        const player = await initializePlayer();
        const callback = vi.fn();

        const authorization = player.options.getOAuthToken(callback);

        const request = expectSpotifyPost('token');

        expect(request.request.body).toEqual({});

        request.flush({
            accessToken
        });

        await authorization;

        expect(callback).toHaveBeenCalledExactlyOnceWith(accessToken);
        expect(service.error()).toBeNull();
    });

    it('should retrieve a new access token when requested again by the SDK', async () => {
        const player = await initializePlayer();
        const callback = vi.fn();

        const firstAuthorization = player.options.getOAuthToken(callback);

        expectSpotifyPost('token').flush({
            accessToken: 'first-token'
        });

        await firstAuthorization;

        const secondAuthorization = player.options.getOAuthToken(callback);

        expectSpotifyPost('token').flush({
            accessToken: 'second-token'
        });

        await secondAuthorization;

        expect(callback).toHaveBeenNthCalledWith(1, 'first-token');
        expect(callback).toHaveBeenNthCalledWith(2, 'second-token');
    });

    it('should disconnect the player when access token retrieval fails', async () => {
        const player = await readyPlayer();
        const callback = vi.fn();

        const authorization = player.options.getOAuthToken(callback);

        expectSpotifyPost('token').flush({
            message: 'SPOTIFY_NOT_CONNECTED'
        }, {
            status: 409,
            statusText: 'Conflict'
        });

        await authorization;

        expect(callback).not.toHaveBeenCalled();
        expect(player.disconnect).toHaveBeenCalledTimes(1);
        expect(service.error()).toBe('Unable to obtain Spotify access token');

        expectDisconnectedPlayer();
    });

    it('should ignore token responses after the player has been disconnected', async () => {
        const player = await initializePlayer();
        const callback = vi.fn();

        const authorization = player.options.getOAuthToken(callback);

        const request = expectSpotifyPost('token');

        service.disconnect();

        request.flush({
            accessToken
        });

        await authorization;

        expect(callback).not.toHaveBeenCalled();

        expectDisconnectedPlayer();
    });

    it('should not request a token from an obsolete SDK player', async () => {
        const player = await initializePlayer();
        const callback = vi.fn();

        service.disconnect();

        await player.options.getOAuthToken(callback);

        expect(callback).not.toHaveBeenCalled();
        http.expectNone(csrfUrl);
        http.expectNone(`${apiUrl}/token`);
    });

    /* SDK connection events */

    it('should clear playback state when the player becomes unavailable', async () => {
        const player = await readyPlayer();

        player.emit('player_state_changed', createState(5000));

        player.emit('not_ready', { device_id: deviceId });

        expectDisconnectedPlayer();
    });

    it('should become ready again after receiving a new ready event', async () => {
        const player = await readyPlayer();

        player.emit('not_ready', { device_id: deviceId });
        player.emit('ready', { device_id: 'new-device' });

        expect(service.isReady()).toBe(true);
        expect(service.deviceId()).toBe('new-device');
    });

    it.each([
        ['initialization_error', 'Unable to initialize Spotify player'],
        ['authentication_error', 'Spotify authentication failed'],
        ['account_error', 'Spotify Premium is required']
    ])('should disconnect the player when receiving %s', async (event, message) => {
        const player = await readyPlayer();

        player.emit(event, { message: 'Test error' });

        expect(service.error()).toBe(message);
        expect(player.disconnect).toHaveBeenCalledTimes(1);

        expectDisconnectedPlayer();
    });

    it('should report playback errors without disconnecting the player', async () => {
        const player = await readyPlayer();

        player.emit('playback_error', { message: 'Playback error' });

        expect(service.error()).toBe('Unable to play track');
        expect(service.isReady()).toBe(true);
        expect(player.disconnect).not.toHaveBeenCalled();
    });

    it('should report autoplay errors without disconnecting the player', async () => {
        const player = await readyPlayer();

        player.emit('autoplay_failed');

        expect(service.error()).toBe('Playback requires user interaction');
        expect(service.isReady()).toBe(true);
        expect(player.disconnect).not.toHaveBeenCalled();
    });

    it('should clear the previous error when initializing again', async () => {
        const player = await readyPlayer();

        player.emit('authentication_error');

        expect(service.error()).toBe('Spotify authentication failed');

        await service.initialize();

        expect(service.error()).toBeNull();
        expect(SpotifyPlayerMock.instances.length).toBe(2);
    });

    /* Playback commands */

    it('should play a track through SpotifyService using the current device', async () => {
        await readyPlayer();

        const playback = service.playTrack(spotifyId);

        const request = expectSpotifyPost('play');

        expect(request.request.body).toEqual({
            spotifyId,
            deviceId
        });

        request.flush(null, {
            status: 204,
            statusText: 'No Content'
        });

        await playback;

        expect(service.error()).toBeNull();
    });

    it('should reject playback when the player is not initialized', async () => {
        await expect(service.playTrack(spotifyId)).rejects.toThrow('Spotify player is not ready');

        http.expectNone(csrfUrl);
        http.expectNone(`${apiUrl}/play`);
    });

    it('should reject playback when the player is initialized but not ready', async () => {
        await initializePlayer();

        await expect(service.playTrack(spotifyId)).rejects.toThrow('Spotify player is not ready');

        http.expectNone(csrfUrl);
        http.expectNone(`${apiUrl}/play`);
    });

    it('should reject playback when the device ID is missing', async () => {
        await readyPlayer();

        service.deviceId.set(null);

        await expect(service.playTrack(spotifyId)).rejects.toThrow('Spotify player is not ready');

        http.expectNone(csrfUrl);
        http.expectNone(`${apiUrl}/play`);
    });

    it('should report an error when the playback request fails', async () => {
        await readyPlayer();

        const playback = service.playTrack(spotifyId);

        const assertion = expect(playback).rejects.toThrow('Unable to play track');

        expectSpotifyPost('play').flush({
            message: 'SPOTIFY_UNAVAILABLE'
        }, {
            status: 502,
            statusText: 'Bad Gateway'
        });

        await assertion;

        expect(service.error()).toBe('Unable to play track');
        expect(service.isReady()).toBe(true);
    });

    it('should clear previous playback errors when requesting a new track', async () => {
        const player = await readyPlayer();

        player.emit('playback_error');

        const playback = service.playTrack(spotifyId);

        expect(service.error()).toBeNull();

        expectSpotifyPost('play').flush(null, {
            status: 204,
            statusText: 'No Content'
        });

        await playback;

        expect(service.error()).toBeNull();
    });

    it.each(['pause', 'resume', 'togglePlay', 'activateElement'] as const)('should execute the SDK command %s', async (command) => {
        const player = await readyPlayer();

        await service[command]();

        expect(player[command]).toHaveBeenCalledTimes(1);
    });

    it.each(['pause', 'resume', 'togglePlay', 'activateElement'] as const)('should reject the command %s when the player is not ready', async (command) => {
        await initializePlayer();

        await expect(service[command]()).rejects.toThrow('Spotify player is not ready');

        expect(getPlayer()[command]).not.toHaveBeenCalled();
    });

    it('should propagate SDK command errors', async () => {
        const player = await readyPlayer();

        player.pause.mockRejectedValueOnce(new Error('Pause failed'));

        await expect(service.pause()).rejects.toThrow('Pause failed');
    });

    /* Playback state */

    it('should update the playback state from Spotify SDK events', async () => {
        const player = await readyPlayer();

        player.emit('player_state_changed', createState(15000));

        expect(service.isPlaying()).toBe(true);
        expect(service.position()).toBe(15000);
        expect(service.duration()).toBe(duration);
        expect(service.currentSpotifyId()).toBe(spotifyId);
    });

    it('should update the state when playback is paused', async () => {
        const player = await readyPlayer();

        player.emit('player_state_changed', createState(15000, true));

        expect(service.isPlaying()).toBe(false);
        expect(service.position()).toBe(15000);
        expect(service.duration()).toBe(duration);
        expect(service.currentSpotifyId()).toBe(spotifyId);
    });

    it('should update the current Spotify ID when the track changes', async () => {
        const player = await readyPlayer();

        player.emit('player_state_changed', createState(15000));
        player.emit('player_state_changed', createState(0, false, secondSpotifyId));

        expect(service.currentSpotifyId()).toBe(secondSpotifyId);
        expect(service.position()).toBe(0);
        expect(service.isPlaying()).toBe(true);
    });

    it('should reset playback state when the SDK emits a null state', async () => {
        const player = await readyPlayer();

        player.emit('player_state_changed', createState(15000));
        player.emit('player_state_changed', null);

        expectResetPlaybackState();

        expect(service.isReady()).toBe(true);
        expect(service.deviceId()).toBe(deviceId);
    });

    /* Progress tracking */

    it('should request the playback state every 500 milliseconds', async () => {
        const player = await readyPlayer();

        player.getCurrentState.mockResolvedValue(createState(15000));

        await vi.advanceTimersByTimeAsync(499);

        expect(player.getCurrentState).not.toHaveBeenCalled();

        await vi.advanceTimersByTimeAsync(1);

        expect(player.getCurrentState).toHaveBeenCalledTimes(1);
        expect(service.position()).toBe(15000);

        await vi.advanceTimersByTimeAsync(1000);

        expect(player.getCurrentState).toHaveBeenCalledTimes(3);
    });

    it('should update playback progress from periodic SDK requests', async () => {
        const player = await readyPlayer();

        player.getCurrentState.mockResolvedValueOnce(createState(5000));
        player.getCurrentState.mockResolvedValueOnce(createState(5500));

        await vi.advanceTimersByTimeAsync(500);

        expect(service.position()).toBe(5000);

        await vi.advanceTimersByTimeAsync(500);

        expect(service.position()).toBe(5500);
    });

    it('should not perform overlapping playback state requests', async () => {
        const player = await readyPlayer();
        const response = deferred<TestPlaybackState | null>();

        player.getCurrentState.mockReturnValueOnce(response.promise);

        await vi.advanceTimersByTimeAsync(2000);

        expect(player.getCurrentState).toHaveBeenCalledTimes(1);

        response.resolve(createState(15000));

        await Promise.resolve();

        expect(service.position()).toBe(15000);

        await vi.advanceTimersByTimeAsync(500);

        expect(player.getCurrentState).toHaveBeenCalledTimes(2);
    });

    it('should preserve playback state when polling returns null', async () => {
        const player = await readyPlayer();

        player.emit('player_state_changed', createState(15000));

        player.getCurrentState.mockResolvedValue(null);

        await vi.advanceTimersByTimeAsync(500);

        expect(service.position()).toBe(15000);
        expect(service.currentSpotifyId()).toBe(spotifyId);
        expect(service.isPlaying()).toBe(true);
    });

    it('should ignore temporary polling errors and continue tracking progress', async () => {
        const player = await readyPlayer();

        player.getCurrentState.mockRejectedValueOnce(new Error('Temporary error'));
        player.getCurrentState.mockResolvedValueOnce(createState(20000));

        await vi.advanceTimersByTimeAsync(500);

        expect(service.error()).toBeNull();

        await vi.advanceTimersByTimeAsync(500);

        expect(player.getCurrentState).toHaveBeenCalledTimes(2);
        expect(service.position()).toBe(20000);
    });

    it('should stop progress tracking when the player becomes unavailable', async () => {
        const player = await readyPlayer();

        await vi.advanceTimersByTimeAsync(500);

        player.emit('not_ready');

        await vi.advanceTimersByTimeAsync(2000);

        expect(player.getCurrentState).toHaveBeenCalledTimes(1);
    });

    it('should stop progress tracking after disconnecting', async () => {
        const player = await readyPlayer();

        await vi.advanceTimersByTimeAsync(500);

        service.disconnect();

        await vi.advanceTimersByTimeAsync(2000);

        expect(player.getCurrentState).toHaveBeenCalledTimes(1);
    });

    it('should not create multiple polling intervals after repeated ready events', async () => {
        const player = await readyPlayer();

        player.emit('ready', { device_id: deviceId });
        player.emit('ready', { device_id: deviceId });

        await vi.advanceTimersByTimeAsync(1000);

        expect(player.getCurrentState).toHaveBeenCalledTimes(2);
    });

    it('should ignore a pending playback state response after disconnecting', async () => {
        const player = await readyPlayer();
        const response = deferred<TestPlaybackState | null>();

        player.getCurrentState.mockReturnValueOnce(response.promise);

        await vi.advanceTimersByTimeAsync(500);

        service.disconnect();

        response.resolve(createState(15000));

        await Promise.resolve();

        expectDisconnectedPlayer();
    });

    /* Track seeking */

    it('should seek to the requested playback position', async () => {
        const player = await readyPlayer();

        player.emit('player_state_changed', createState(5000));

        await service.seek(30000);

        expect(player.seek).toHaveBeenCalledExactlyOnceWith(30000);
    });

    it.each([
        [-5000, 0],
        [250000, 210000],
        [12000.7, 12001],
        [0, 0],
        [210000, 210000]
    ])('should normalize seek position %s to %s', async (position, expected) => {
        const player = await readyPlayer();

        player.emit('player_state_changed', createState(5000));

        await service.seek(position);

        expect(player.seek).toHaveBeenCalledExactlyOnceWith(expected);
    });

    it.each([NaN, Infinity, -Infinity])('should ignore an invalid seek position: %s', async (position) => {
        const player = await readyPlayer();

        player.emit('player_state_changed', createState(5000));

        await service.seek(position);

        expect(player.seek).not.toHaveBeenCalled();
    });

    it('should ignore seeking when track duration is zero', async () => {
        const player = await readyPlayer();

        await service.seek(30000);

        expect(player.seek).not.toHaveBeenCalled();
    });

    it('should reject seeking when the player is not ready', async () => {
        await expect(service.seek(30000)).rejects.toThrow('Spotify player is not ready');
    });

    /* Track completion detection */

    it('should emit trackEnded when playback finishes and position returns to zero', async () => {
        const player = await readyPlayer();
        const ended = vi.fn();

        const subscription = service.trackEnded$.subscribe(ended);

        player.emit('player_state_changed', createState(duration - 1000));
        player.emit('player_state_changed', createState(0, true));

        expect(ended).toHaveBeenCalledExactlyOnceWith(spotifyId);

        subscription.unsubscribe();
    });

    it('should emit trackEnded when Spotify disallows resuming a finishing track', async () => {
        const player = await readyPlayer();
        const ended = vi.fn();

        const subscription = service.trackEnded$.subscribe(ended);

        player.emit('player_state_changed', createState(duration - 1000));
        player.emit('player_state_changed', createState(duration, true, spotifyId, true));

        expect(ended).toHaveBeenCalledExactlyOnceWith(spotifyId);

        subscription.unsubscribe();
    });

    it('should emit trackEnded only once for consecutive completed states', async () => {
        const player = await readyPlayer();
        const ended = vi.fn();

        const subscription = service.trackEnded$.subscribe(ended);

        player.emit('player_state_changed', createState(duration - 1000));

        player.emit('player_state_changed', createState(0, true));
        player.emit('player_state_changed', createState(0, true));
        player.emit('player_state_changed', createState(0, true));

        expect(ended).toHaveBeenCalledExactlyOnceWith(spotifyId);

        subscription.unsubscribe();
    });

    it('should not emit trackEnded when playback is paused before the end', async () => {
        const player = await readyPlayer();
        const ended = vi.fn();

        const subscription = service.trackEnded$.subscribe(ended);

        player.emit('player_state_changed', createState(50000));
        player.emit('player_state_changed', createState(50000, true));

        expect(ended).not.toHaveBeenCalled();

        subscription.unsubscribe();
    });

    it('should not emit trackEnded when a near-end track is paused without finishing', async () => {
        const player = await readyPlayer();
        const ended = vi.fn();

        const subscription = service.trackEnded$.subscribe(ended);

        player.emit('player_state_changed', createState(duration - 1000));
        player.emit('player_state_changed', createState(duration - 1000, true));

        expect(ended).not.toHaveBeenCalled();

        subscription.unsubscribe();
    });

    it.each([3001, 10000, 50000])('should not detect track completion outside the end margin: %s ms', async (remaining) => {
        const player = await readyPlayer();
        const ended = vi.fn();

        const subscription = service.trackEnded$.subscribe(ended);

        player.emit('player_state_changed', createState(duration - remaining));
        player.emit('player_state_changed', createState(0, true));

        expect(ended).not.toHaveBeenCalled();

        subscription.unsubscribe();
    });

    it('should detect track completion at the 3000 millisecond boundary', async () => {
        const player = await readyPlayer();
        const ended = vi.fn();

        const subscription = service.trackEnded$.subscribe(ended);

        player.emit('player_state_changed', createState(duration - 3000));
        player.emit('player_state_changed', createState(0, true));

        expect(ended).toHaveBeenCalledExactlyOnceWith(spotifyId);

        subscription.unsubscribe();
    });

    it('should not emit trackEnded for a different Spotify track', async () => {
        const player = await readyPlayer();
        const ended = vi.fn();

        const subscription = service.trackEnded$.subscribe(ended);

        player.emit('player_state_changed', createState(duration - 1000));
        player.emit('player_state_changed', createState(0, true, secondSpotifyId));

        expect(ended).not.toHaveBeenCalled();

        subscription.unsubscribe();
    });

    it('should not emit trackEnded when the Spotify track ID is null', async () => {
        const player = await readyPlayer();
        const ended = vi.fn();

        const subscription = service.trackEnded$.subscribe(ended);

        player.emit('player_state_changed', createState(duration - 1000, false, null));
        player.emit('player_state_changed', createState(0, true, null));

        expect(ended).not.toHaveBeenCalled();

        subscription.unsubscribe();
    });

    it('should cancel track completion detection when seeking', async () => {
        const player = await readyPlayer();
        const ended = vi.fn();

        const subscription = service.trackEnded$.subscribe(ended);

        player.emit('player_state_changed', createState(duration - 1000));

        await service.seek(0);

        player.emit('player_state_changed', createState(0, true));

        expect(ended).not.toHaveBeenCalled();

        subscription.unsubscribe();
    });

    it('should cancel track completion detection when playback state is reset', async () => {
        const player = await readyPlayer();
        const ended = vi.fn();

        const subscription = service.trackEnded$.subscribe(ended);

        player.emit('player_state_changed', createState(duration - 1000));
        player.emit('player_state_changed', null);
        player.emit('player_state_changed', createState(0, true));

        expect(ended).not.toHaveBeenCalled();

        subscription.unsubscribe();
    });

    it('should detect track completion through periodic playback state requests', async () => {
        const player = await readyPlayer();
        const ended = vi.fn();

        const subscription = service.trackEnded$.subscribe(ended);

        player.getCurrentState.mockResolvedValueOnce(createState(duration - 1000));
        player.getCurrentState.mockResolvedValueOnce(createState(0, true));

        await vi.advanceTimersByTimeAsync(1000);

        expect(ended).toHaveBeenCalledExactlyOnceWith(spotifyId);

        subscription.unsubscribe();
    });

    /* Disconnection */

    it('should disconnect the SDK and reset playback state', async () => {
        const player = await readyPlayer();

        player.emit('player_state_changed', createState(15000));

        service.disconnect();

        expect(player.disconnect).toHaveBeenCalledTimes(1);

        expectDisconnectedPlayer();
    });

    it('should allow disconnecting when no player exists', () => {
        expect(() => service.disconnect()).not.toThrow();

        expectDisconnectedPlayer();
    });

    it('should ignore SDK events from a disconnected player', async () => {
        const player = await readyPlayer();

        service.disconnect();

        player.emit('ready', { device_id: deviceId });
        player.emit('player_state_changed', createState(15000));
        player.emit('authentication_error');

        expectDisconnectedPlayer();

        expect(service.error()).toBeNull();
    });

    it('should ignore obsolete player events after creating a new player', async () => {
        const firstPlayer = await readyPlayer();

        service.disconnect();

        const secondPlayer = await readyPlayer();

        secondPlayer.emit('player_state_changed', createState(25000, false, secondSpotifyId));

        firstPlayer.emit('not_ready');
        firstPlayer.emit('player_state_changed', createState(1000));
        firstPlayer.emit('authentication_error');

        expect(service.isReady()).toBe(true);
        expect(service.position()).toBe(25000);
        expect(service.currentSpotifyId()).toBe(secondSpotifyId);
        expect(secondPlayer.disconnect).not.toHaveBeenCalled();
    });

    /* Room context */

    it.each(['HOST', 'PARTICIPANT'] as const)('should enter a room with role %s', async (role) => {
        await service.enterRoom(7, role);

        expect(service.activeRoomId()).toBe(7);
        expect(service.activeRoomRole()).toBe(role);
        expect(service.contextChanging()).toBe(false);
    });

    it('should pause individual playback when entering a room', async () => {
        const player = await readyPlayer();

        player.emit('player_state_changed', createState(15000));

        await service.enterRoom(7, 'HOST');

        expect(player.pause).toHaveBeenCalledTimes(1);
        expect(service.activeRoomId()).toBe(7);
        expect(service.activeRoomRole()).toBe('HOST');
        expect(service.contextChanging()).toBe(false);
    });

    it('should not pause playback when entering a room while already paused', async () => {
        const player = await readyPlayer();

        player.emit('player_state_changed', createState(15000, true));

        await service.enterRoom(7, 'HOST');

        expect(player.pause).not.toHaveBeenCalled();
    });

    it('should not stop playback again when entering the same room with the same role', async () => {
        const player = await readyPlayer();

        await service.enterRoom(7, 'HOST');

        player.emit('player_state_changed', createState(15000));

        await service.enterRoom(7, 'HOST');

        expect(player.pause).not.toHaveBeenCalled();
        expect(service.activeRoomId()).toBe(7);
        expect(service.activeRoomRole()).toBe('HOST');
    });

    it('should stop playback when changing rooms', async () => {
        const player = await readyPlayer();

        await service.enterRoom(7, 'HOST');

        player.emit('player_state_changed', createState(15000));

        await service.enterRoom(8, 'PARTICIPANT');

        expect(player.pause).toHaveBeenCalledTimes(1);
        expect(service.activeRoomId()).toBe(8);
        expect(service.activeRoomRole()).toBe('PARTICIPANT');
    });

    it('should stop playback when changing role within the same room', async () => {
        const player = await readyPlayer();

        await service.enterRoom(7, 'HOST');

        player.emit('player_state_changed', createState(15000));

        await service.enterRoom(7, 'PARTICIPANT');

        expect(player.pause).toHaveBeenCalledTimes(1);
        expect(service.activeRoomId()).toBe(7);
        expect(service.activeRoomRole()).toBe('PARTICIPANT');
    });

    it('should stop room playback and clear the room context when exiting', async () => {
        const player = await readyPlayer();

        await service.enterRoom(7, 'HOST');

        player.emit('player_state_changed', createState(15000));

        await service.exitRoom();

        expect(player.pause).toHaveBeenCalledTimes(1);
        expect(service.activeRoomId()).toBeNull();
        expect(service.activeRoomRole()).toBeNull();
        expect(service.contextChanging()).toBe(false);
    });

    it('should allow exiting a room without an initialized player', async () => {
        await service.enterRoom(7, 'PARTICIPANT');

        await service.exitRoom();

        expect(service.activeRoomId()).toBeNull();
        expect(service.activeRoomRole()).toBeNull();
        expect(service.contextChanging()).toBe(false);
    });

    it('should cancel track completion detection when entering a room', async () => {
        const player = await readyPlayer();
        const ended = vi.fn();

        const subscription = service.trackEnded$.subscribe(ended);

        player.emit('player_state_changed', createState(duration - 1000));

        await service.enterRoom(7, 'HOST');

        player.emit('player_state_changed', createState(0, true));

        expect(ended).not.toHaveBeenCalled();

        subscription.unsubscribe();
    });

    it('should cancel track completion detection when exiting a room', async () => {
        const player = await readyPlayer();
        const ended = vi.fn();

        const subscription = service.trackEnded$.subscribe(ended);

        await service.enterRoom(7, 'HOST');

        player.emit('player_state_changed', createState(duration - 1000));

        await service.exitRoom();

        player.emit('player_state_changed', createState(0, true));

        expect(ended).not.toHaveBeenCalled();

        subscription.unsubscribe();
    });

    /* Concurrent playback commands */

    it('should wait for pending playback commands before entering a room', async () => {
        const player = await readyPlayer();
        const response = deferred<void>();

        player.resume.mockReturnValueOnce(response.promise);

        const playback = service.resume();
        const entering = service.enterRoom(7, 'HOST');

        expect(service.contextChanging()).toBe(true);
        expect(player.pause).not.toHaveBeenCalled();

        response.resolve(undefined);

        await playback;
        await entering;

        expect(player.pause).toHaveBeenCalledTimes(1);
        expect(service.contextChanging()).toBe(false);
    });

    it('should wait for a pending playback HTTP request before entering a room', async () => {
        const player = await readyPlayer();

        const playback = service.playTrack(spotifyId);
        const request = expectSpotifyPost('play');

        const entering = service.enterRoom(7, 'HOST');

        expect(service.contextChanging()).toBe(true);
        expect(player.pause).not.toHaveBeenCalled();

        request.flush(null, {
            status: 204,
            statusText: 'No Content'
        });

        await playback;
        await entering;

        expect(player.pause).toHaveBeenCalledTimes(1);
        expect(service.contextChanging()).toBe(false);
    });

    it('should wait for pending playback commands before exiting a room', async () => {
        const player = await readyPlayer();
        const response = deferred<void>();

        await service.enterRoom(7, 'HOST');

        player.togglePlay.mockReturnValueOnce(response.promise);

        const playback = service.togglePlay();
        const exiting = service.exitRoom();

        expect(service.contextChanging()).toBe(true);
        expect(service.activeRoomId()).toBe(7);
        expect(service.activeRoomRole()).toBe('HOST');
        expect(player.pause).not.toHaveBeenCalled();

        response.resolve(undefined);

        await playback;
        await exiting;

        expect(player.pause).toHaveBeenCalledTimes(1);
        expect(service.activeRoomId()).toBeNull();
        expect(service.activeRoomRole()).toBeNull();
        expect(service.contextChanging()).toBe(false);
    });

    it('should keep the room context until the SDK pause operation finishes', async () => {
        const player = await readyPlayer();
        const response = deferred<void>();

        await service.enterRoom(7, 'HOST');

        player.emit('player_state_changed', createState(15000));
        player.pause.mockReturnValueOnce(response.promise);

        const exiting = service.exitRoom();

        await Promise.resolve();

        expect(player.pause).toHaveBeenCalledTimes(1);
        expect(service.activeRoomId()).toBe(7);
        expect(service.contextChanging()).toBe(true);

        response.resolve(undefined);

        await exiting;

        expect(service.activeRoomId()).toBeNull();
        expect(service.activeRoomRole()).toBeNull();
        expect(service.contextChanging()).toBe(false);
    });

    it('should reject new playback commands while changing playback context', async () => {
        const player = await readyPlayer();
        const response = deferred<void>();

        player.resume.mockReturnValueOnce(response.promise);

        const playback = service.resume();
        const entering = service.enterRoom(7, 'HOST');

        await expect(service.pause()).rejects.toThrow('Playback context is changing');
        await expect(service.resume()).rejects.toThrow('Playback context is changing');
        await expect(service.togglePlay()).rejects.toThrow('Playback context is changing');

        expect(player.pause).not.toHaveBeenCalled();
        expect(player.resume).toHaveBeenCalledTimes(1);
        expect(player.togglePlay).not.toHaveBeenCalled();

        response.resolve(undefined);

        await playback;
        await entering;

        expect(service.contextChanging()).toBe(false);
    });

    it('should reject playback HTTP requests while changing playback context', async () => {
        const player = await readyPlayer();
        const response = deferred<void>();

        player.resume.mockReturnValueOnce(response.promise);

        const playback = service.resume();
        const entering = service.enterRoom(7, 'HOST');

        await expect(service.playTrack(spotifyId)).rejects.toThrow('Unable to play track');

        http.expectNone(csrfUrl);
        http.expectNone(`${apiUrl}/play`);

        response.resolve(undefined);

        await playback;
        await entering;

        expect(service.contextChanging()).toBe(false);
    });

    it('should reject seeking while changing playback context', async () => {
        const player = await readyPlayer();
        const response = deferred<void>();

        player.emit('player_state_changed', createState(15000));
        player.resume.mockReturnValueOnce(response.promise);

        const playback = service.resume();
        const entering = service.enterRoom(7, 'HOST');

        await expect(service.seek(30000)).rejects.toThrow('Playback context is changing');

        expect(player.seek).not.toHaveBeenCalled();

        response.resolve(undefined);

        await playback;
        await entering;
    });

    it('should allow playback commands again after changing context', async () => {
        const player = await readyPlayer();

        await service.enterRoom(7, 'HOST');

        await service.resume();

        expect(player.resume).toHaveBeenCalledTimes(1);
        expect(service.contextChanging()).toBe(false);
    });

    it('should complete the context transition even when a pending command fails', async () => {
        const player = await readyPlayer();
        const response = deferred<void>();

        player.resume.mockReturnValueOnce(response.promise);

        const playback = service.resume();
        const assertion = expect(playback).rejects.toThrow('Resume failed');

        const entering = service.enterRoom(7, 'HOST');

        response.reject(new Error('Resume failed'));

        await assertion;
        await entering;

        expect(player.pause).toHaveBeenCalledTimes(1);
        expect(service.activeRoomId()).toBe(7);
        expect(service.contextChanging()).toBe(false);
    });

    it('should disconnect the SDK when stopping playback during a context transition fails', async () => {
        const player = await readyPlayer();

        player.emit('player_state_changed', createState(15000));

        player.pause.mockRejectedValueOnce(new Error('Pause failed'));

        await service.enterRoom(7, 'HOST');

        expect(player.disconnect).toHaveBeenCalledTimes(1);
        expect(service.activeRoomId()).toBe(7);
        expect(service.activeRoomRole()).toBe('HOST');
        expect(service.contextChanging()).toBe(false);

        expectDisconnectedPlayer();
    });

    /* Simulation mode */

    it('should allow enabling and disabling simulation mode', () => {
        expect(service.simulationMode()).toBe(false);

        service.simulationMode.set(true);

        expect(service.simulationMode()).toBe(true);

        service.simulationMode.set(false);

        expect(service.simulationMode()).toBe(false);
    });

    it('should preserve simulation mode when entering and exiting a room', async () => {
        service.simulationMode.set(true);

        await service.enterRoom(7, 'HOST');

        expect(service.simulationMode()).toBe(true);

        await service.exitRoom();

        expect(service.simulationMode()).toBe(true);
        expect(service.activeRoomId()).toBeNull();

        expectDisconnectedPlayer();
    });
});
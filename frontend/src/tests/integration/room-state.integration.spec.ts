import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { Observable, of, Subject, defer, throwError } from 'rxjs';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

import { RoomPlayerStateService } from '../../app/services/room-player-state.services';
import { RoomService } from '../../app/services/room.services';
import { SpotifyPlaybackService } from '../../app/services/spotify-playback.service';
import { SpotifyService } from '../../app/services/spotify.services';
import { TrackPlayer } from '../../app/model/track.model';

// Spotify SDK mock

class SpotifyPlayerMock {
    static instances: SpotifyPlayerMock[] = [];

    readonly listeners = new Map<string, (event: unknown) => void>();

    connect = vi.fn<() => Promise<boolean>>().mockResolvedValue(true);
    disconnect = vi.fn();
    activateElement = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
    pause = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
    resume = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
    togglePlay = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
    seek = vi.fn<(position: number) => Promise<void>>().mockResolvedValue(undefined);
    getCurrentState = vi.fn<() => Promise<null>>().mockResolvedValue(null);

    addListener = vi.fn((event: string, callback: (event: unknown) => void) => {
        this.listeners.set(event, callback);

        return true;
    });

    constructor() {
        SpotifyPlayerMock.instances.push(this);
    }

    emit(event: string, payload?: unknown): void {
        this.listeners.get(event)?.(payload);
    }
}

describe('RoomPlayerStateService Integration', () => {
    let service: RoomPlayerStateService;
    let playback: SpotifyPlaybackService;
    let spotifyService: SpotifyService;

    const roomId = 7;
    const secondRoomId = 8;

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

    // RoomServiceMock

    const roomMock = {
        getRoomPlayingTrack: vi.fn<(id: number) => Observable<TrackPlayer | null>>(),
        getNextRoomTrack: vi.fn<(id: number) => Observable<TrackPlayer | null>>(),
        getPreviousRoomTrack: vi.fn<(id: number) => Observable<TrackPlayer | null>>(),
        queueHasNext: vi.fn<(id: number) => Observable<boolean>>(),
        queueHasPrevious: vi.fn<(id: number) => Observable<boolean>>()
    };

    beforeEach(() => {
        vi.resetAllMocks();
        vi.useFakeTimers();

        SpotifyPlayerMock.instances = [];

        vi.stubGlobal('Spotify', {
            Player: SpotifyPlayerMock
        });

        roomMock.getRoomPlayingTrack.mockReturnValue(of(track));
        roomMock.getNextRoomTrack.mockReturnValue(of(secondTrack));
        roomMock.getPreviousRoomTrack.mockReturnValue(of(track));
        roomMock.queueHasNext.mockReturnValue(of(false));
        roomMock.queueHasPrevious.mockReturnValue(of(false));

        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(),
                RoomPlayerStateService,
                SpotifyPlaybackService,
                SpotifyService,
                {
                    provide: RoomService,
                    useValue: roomMock
                }
            ]
        });

        spotifyService = TestBed.inject(SpotifyService);

        vi.spyOn(spotifyService, 'playTrack').mockReturnValue(of(undefined));

        playback = TestBed.inject(SpotifyPlaybackService);
        service = TestBed.inject(RoomPlayerStateService);

        playback.simulationMode.set(true);
    });

    afterEach(() => {
        service.reset();
        playback.disconnect();

        vi.clearAllTimers();
        vi.useRealTimers();
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    // Test helpers

    async function settle(): Promise<void> {
        await vi.advanceTimersByTimeAsync(0);
    }

    async function enterRoom(role: 'HOST' | 'PARTICIPANT' = 'HOST', id = roomId): Promise<void> {
        await playback.enterRoom(id, role);

        service.initialize(id);
    }

    async function enableSpotify(): Promise<SpotifyPlayerMock> {
        playback.simulationMode.set(false);

        await playback.initialize();

        const player = SpotifyPlayerMock.instances[SpotifyPlayerMock.instances.length - 1];

        player.emit('ready', { device_id: deviceId });

        return player;
    }

    function emitPlaybackState(player: SpotifyPlayerMock, position: number, paused = false, id: string | null = spotifyId, duration = 210000): void {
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

    async function startRoomTrack(player: SpotifyPlayerMock): Promise<void> {
        service.roomCurrentTrack.set(track);

        await service.togglePlay();

        emitPlaybackState(player, 15000);
    }

    function expectResetState(): void {
        expect(service.roomId()).toBeNull();
        expect(service.roomCurrentTrack()).toBeNull();
        expect(service.roomCanGoNext()).toBe(false);
        expect(service.roomCanGoPrevious()).toBe(false);
        expect(service.roomPlaybackLoading()).toBe(false);
        expect(service.roomPlaybackError()).toBeNull();
        expect(service.isPlaying()).toBe(false);
        expect(service.canSeek()).toBe(false);
        expect(service.position()).toBe(0);
        expect(service.duration()).toBe(0);
    }

    /* Initial state */

    it('should initialize with an empty room playback state', () => {
        expectResetState();

        expect(service.canControlRoom()).toBe(false);
    });

    it('should initialize the room with the provided ID', () => {
        service.initialize(roomId);

        expect(service.roomId()).toBe(roomId);
        expect(service.roomCurrentTrack()).toBeNull();
        expect(service.canControlRoom()).toBe(false);
    });

    it('should preserve playback state when initializing the same room', async () => {
        await enterRoom();

        service.roomCurrentTrack.set(track);
        service.roomCanGoNext.set(true);

        await service.togglePlay();

        service.initialize(roomId);

        expect(service.roomId()).toBe(roomId);
        expect(service.roomCurrentTrack()).toEqual(track);
        expect(service.roomCanGoNext()).toBe(true);
        expect(service.isPlaying()).toBe(true);
    });

    it('should reset playback state when initializing another room', async () => {
        await enterRoom();

        service.roomCurrentTrack.set(track);
        service.roomCanGoNext.set(true);
        service.roomCanGoPrevious.set(true);
        service.roomPlaybackError.set('Previous error');

        await service.togglePlay();

        service.initialize(secondRoomId);

        expect(service.roomId()).toBe(secondRoomId);
        expect(service.roomCurrentTrack()).toBeNull();
        expect(service.roomCanGoNext()).toBe(false);
        expect(service.roomCanGoPrevious()).toBe(false);
        expect(service.roomPlaybackError()).toBeNull();
        expect(service.isPlaying()).toBe(false);
    });

    it('should reset the complete room playback state', async () => {
        await enterRoom();

        service.roomCurrentTrack.set(track);
        service.roomCanGoNext.set(true);
        service.roomCanGoPrevious.set(true);
        service.roomPlaybackError.set('Playback error');

        await service.togglePlay();

        service.roomPlaybackLoading.set(true);

        service.reset();

        expectResetState();
    });

    /* Room control permissions */

    it('should allow the host to control the active room', async () => {
        await enterRoom('HOST');

        expect(service.canControlRoom()).toBe(true);
    });

    it('should not allow participants to control room playback', async () => {
        await enterRoom('PARTICIPANT');

        expect(service.canControlRoom()).toBe(false);
    });

    it('should not allow controlling a room when the active room ID differs', async () => {
        await enterRoom();

        playback.activeRoomId.set(secondRoomId);

        expect(service.canControlRoom()).toBe(false);
    });

    it('should not allow controlling a room when there is no active room', () => {
        service.initialize(roomId);

        expect(service.canControlRoom()).toBe(false);
    });

    it('should not allow controlling a room during a context transition', async () => {
        await enterRoom();

        playback.contextChanging.set(true);

        expect(service.canControlRoom()).toBe(false);

        playback.contextChanging.set(false);

        expect(service.canControlRoom()).toBe(true);
    });

    /* Loading current track */

    it.each(['HOST', 'PARTICIPANT'] as const)('should load the current room track as %s', async (role) => {
        await enterRoom(role);

        service.loadRoomCurrentTrack();

        expect(roomMock.getRoomPlayingTrack).toHaveBeenCalledExactlyOnceWith(roomId);
        expect(service.roomCurrentTrack()).toEqual(track);
        expect(service.duration()).toBe(track.duration);
    });

    it('should clear the current track when the room has no playing track', async () => {
        await enterRoom();

        service.roomCurrentTrack.set(track);

        roomMock.getRoomPlayingTrack.mockReturnValue(of(null));

        service.loadRoomCurrentTrack();

        expect(service.roomCurrentTrack()).toBeNull();
        expect(service.duration()).toBe(0);
    });

    it('should not load the current track before initializing the room', () => {
        service.loadRoomCurrentTrack();

        expect(roomMock.getRoomPlayingTrack).not.toHaveBeenCalled();
    });

    it('should not load the current track during a playback operation', async () => {
        await enterRoom();

        service.roomPlaybackLoading.set(true);

        service.loadRoomCurrentTrack();

        expect(roomMock.getRoomPlayingTrack).not.toHaveBeenCalled();
    });

    it('should ignore a current-track response belonging to another active room', async () => {
        await enterRoom();

        const response = new Subject<TrackPlayer | null>();

        roomMock.getRoomPlayingTrack.mockReturnValue(response.asObservable());

        service.loadRoomCurrentTrack();

        playback.activeRoomId.set(secondRoomId);

        response.next(track);
        response.complete();

        expect(service.roomCurrentTrack()).toBeNull();
    });

    it('should ignore a current-track response received during playback loading', async () => {
        await enterRoom();

        const response = new Subject<TrackPlayer | null>();

        roomMock.getRoomPlayingTrack.mockReturnValue(response.asObservable());

        service.loadRoomCurrentTrack();

        service.roomPlaybackLoading.set(true);

        response.next(track);
        response.complete();

        expect(service.roomCurrentTrack()).toBeNull();
    });

    it('should preserve the current track when loading it fails', async () => {
        await enterRoom();

        const error = new Error('Unable to load current track');
        const consoleErrorMock = vi.spyOn(console, 'error').mockImplementation(() => {});

        service.roomCurrentTrack.set(track);

        roomMock.getRoomPlayingTrack.mockReturnValue(throwError(() => error));

        service.loadRoomCurrentTrack();

        expect(consoleErrorMock).toHaveBeenCalledWith(error);
        expect(service.roomCurrentTrack()).toEqual(track);
    });

    /* Room navigation controls */

    it('should refresh the next-track and previous-track controls for the host', async () => {
        await enterRoom();

        roomMock.queueHasNext.mockReturnValue(of(true));
        roomMock.queueHasPrevious.mockReturnValue(of(true));

        service.refreshRoomControls();

        expect(roomMock.queueHasNext).toHaveBeenCalledExactlyOnceWith(roomId);
        expect(roomMock.queueHasPrevious).toHaveBeenCalledExactlyOnceWith(roomId);
        expect(service.roomCanGoNext()).toBe(true);
        expect(service.roomCanGoPrevious()).toBe(true);
    });

    it('should disable navigation controls when no tracks are available', async () => {
        await enterRoom();

        service.roomCanGoNext.set(true);
        service.roomCanGoPrevious.set(true);

        service.refreshRoomControls();

        expect(service.roomCanGoNext()).toBe(false);
        expect(service.roomCanGoPrevious()).toBe(false);
    });

    it('should not request navigation controls for participants', async () => {
        await enterRoom('PARTICIPANT');

        service.refreshRoomControls();

        expect(roomMock.queueHasNext).not.toHaveBeenCalled();
        expect(roomMock.queueHasPrevious).not.toHaveBeenCalled();
    });

    it('should not request navigation controls without an initialized room', () => {
        service.refreshRoomControls();

        expect(roomMock.queueHasNext).not.toHaveBeenCalled();
        expect(roomMock.queueHasPrevious).not.toHaveBeenCalled();
    });

    it('should ignore navigation responses after resetting the room', async () => {
        await enterRoom();

        const nextResponse = new Subject<boolean>();
        const previousResponse = new Subject<boolean>();

        roomMock.queueHasNext.mockReturnValue(nextResponse.asObservable());
        roomMock.queueHasPrevious.mockReturnValue(previousResponse.asObservable());

        service.refreshRoomControls();

        service.reset();

        nextResponse.next(true);
        nextResponse.complete();

        previousResponse.next(true);
        previousResponse.complete();

        expect(service.roomCanGoNext()).toBe(false);
        expect(service.roomCanGoPrevious()).toBe(false);
    });

    it('should ignore navigation responses after losing host permissions', async () => {
        await enterRoom();

        const nextResponse = new Subject<boolean>();
        const previousResponse = new Subject<boolean>();

        roomMock.queueHasNext.mockReturnValue(nextResponse.asObservable());
        roomMock.queueHasPrevious.mockReturnValue(previousResponse.asObservable());

        service.refreshRoomControls();

        playback.activeRoomRole.set('PARTICIPANT');

        nextResponse.next(true);
        nextResponse.complete();

        previousResponse.next(true);
        previousResponse.complete();

        expect(service.roomCanGoNext()).toBe(false);
        expect(service.roomCanGoPrevious()).toBe(false);
    });

    /* Simulated playback */

    it('should start simulated room playback when toggling playback', async () => {
        await enterRoom();

        service.roomCurrentTrack.set(track);

        await service.togglePlay();

        expect(service.isPlaying()).toBe(true);
        expect(service.roomPlaybackLoading()).toBe(false);
        expect(spotifyService.playTrack).not.toHaveBeenCalled();
    });

    it('should pause and resume simulated room playback', async () => {
        await enterRoom();

        service.roomCurrentTrack.set(track);

        await service.togglePlay();

        expect(service.isPlaying()).toBe(true);

        await service.togglePlay();

        expect(service.isPlaying()).toBe(false);

        await service.togglePlay();

        expect(service.isPlaying()).toBe(true);
        expect(spotifyService.playTrack).not.toHaveBeenCalled();
    });

    it('should allow simulated playback for a track without a Spotify ID', async () => {
        await enterRoom();

        service.roomCurrentTrack.set(unavailableTrack);

        await service.togglePlay();

        expect(service.isPlaying()).toBe(true);
        expect(service.roomPlaybackError()).toBeNull();
    });

    it('should not toggle playback when there is no current track', async () => {
        await enterRoom();

        await service.togglePlay();

        expect(service.isPlaying()).toBe(false);
        expect(service.roomPlaybackLoading()).toBe(false);
    });

    it('should not allow a participant to toggle simulated playback', async () => {
        await enterRoom('PARTICIPANT');

        service.roomCurrentTrack.set(track);

        await service.togglePlay();

        expect(service.isPlaying()).toBe(false);
        expect(spotifyService.playTrack).not.toHaveBeenCalled();
    });

    /* Spotify room playback */

    it('should start Spotify playback when toggling a room track for the first time', async () => {
        await enterRoom();

        const player = await enableSpotify();

        service.roomCurrentTrack.set(track);

        await service.togglePlay();

        expect(player.activateElement).toHaveBeenCalledTimes(1);
        expect(spotifyService.playTrack).toHaveBeenCalledExactlyOnceWith(spotifyId, deviceId);
        expect(player.togglePlay).not.toHaveBeenCalled();
        expect(service.roomPlaybackLoading()).toBe(false);
        expect(service.roomPlaybackError()).toBeNull();
    });

    it('should not report individual Spotify playback as room playback', async () => {
        await enterRoom();

        const player = await enableSpotify();

        service.roomCurrentTrack.set(track);

        emitPlaybackState(player, 15000);

        expect(service.isPlaying()).toBe(false);
        expect(service.position()).toBe(0);
        expect(service.canSeek()).toBe(false);
    });

    it('should start room playback even when Spotify is already playing the same track individually', async () => {
        await enterRoom();

        const player = await enableSpotify();

        service.roomCurrentTrack.set(track);

        emitPlaybackState(player, 15000);

        await service.togglePlay();

        expect(spotifyService.playTrack).toHaveBeenCalledExactlyOnceWith(spotifyId, deviceId);
        expect(player.togglePlay).not.toHaveBeenCalled();
    });

    it('should synchronize room playback with Spotify after starting the room track', async () => {
        await enterRoom();

        const player = await enableSpotify();

        await startRoomTrack(player);

        expect(service.isPlaying()).toBe(true);
        expect(service.position()).toBe(15000);
        expect(service.canSeek()).toBe(true);
    });

    it('should toggle Spotify playback when the room track has already been started', async () => {
        await enterRoom();

        const player = await enableSpotify();

        await startRoomTrack(player);

        vi.clearAllMocks();

        await service.togglePlay();

        expect(player.activateElement).toHaveBeenCalledTimes(1);
        expect(player.togglePlay).toHaveBeenCalledTimes(1);
        expect(spotifyService.playTrack).not.toHaveBeenCalled();
    });

    it('should restart room playback when the SDK track no longer matches', async () => {
        await enterRoom();

        const player = await enableSpotify();

        await startRoomTrack(player);

        emitPlaybackState(player, 15000, false, secondSpotifyId);

        vi.clearAllMocks();

        await service.togglePlay();

        expect(spotifyService.playTrack).toHaveBeenCalledExactlyOnceWith(spotifyId, deviceId);
        expect(player.togglePlay).not.toHaveBeenCalled();
    });

    it('should report paused playback when Spotify pauses the room track', async () => {
        await enterRoom();

        const player = await enableSpotify();

        await startRoomTrack(player);

        emitPlaybackState(player, 15000, true);

        expect(service.isPlaying()).toBe(false);
        expect(service.position()).toBe(15000);
    });

    it('should report an error when the room track is unavailable on Spotify', async () => {
        await enterRoom();

        await enableSpotify();

        service.roomCurrentTrack.set(unavailableTrack);

        await service.togglePlay();

        expect(service.roomPlaybackError()).toBe('Unable to control room playback');
        expect(service.roomPlaybackLoading()).toBe(false);
        expect(spotifyService.playTrack).not.toHaveBeenCalled();
    });

    it('should report an error when Spotify playback fails', async () => {
        await enterRoom();

        await enableSpotify();

        service.roomCurrentTrack.set(track);

        vi.mocked(spotifyService.playTrack).mockReturnValue(throwError(() => new Error('Spotify unavailable')));

        await service.togglePlay();

        expect(service.roomPlaybackError()).toBe('Unable to control room playback');
        expect(service.roomPlaybackLoading()).toBe(false);
        expect(service.isPlaying()).toBe(false);
    });

    it('should report an error when the Spotify toggle command fails', async () => {
        await enterRoom();

        const player = await enableSpotify();

        await startRoomTrack(player);

        player.togglePlay.mockRejectedValueOnce(new Error('Toggle failed'));

        await service.togglePlay();

        expect(service.roomPlaybackError()).toBe('Unable to control room playback');
        expect(service.roomPlaybackLoading()).toBe(false);
    });

    /* Queue navigation */

    it('should navigate to the next room track in simulation mode', async () => {
        await enterRoom();

        service.roomCurrentTrack.set(track);

        service.nextTrack();

        await settle();

        expect(roomMock.getNextRoomTrack).toHaveBeenCalledExactlyOnceWith(roomId);
        expect(service.roomCurrentTrack()).toEqual(secondTrack);
        expect(service.isPlaying()).toBe(true);
        expect(service.roomPlaybackLoading()).toBe(false);
        expect(spotifyService.playTrack).not.toHaveBeenCalled();
    });

    it('should navigate to the previous room track in simulation mode', async () => {
        await enterRoom();

        service.roomCurrentTrack.set(secondTrack);

        service.previousTrack();

        await settle();

        expect(roomMock.getPreviousRoomTrack).toHaveBeenCalledExactlyOnceWith(roomId);
        expect(service.roomCurrentTrack()).toEqual(track);
        expect(service.isPlaying()).toBe(true);
        expect(spotifyService.playTrack).not.toHaveBeenCalled();
    });

    it('should clear the current track when there is no next room track', async () => {
        await enterRoom();

        service.roomCurrentTrack.set(track);

        await service.togglePlay();

        roomMock.getNextRoomTrack.mockReturnValue(of(null));

        service.nextTrack();

        await settle();

        expect(service.roomCurrentTrack()).toBeNull();
        expect(service.isPlaying()).toBe(false);
        expect(service.duration()).toBe(0);
    });

    it('should clear the current track when the previous-track response is empty', async () => {
        await enterRoom();

        service.roomCurrentTrack.set(track);

        roomMock.getPreviousRoomTrack.mockReturnValue(of(null));

        service.previousTrack();

        await settle();

        expect(service.roomCurrentTrack()).toBeNull();
        expect(service.isPlaying()).toBe(false);
    });

    it('should refresh navigation controls after changing the room track', async () => {
        await enterRoom();

        roomMock.queueHasNext.mockReturnValue(of(true));
        roomMock.queueHasPrevious.mockReturnValue(of(true));

        service.nextTrack();

        await settle();

        expect(roomMock.queueHasNext).toHaveBeenCalledExactlyOnceWith(roomId);
        expect(roomMock.queueHasPrevious).toHaveBeenCalledExactlyOnceWith(roomId);
        expect(service.roomCanGoNext()).toBe(true);
        expect(service.roomCanGoPrevious()).toBe(true);
    });

    it('should emit queueChanged after navigating to the next track', async () => {
        await enterRoom();

        const queueChanged = vi.fn();
        const subscription = service.queueChanged$.subscribe(queueChanged);

        service.nextTrack();

        await settle();

        expect(queueChanged).toHaveBeenCalledTimes(1);

        subscription.unsubscribe();
    });

    it('should emit queueChanged after navigating to the previous track', async () => {
        await enterRoom();

        const queueChanged = vi.fn();
        const subscription = service.queueChanged$.subscribe(queueChanged);

        service.previousTrack();

        await settle();

        expect(queueChanged).toHaveBeenCalledTimes(1);

        subscription.unsubscribe();
    });

    it('should emit queueChanged when reaching the end of the room queue', async () => {
        await enterRoom();

        const queueChanged = vi.fn();
        const subscription = service.queueChanged$.subscribe(queueChanged);

        roomMock.getNextRoomTrack.mockReturnValue(of(null));

        service.nextTrack();

        await settle();

        expect(queueChanged).toHaveBeenCalledTimes(1);
        expect(service.roomCurrentTrack()).toBeNull();

        subscription.unsubscribe();
    });

    it('should not emit queueChanged when toggling playback', async () => {
        await enterRoom();

        const queueChanged = vi.fn();
        const subscription = service.queueChanged$.subscribe(queueChanged);

        service.roomCurrentTrack.set(track);

        await service.togglePlay();

        expect(queueChanged).not.toHaveBeenCalled();

        subscription.unsubscribe();
    });

    /* Spotify queue navigation */

    it('should pause the existing playback before playing the next room track', async () => {
        await enterRoom();

        const player = await enableSpotify();

        await startRoomTrack(player);

        vi.clearAllMocks();

        service.nextTrack();

        await settle();

        expect(player.pause).toHaveBeenCalledTimes(1);
        expect(spotifyService.playTrack).toHaveBeenCalledExactlyOnceWith(secondSpotifyId, deviceId);
        expect(player.pause.mock.invocationCallOrder[0]).toBeLessThan(vi.mocked(spotifyService.playTrack).mock.invocationCallOrder[0]);
        expect(service.roomCurrentTrack()).toEqual(secondTrack);
    });

    it('should activate the Spotify element when manually navigating to the next track', async () => {
        await enterRoom();

        const player = await enableSpotify();

        service.nextTrack();

        await settle();

        expect(player.activateElement).toHaveBeenCalledTimes(1);
        expect(spotifyService.playTrack).toHaveBeenCalledExactlyOnceWith(secondSpotifyId, deviceId);
    });

    it('should activate the Spotify element when navigating to the previous track', async () => {
        await enterRoom();

        const player = await enableSpotify();

        service.previousTrack();

        await settle();

        expect(player.activateElement).toHaveBeenCalledTimes(1);
        expect(spotifyService.playTrack).toHaveBeenCalledExactlyOnceWith(spotifyId, deviceId);
    });

    it('should not activate the Spotify element during automatic advancement', async () => {
        await enterRoom();

        const player = await enableSpotify();

        service.nextTrack(false);

        await settle();

        expect(player.activateElement).not.toHaveBeenCalled();
        expect(spotifyService.playTrack).toHaveBeenCalledExactlyOnceWith(secondSpotifyId, deviceId);
    });

    it('should stop Spotify playback when the next room track is null', async () => {
        await enterRoom();

        const player = await enableSpotify();

        await startRoomTrack(player);

        vi.clearAllMocks();

        roomMock.getNextRoomTrack.mockReturnValue(of(null));

        service.nextTrack();

        await settle();

        expect(player.pause).toHaveBeenCalledTimes(1);
        expect(service.roomCurrentTrack()).toBeNull();
        expect(service.isPlaying()).toBe(false);
        expect(service.canSeek()).toBe(false);
        expect(spotifyService.playTrack).not.toHaveBeenCalled();
    });

    /* Automatic track advancement */

    it('should automatically advance when the current room track finishes', async () => {
        await enterRoom();

        const player = await enableSpotify();

        await startRoomTrack(player);

        vi.clearAllMocks();

        emitPlaybackState(player, track.duration - 1000);
        emitPlaybackState(player, 0, true);

        await settle();

        expect(roomMock.getNextRoomTrack).toHaveBeenCalledExactlyOnceWith(roomId);
        expect(service.roomCurrentTrack()).toEqual(secondTrack);
        expect(spotifyService.playTrack).toHaveBeenCalledExactlyOnceWith(secondSpotifyId, deviceId);
        expect(player.activateElement).not.toHaveBeenCalled();
    });

    it('should not automatically advance when an individual track finishes', async () => {
        await enterRoom();

        const player = await enableSpotify();

        service.roomCurrentTrack.set(track);

        emitPlaybackState(player, track.duration - 1000);
        emitPlaybackState(player, 0, true);

        await settle();

        expect(roomMock.getNextRoomTrack).not.toHaveBeenCalled();
    });

    it('should not automatically advance when a different Spotify track finishes', async () => {
        await enterRoom();

        const player = await enableSpotify();

        await startRoomTrack(player);

        emitPlaybackState(player, 209000, false, secondSpotifyId);
        emitPlaybackState(player, 0, true, secondSpotifyId);

        await settle();

        expect(roomMock.getNextRoomTrack).not.toHaveBeenCalled();
    });

    it('should not automatically advance for a participant', async () => {
        await enterRoom('PARTICIPANT');

        const player = await enableSpotify();

        service.roomCurrentTrack.set(track);

        emitPlaybackState(player, 209000);
        emitPlaybackState(player, 0, true);

        await settle();

        expect(roomMock.getNextRoomTrack).not.toHaveBeenCalled();
    });

    it('should not automatically advance after losing host permissions', async () => {
        await enterRoom();

        const player = await enableSpotify();

        await startRoomTrack(player);

        playback.activeRoomRole.set('PARTICIPANT');

        emitPlaybackState(player, 209000);
        emitPlaybackState(player, 0, true);

        await settle();

        expect(roomMock.getNextRoomTrack).not.toHaveBeenCalled();
    });

    it('should not automatically advance during a pending playback operation', async () => {
        await enterRoom();

        const player = await enableSpotify();

        await startRoomTrack(player);

        service.roomPlaybackLoading.set(true);

        emitPlaybackState(player, 209000);
        emitPlaybackState(player, 0, true);

        await settle();

        expect(roomMock.getNextRoomTrack).not.toHaveBeenCalled();
    });

    it('should not automatically advance in simulation mode', async () => {
        await enterRoom();

        const player = await enableSpotify();

        await startRoomTrack(player);

        playback.simulationMode.set(true);

        emitPlaybackState(player, 209000);
        emitPlaybackState(player, 0, true);

        await settle();

        expect(roomMock.getNextRoomTrack).not.toHaveBeenCalled();
    });

    /* Playback progress */

    it('should expose the duration of the current room track', async () => {
        await enterRoom();

        service.roomCurrentTrack.set(track);

        expect(service.duration()).toBe(track.duration);
    });

    it('should expose the Spotify position of a started room track', async () => {
        await enterRoom();

        const player = await enableSpotify();

        await startRoomTrack(player);

        emitPlaybackState(player, 105000);

        expect(service.position()).toBe(105000);
        expect(service.duration()).toBe(210000);
    });

    it('should return zero position when Spotify plays a different track', async () => {
        await enterRoom();

        const player = await enableSpotify();

        await startRoomTrack(player);

        emitPlaybackState(player, 105000, false, secondSpotifyId);

        expect(service.position()).toBe(0);
        expect(service.isPlaying()).toBe(false);
    });

    it('should return zero position after losing room control permissions', async () => {
        await enterRoom();

        const player = await enableSpotify();

        await startRoomTrack(player);

        playback.activeRoomRole.set('PARTICIPANT');

        expect(service.position()).toBe(0);
        expect(service.isPlaying()).toBe(false);
    });

    /* Seeking */

    it('should allow seeking when the host is playing the correct room track', async () => {
        await enterRoom();

        const player = await enableSpotify();

        await startRoomTrack(player);

        expect(service.canSeek()).toBe(true);

        await service.seek(60000);

        expect(player.seek).toHaveBeenCalledExactlyOnceWith(60000);
    });

    it('should not allow seeking in simulation mode', async () => {
        await enterRoom();

        service.roomCurrentTrack.set(track);

        expect(service.canSeek()).toBe(false);

        await service.seek(60000);

        expect(service.roomPlaybackError()).toBeNull();
    });

    it('should not allow seeking for participants', async () => {
        await enterRoom();

        const player = await enableSpotify();

        await startRoomTrack(player);

        playback.activeRoomRole.set('PARTICIPANT');

        expect(service.canSeek()).toBe(false);

        await service.seek(60000);

        expect(player.seek).not.toHaveBeenCalled();
    });

    it('should not allow seeking when the room track has not been started', async () => {
        await enterRoom();

        const player = await enableSpotify();

        service.roomCurrentTrack.set(track);

        emitPlaybackState(player, 15000);

        expect(service.canSeek()).toBe(false);

        await service.seek(60000);

        expect(player.seek).not.toHaveBeenCalled();
    });

    it('should not allow seeking when the Spotify player is unavailable', async () => {
        await enterRoom();

        const player = await enableSpotify();

        await startRoomTrack(player);

        player.emit('not_ready');

        expect(service.canSeek()).toBe(false);

        await service.seek(60000);

        expect(player.seek).not.toHaveBeenCalled();
    });

    it('should not allow seeking while room playback is loading', async () => {
        await enterRoom();

        const player = await enableSpotify();

        await startRoomTrack(player);

        service.roomPlaybackLoading.set(true);

        expect(service.canSeek()).toBe(false);

        await service.seek(60000);

        expect(player.seek).not.toHaveBeenCalled();
    });

    it('should not allow seeking when the Spotify track ID differs', async () => {
        await enterRoom();

        const player = await enableSpotify();

        await startRoomTrack(player);

        emitPlaybackState(player, 15000, false, secondSpotifyId);

        expect(service.canSeek()).toBe(false);

        await service.seek(60000);

        expect(player.seek).not.toHaveBeenCalled();
    });

    it('should report an error when seeking fails', async () => {
        await enterRoom();

        const player = await enableSpotify();

        await startRoomTrack(player);

        player.seek.mockRejectedValueOnce(new Error('Seek failed'));

        await service.seek(60000);

        expect(service.roomPlaybackError()).toBe('Unable to change playback position');
    });

    /* Playback loading */

    it('should remain loading while waiting for the next-track response', async () => {
        await enterRoom();

        const response = new Subject<TrackPlayer | null>();

        service.roomCurrentTrack.set(track);

        roomMock.getNextRoomTrack.mockReturnValue(response.asObservable());

        service.nextTrack();

        expect(service.roomPlaybackLoading()).toBe(true);
        expect(service.roomCurrentTrack()).toEqual(track);

        response.next(secondTrack);
        response.complete();

        await settle();

        expect(service.roomPlaybackLoading()).toBe(false);
        expect(service.roomCurrentTrack()).toEqual(secondTrack);
    });

    it('should remain loading until Spotify finishes starting the room track', async () => {
        await enterRoom();

        await enableSpotify();

        const response = new Subject<void>();

        vi.mocked(spotifyService.playTrack).mockReturnValue(response.asObservable());

        service.nextTrack();

        await settle();

        expect(service.roomPlaybackLoading()).toBe(true);
        expect(service.roomCurrentTrack()).toEqual(secondTrack);

        response.next();
        response.complete();

        await settle();

        expect(service.roomPlaybackLoading()).toBe(false);
    });

    it('should prevent multiple simultaneous room track changes', async () => {
        await enterRoom();

        const response = new Subject<TrackPlayer | null>();
        const previousRequest = vi.fn(() => of(track));

        roomMock.getNextRoomTrack.mockReturnValue(response.asObservable());
        roomMock.getPreviousRoomTrack.mockReturnValue(defer(previousRequest));

        service.nextTrack();
        service.previousTrack();

        expect(service.roomPlaybackLoading()).toBe(true);
        expect(previousRequest).not.toHaveBeenCalled();

        response.next(secondTrack);
        response.complete();

        await settle();

        expect(service.roomCurrentTrack()).toEqual(secondTrack);
        expect(service.roomPlaybackLoading()).toBe(false);
    });

    it('should prevent toggling playback during a pending track change', async () => {
        await enterRoom();

        const response = new Subject<TrackPlayer | null>();

        service.roomCurrentTrack.set(track);

        roomMock.getNextRoomTrack.mockReturnValue(response.asObservable());

        service.nextTrack();

        await service.togglePlay();

        expect(service.isPlaying()).toBe(false);

        response.next(secondTrack);
        response.complete();

        await settle();

        expect(service.isPlaying()).toBe(true);
        expect(service.roomCurrentTrack()).toEqual(secondTrack);
    });

    /* Error handling */

    it('should report a room playback error when the next-track request fails', async () => {
        await enterRoom();

        const queueChanged = vi.fn();
        const subscription = service.queueChanged$.subscribe(queueChanged);

        service.roomCurrentTrack.set(track);

        roomMock.getNextRoomTrack.mockReturnValue(throwError(() => new Error('Next track failed')));

        service.nextTrack();

        await settle();

        expect(service.roomPlaybackError()).toBe('Unable to play room track');
        expect(service.roomPlaybackLoading()).toBe(false);
        expect(service.roomCurrentTrack()).toEqual(track);
        expect(queueChanged).not.toHaveBeenCalled();

        subscription.unsubscribe();
    });

    it('should report a room playback error when the previous-track request fails', async () => {
        await enterRoom();

        roomMock.getPreviousRoomTrack.mockReturnValue(throwError(() => new Error('Previous track failed')));

        service.previousTrack();

        await settle();

        expect(service.roomPlaybackError()).toBe('Unable to play room track');
        expect(service.roomPlaybackLoading()).toBe(false);
    });

    it('should report an error when Spotify cannot play the new room track', async () => {
        await enterRoom();

        await enableSpotify();

        vi.mocked(spotifyService.playTrack).mockReturnValue(throwError(() => new Error('Playback failed')));

        service.nextTrack();

        await settle();

        expect(service.roomPlaybackError()).toBe('Unable to play room track');
        expect(service.roomPlaybackLoading()).toBe(false);
        expect(service.roomCurrentTrack()).toEqual(secondTrack);
    });

    it('should report an error when the Spotify element cannot be activated', async () => {
        await enterRoom();

        const player = await enableSpotify();
        const request = vi.fn(() => of(secondTrack));

        roomMock.getNextRoomTrack.mockReturnValue(defer(request));

        player.activateElement.mockRejectedValueOnce(new Error('Activation failed'));

        service.nextTrack();

        await settle();

        expect(service.roomPlaybackError()).toBe('Unable to play room track');
        expect(service.roomPlaybackLoading()).toBe(false);
        expect(request).not.toHaveBeenCalled();
        expect(spotifyService.playTrack).not.toHaveBeenCalled();
    });

    it('should allow track changes again after a failed request', async () => {
        await enterRoom();

        roomMock.getNextRoomTrack.mockReturnValueOnce(throwError(() => new Error('Request failed')));

        service.nextTrack();

        await settle();

        expect(service.roomPlaybackError()).toBe('Unable to play room track');

        service.nextTrack();

        await settle();

        expect(service.roomPlaybackError()).toBeNull();
        expect(service.roomPlaybackLoading()).toBe(false);
        expect(service.roomCurrentTrack()).toEqual(secondTrack);
        expect(service.isPlaying()).toBe(true);
    });

    /* Participant restrictions */

    it('should not request the next room track for a participant', async () => {
        await enterRoom('PARTICIPANT');

        service.nextTrack();

        await settle();

        expect(roomMock.getNextRoomTrack).not.toHaveBeenCalled();
    });

    it('should not request the previous room track for a participant', async () => {
        await enterRoom('PARTICIPANT');

        service.previousTrack();

        await settle();

        expect(roomMock.getPreviousRoomTrack).not.toHaveBeenCalled();
    });

    it('should not execute Spotify commands for a participant', async () => {
        await enterRoom('PARTICIPANT');

        const player = await enableSpotify();

        service.roomCurrentTrack.set(track);

        await service.togglePlay();
        await service.seek(60000);

        service.nextTrack();
        service.previousTrack();

        await settle();

        expect(player.activateElement).not.toHaveBeenCalled();
        expect(player.togglePlay).not.toHaveBeenCalled();
        expect(player.seek).not.toHaveBeenCalled();
        expect(spotifyService.playTrack).not.toHaveBeenCalled();
        expect(roomMock.getNextRoomTrack).not.toHaveBeenCalled();
        expect(roomMock.getPreviousRoomTrack).not.toHaveBeenCalled();
    });

    it('should allow participants to retrieve the current room track without starting Spotify', async () => {
        await enterRoom('PARTICIPANT');

        service.loadRoomCurrentTrack();

        expect(service.roomCurrentTrack()).toEqual(track);
        expect(service.isPlaying()).toBe(false);
        expect(service.canSeek()).toBe(false);
        expect(spotifyService.playTrack).not.toHaveBeenCalled();
    });

    /* Room context restrictions */

    it('should not execute navigation requests without an initialized room', () => {
        service.nextTrack();
        service.previousTrack();

        expect(roomMock.getNextRoomTrack).not.toHaveBeenCalled();
        expect(roomMock.getPreviousRoomTrack).not.toHaveBeenCalled();
    });

    it('should block playback controls during a context transition', async () => {
        await enterRoom();

        const player = await enableSpotify();

        await startRoomTrack(player);

        vi.clearAllMocks();

        playback.contextChanging.set(true);

        await service.togglePlay();
        await service.seek(60000);

        service.nextTrack();
        service.previousTrack();
        service.refreshRoomControls();

        expect(service.canControlRoom()).toBe(false);
        expect(service.isPlaying()).toBe(false);
        expect(service.canSeek()).toBe(false);
        expect(player.activateElement).not.toHaveBeenCalled();
        expect(player.togglePlay).not.toHaveBeenCalled();
        expect(player.seek).not.toHaveBeenCalled();
        expect(roomMock.getNextRoomTrack).not.toHaveBeenCalled();
        expect(roomMock.getPreviousRoomTrack).not.toHaveBeenCalled();
        expect(roomMock.queueHasNext).not.toHaveBeenCalled();
        expect(roomMock.queueHasPrevious).not.toHaveBeenCalled();
    });

    /* Obsolete room responses */

    it('should ignore a pending current-track response after resetting the room', async () => {
        await enterRoom();

        const response = new Subject<TrackPlayer | null>();

        roomMock.getRoomPlayingTrack.mockReturnValue(response.asObservable());

        service.loadRoomCurrentTrack();

        service.reset();

        response.next(track);
        response.complete();

        expectResetState();
    });

    it('should ignore a pending next-track response after resetting the room', async () => {
        await enterRoom();

        const response = new Subject<TrackPlayer | null>();
        const queueChanged = vi.fn();
        const subscription = service.queueChanged$.subscribe(queueChanged);

        roomMock.getNextRoomTrack.mockReturnValue(response.asObservable());

        service.nextTrack();

        service.reset();

        response.next(secondTrack);
        response.complete();

        await settle();

        expectResetState();
        expect(queueChanged).not.toHaveBeenCalled();
        expect(spotifyService.playTrack).not.toHaveBeenCalled();

        subscription.unsubscribe();
    });

    it('should ignore a pending previous-track response after leaving the room', async () => {
        await enterRoom();

        const response = new Subject<TrackPlayer | null>();

        roomMock.getPreviousRoomTrack.mockReturnValue(response.asObservable());

        service.previousTrack();

        service.reset();

        await playback.exitRoom();

        response.next(track);
        response.complete();

        await settle();

        expectResetState();
        expect(playback.activeRoomId()).toBeNull();
    });

    it('should ignore errors belonging to a previous room', async () => {
        await enterRoom();

        const response = new Subject<TrackPlayer | null>();

        roomMock.getNextRoomTrack.mockReturnValue(response.asObservable());

        service.nextTrack();

        await enterRoom('HOST', secondRoomId);

        response.error(new Error('Previous room error'));

        await settle();

        expect(service.roomId()).toBe(secondRoomId);
        expect(service.roomPlaybackError()).toBeNull();
        expect(service.roomPlaybackLoading()).toBe(false);
    });

    it('should not overwrite the current track of a new room with an obsolete response', async () => {
        await enterRoom();

        const response = new Subject<TrackPlayer | null>();

        roomMock.getNextRoomTrack.mockReturnValue(response.asObservable());

        service.nextTrack();

        await enterRoom('HOST', secondRoomId);

        service.roomCurrentTrack.set(track);

        response.next(secondTrack);
        response.complete();

        await settle();

        expect(service.roomId()).toBe(secondRoomId);
        expect(service.roomCurrentTrack()).toEqual(track);
        expect(service.roomPlaybackLoading()).toBe(false);
    });

    it('should not clear a new room loading state when an obsolete request completes', async () => {
        await enterRoom();

        const firstResponse = new Subject<TrackPlayer | null>();
        const secondResponse = new Subject<TrackPlayer | null>();

        roomMock.getNextRoomTrack.mockReturnValueOnce(firstResponse.asObservable()).mockReturnValueOnce(secondResponse.asObservable());

        service.nextTrack();

        await enterRoom('HOST', secondRoomId);

        service.nextTrack();

        expect(service.roomPlaybackLoading()).toBe(true);

        firstResponse.next(track);
        firstResponse.complete();

        await settle();

        expect(service.roomPlaybackLoading()).toBe(true);
        expect(service.roomCurrentTrack()).toBeNull();

        secondResponse.next(secondTrack);
        secondResponse.complete();

        await settle();

        expect(service.roomPlaybackLoading()).toBe(false);
        expect(service.roomCurrentTrack()).toEqual(secondTrack);
    });

    it('should ignore a pending track response after losing host permissions', async () => {
        await enterRoom();

        const response = new Subject<TrackPlayer | null>();

        roomMock.getNextRoomTrack.mockReturnValue(response.asObservable());

        service.nextTrack();

        playback.activeRoomRole.set('PARTICIPANT');

        response.next(secondTrack);
        response.complete();

        await settle();

        expect(service.roomCurrentTrack()).toBeNull();
        expect(service.roomPlaybackLoading()).toBe(false);
        expect(spotifyService.playTrack).not.toHaveBeenCalled();
    });

    it('should not start Spotify when leaving the room during element activation', async () => {
        await enterRoom();

        const player = await enableSpotify();

        let resolveActivation!: () => void;

        const activation = new Promise<void>(resolve => {
            resolveActivation = resolve;
        });

        player.activateElement.mockReturnValueOnce(activation);

        service.roomCurrentTrack.set(track);

        const operation = service.togglePlay();

        expect(service.roomPlaybackLoading()).toBe(true);

        service.reset();

        await playback.exitRoom();

        resolveActivation();

        await operation;

        expect(spotifyService.playTrack).not.toHaveBeenCalled();

        expectResetState();
    });

    it('should ignore Spotify playback completion after resetting the room', async () => {
        await enterRoom();

        const player = await enableSpotify();
        const response = new Subject<void>();

        vi.mocked(spotifyService.playTrack).mockReturnValue(response.asObservable());

        service.roomCurrentTrack.set(track);

        const operation = service.togglePlay();

        await settle();

        expect(service.roomPlaybackLoading()).toBe(true);

        service.reset();

        response.next();
        response.complete();

        await operation;

        emitPlaybackState(player, 15000);

        expectResetState();
    });

    /* Leaving and rejoining rooms */

    it('should disable room playback controls after exiting the room', async () => {
        await enterRoom();

        service.roomCurrentTrack.set(track);

        await service.togglePlay();

        expect(service.isPlaying()).toBe(true);

        await playback.exitRoom();

        expect(service.canControlRoom()).toBe(false);
        expect(service.isPlaying()).toBe(false);
        expect(service.canSeek()).toBe(false);
    });

    it('should allow playback in a new room after leaving the previous one', async () => {
        await enterRoom();

        service.roomCurrentTrack.set(track);

        await service.togglePlay();

        service.reset();

        await playback.exitRoom();

        await enterRoom('HOST', secondRoomId);

        service.roomCurrentTrack.set(secondTrack);

        await service.togglePlay();

        expect(service.roomId()).toBe(secondRoomId);
        expect(service.roomCurrentTrack()).toEqual(secondTrack);
        expect(service.canControlRoom()).toBe(true);
        expect(service.isPlaying()).toBe(true);
    });
});
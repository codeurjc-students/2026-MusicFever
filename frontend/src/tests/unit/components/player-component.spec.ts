import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { Subject } from 'rxjs';
import { vi } from 'vitest';

import { PlayerComponent } from '../../../app/components/player-component/player-component';
import { PlayerStateService } from '../../../app/services/player-state.services';
import { RoomPlayerStateService } from '../../../app/services/room-player-state.services';
import { SpotifyPlaybackService } from '../../../app/services/spotify-playback.service';
import { TrackPlayer } from '../../../app/model/track.model';

describe('PlayerComponent', () => {
    let fixture: ComponentFixture<PlayerComponent>;
    let component: PlayerComponent;

    // Test track to display
    const track: TrackPlayer = {
        name: 'Test track',
        spotifyId: '1234567890123456789012',
        duration: 210000,
        formatDuration: '3:30',
        album: {
            name: 'Test album',
            bigImage: 'test-album.jpg',
            artists: [
                {
                    id: 1,
                    name: 'Test artist 1',
                    smallImage: 'test-artist-1.jpg'
                },
                {
                    id: 2,
                    name: 'Test artist 2',
                    smallImage: 'test-artist-2.jpg'
                }
            ]
        }
    };

    // PlayerStateServiceMock
    const playerStateMock = {
        currentTrack: signal<TrackPlayer | null>(null),
        isPlaying: signal(false),
        canGoPrevious: signal(false),
        canGoNext: signal(false),
        isRoomActive: signal(false),
        position: signal(0),
        playbackLoading: signal(false),
        togglePlay: vi.fn().mockResolvedValue(undefined),
        previousTrack: vi.fn(),
        nextTrack: vi.fn(),
        seek: vi.fn().mockResolvedValue(undefined)
    };

    // RoomPlayerStateServiceMock
    const roomPlayerStateMock = {
        roomId: signal<number | null>(null),
        roomCurrentTrack: signal<TrackPlayer | null>(null),
        isPlaying: signal(false),
        roomCanGoPrevious: signal(false),
        roomCanGoNext: signal(false),
        roomPlaybackLoading: signal(false),
        position: signal(0),
        canSeek: signal(false),
        queueChanged$: new Subject<void>(),
        initialize: vi.fn(),
        refreshRoomControls: vi.fn(),
        loadRoomCurrentTrack: vi.fn(),
        togglePlay: vi.fn().mockResolvedValue(undefined),
        nextTrack: vi.fn(),
        previousTrack: vi.fn(),
        seek: vi.fn().mockResolvedValue(undefined)
    };

    // SpotifyPlaybackServiceMock
    const spotifyPlaybackMock = {
        simulationMode: signal(false),
        isReady: signal(false),
        currentSpotifyId: signal<string | null>(null)
    };

    beforeEach(async () => {
        vi.clearAllMocks();

        playerStateMock.currentTrack.set(null);
        playerStateMock.isPlaying.set(false);
        playerStateMock.canGoPrevious.set(false);
        playerStateMock.canGoNext.set(false);
        playerStateMock.isRoomActive.set(false);
        playerStateMock.position.set(0);
        playerStateMock.playbackLoading.set(false);

        roomPlayerStateMock.roomId.set(null);
        roomPlayerStateMock.roomCurrentTrack.set(null);
        roomPlayerStateMock.isPlaying.set(false);
        roomPlayerStateMock.roomCanGoPrevious.set(false);
        roomPlayerStateMock.roomCanGoNext.set(false);
        roomPlayerStateMock.roomPlaybackLoading.set(false);
        roomPlayerStateMock.position.set(0);
        roomPlayerStateMock.canSeek.set(false);

        spotifyPlaybackMock.simulationMode.set(false);
        spotifyPlaybackMock.isReady.set(false);
        spotifyPlaybackMock.currentSpotifyId.set(null);

        await TestBed.configureTestingModule({
            imports: [PlayerComponent],
            providers: [
                {
                    provide: PlayerStateService,
                    useValue: playerStateMock
                },
                {
                    provide: RoomPlayerStateService,
                    useValue: roomPlayerStateMock
                },
                {
                    provide: SpotifyPlaybackService,
                    useValue: spotifyPlaybackMock
                }
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(PlayerComponent);
        component = fixture.componentInstance;
    });

    // Test helpers

    function render(mode = 1, showControls = true, roomId?: number): void {
        fixture.componentRef.setInput('mode', mode);
        fixture.componentRef.setInput('showControls', showControls);

        if (roomId !== undefined) {
            fixture.componentRef.setInput('roomId', roomId);
        }

        fixture.detectChanges();
    }

    function getButtons(): NodeListOf<HTMLButtonElement> {
        return fixture.nativeElement.querySelectorAll('.player-button');
    }

    function getSlider(): HTMLInputElement {
        return fixture.nativeElement.querySelector('.music-progress-slider');
    }

    function enablePersonalSeek(): void {
        playerStateMock.currentTrack.set(track);
        spotifyPlaybackMock.isReady.set(true);
        spotifyPlaybackMock.currentSpotifyId.set(track.spotifyId);
    }

    /* General display */

    it('should display the default information when no track is selected', () => {
        render();

        const element = fixture.nativeElement;

        expect(element.querySelector('img').getAttribute('src')).toBe('/image_not_found.png');
        expect(element.querySelector('.info-frame .title').textContent).toContain('---');
        expect(element.querySelector('.info-frame .description').textContent).toContain('--- · ---');
        expect(element.querySelector('.duration-labels span:first-child').textContent).toContain('0:00');
        expect(element.querySelector('.duration-labels span:last-child').textContent).toContain('0:00');
    });

    it('should display the current track information', () => {
        playerStateMock.currentTrack.set(track);

        render();

        const element = fixture.nativeElement;

        expect(element.querySelector('img').getAttribute('src')).toBe('test-album.jpg');
        expect(element.querySelector('.info-frame .title').textContent).toContain('Test track');
        expect(element.querySelector('.info-frame .description').textContent.replace(/\s+/g, ' ')).toContain('Test album · Test artist 1, Test artist 2');
        expect(element.querySelector('.duration-labels span:last-child').textContent).toContain('3:30');
    });

    it('should display a progress slider in personal mode', () => {
        render();

        expect(getSlider()).not.toBeNull();
        expect(fixture.nativeElement.querySelector('mat-progress-bar')).toBeNull();
    });

    it('should hide playback controls when showControls is false', () => {
        render(1, false);

        expect(getButtons().length).toBe(0);
        expect(fixture.nativeElement.querySelector('.info-frame')).not.toBeNull();
        expect(getSlider()).not.toBeNull();
    });

    /* Mode 1: Personal player */

    it('should use the personal player by default', () => {
        fixture.detectChanges();

        expect(component.mode()).toBe(1);
        expect(component.showControls()).toBe(true);
        expect(component.currentTrack()).toBeNull();

        expect(roomPlayerStateMock.initialize).not.toHaveBeenCalled();
        expect(roomPlayerStateMock.loadRoomCurrentTrack).not.toHaveBeenCalled();
        expect(roomPlayerStateMock.refreshRoomControls).not.toHaveBeenCalled();
    });

    it('should disable all playback buttons when no track is selected', () => {
        render();

        const buttons = getButtons();

        expect(buttons.length).toBe(3);
        expect(buttons[0].disabled).toBe(true);
        expect(buttons[1].disabled).toBe(true);
        expect(buttons[2].disabled).toBe(true);
    });

    it('should display the play button when the track is paused', () => {
        playerStateMock.currentTrack.set(track);

        render();

        const button = getButtons()[1];

        expect(button.disabled).toBe(false);
        expect(button.textContent).toContain('play_arrow');
    });

    it('should display the pause button when the track is playing', () => {
        playerStateMock.currentTrack.set(track);
        playerStateMock.isPlaying.set(true);

        render();

        expect(getButtons()[1].textContent).toContain('pause');
    });

    it('should update the playback icon when the playing state changes', () => {
        playerStateMock.currentTrack.set(track);

        render();

        expect(getButtons()[1].textContent).toContain('play_arrow');

        playerStateMock.isPlaying.set(true);
        fixture.detectChanges();

        expect(getButtons()[1].textContent).toContain('pause');

        playerStateMock.isPlaying.set(false);
        fixture.detectChanges();

        expect(getButtons()[1].textContent).toContain('play_arrow');
    });

    it('should toggle personal playback when clicked', () => {
        playerStateMock.currentTrack.set(track);

        render();

        getButtons()[1].click();

        expect(playerStateMock.togglePlay).toHaveBeenCalledTimes(1);
        expect(roomPlayerStateMock.togglePlay).not.toHaveBeenCalled();
    });

    it('should not toggle personal playback when no track is selected', () => {
        render();

        getButtons()[1].click();

        expect(playerStateMock.togglePlay).not.toHaveBeenCalled();
    });

    it('should disable the previous button when no previous track is available', () => {
        playerStateMock.currentTrack.set(track);

        render();

        const button = getButtons()[0];

        expect(button.disabled).toBe(true);

        button.click();

        expect(playerStateMock.previousTrack).not.toHaveBeenCalled();
    });

    it('should navigate to the previous personal track when clicked', () => {
        playerStateMock.currentTrack.set(track);
        playerStateMock.canGoPrevious.set(true);

        render();

        getButtons()[0].click();

        expect(playerStateMock.previousTrack).toHaveBeenCalledTimes(1);
        expect(roomPlayerStateMock.previousTrack).not.toHaveBeenCalled();
    });

    it('should disable the next button when no next track is available', () => {
        playerStateMock.currentTrack.set(track);

        render();

        const button = getButtons()[2];

        expect(button.disabled).toBe(true);

        button.click();

        expect(playerStateMock.nextTrack).not.toHaveBeenCalled();
    });

    it('should navigate to the next personal track when clicked', () => {
        playerStateMock.currentTrack.set(track);
        playerStateMock.canGoNext.set(true);

        render();

        getButtons()[2].click();

        expect(playerStateMock.nextTrack).toHaveBeenCalledExactlyOnceWith(true);
        expect(roomPlayerStateMock.nextTrack).not.toHaveBeenCalled();
    });

    it('should forward automatic personal navigation to the player state', () => {
        render();

        component.nextTrack(false);

        expect(playerStateMock.nextTrack).toHaveBeenCalledExactlyOnceWith(false);
        expect(roomPlayerStateMock.nextTrack).not.toHaveBeenCalled();
    });

    it('should disable personal playback controls while loading', () => {
        playerStateMock.currentTrack.set(track);
        playerStateMock.canGoPrevious.set(true);
        playerStateMock.canGoNext.set(true);
        playerStateMock.playbackLoading.set(true);

        render();

        const buttons = getButtons();

        expect(buttons[0].disabled).toBe(true);
        expect(buttons[1].disabled).toBe(true);
        expect(buttons[2].disabled).toBe(true);

        buttons[0].click();
        buttons[1].click();
        buttons[2].click();

        expect(playerStateMock.previousTrack).not.toHaveBeenCalled();
        expect(playerStateMock.togglePlay).not.toHaveBeenCalled();
        expect(playerStateMock.nextTrack).not.toHaveBeenCalled();
    });

    /* Mode 2: Room player */

    it('should initialize the room player and load its track and controls', () => {
        render(2, true, 1);

        expect(roomPlayerStateMock.initialize).toHaveBeenCalledExactlyOnceWith(1);
        expect(roomPlayerStateMock.loadRoomCurrentTrack).toHaveBeenCalledTimes(1);
        expect(roomPlayerStateMock.refreshRoomControls).toHaveBeenCalledTimes(1);
    });

    it('should not initialize the room player without a room ID', () => {
        render(2);

        expect(roomPlayerStateMock.initialize).not.toHaveBeenCalled();
        expect(roomPlayerStateMock.loadRoomCurrentTrack).not.toHaveBeenCalled();
        expect(roomPlayerStateMock.refreshRoomControls).not.toHaveBeenCalled();
    });

    it('should not initialize the room player in personal mode even when a room ID is provided', () => {
        render(1, true, 1);

        expect(roomPlayerStateMock.initialize).not.toHaveBeenCalled();
        expect(roomPlayerStateMock.loadRoomCurrentTrack).not.toHaveBeenCalled();
        expect(roomPlayerStateMock.refreshRoomControls).not.toHaveBeenCalled();
    });

    it('should display the room track information', () => {
        roomPlayerStateMock.roomCurrentTrack.set(track);

        render(2, true, 1);

        const element = fixture.nativeElement;

        expect(element.querySelector('img').getAttribute('src')).toBe('test-album.jpg');
        expect(element.querySelector('.info-frame .title').textContent).toContain('Test track');
        expect(element.querySelector('.info-frame .description').textContent.replace(/\s+/g, ' ')).toContain('Test album · Test artist 1, Test artist 2');
        expect(element.querySelector('.duration-labels span:last-child').textContent).toContain('3:30');
    });

    it('should display default information when no room track is playing', () => {
        render(2, true, 1);

        const element = fixture.nativeElement;

        expect(component.currentTrack()).toBeNull();
        expect(element.querySelector('img').getAttribute('src')).toBe('/image_not_found.png');
        expect(element.querySelector('.info-frame .title').textContent).toContain('---');
    });

    it('should use the room track instead of the personal track in mode 2', () => {
        const personalTrack: TrackPlayer = {
            ...track,
            name: 'Personal track'
        };

        playerStateMock.currentTrack.set(personalTrack);
        roomPlayerStateMock.roomCurrentTrack.set(track);

        render(2, true, 1);

        expect(component.currentTrack()).toEqual(track);
        expect(fixture.nativeElement.querySelector('.info-frame .title').textContent).toContain('Test track');
        expect(fixture.nativeElement.querySelector('.info-frame .title').textContent).not.toContain('Personal track');
    });

    it('should use the personal track instead of the room track in mode 1', () => {
        const roomTrack: TrackPlayer = {
            ...track,
            name: 'Room track'
        };

        playerStateMock.currentTrack.set(track);
        roomPlayerStateMock.roomCurrentTrack.set(roomTrack);

        render();

        expect(component.currentTrack()).toEqual(track);
        expect(fixture.nativeElement.querySelector('.info-frame .title').textContent).not.toContain('Room track');
    });

    it('should delegate loading the room current track to the room player state', () => {
        render(2, true, 1);

        roomPlayerStateMock.loadRoomCurrentTrack.mockClear();

        component.loadRoomCurrentTrack();

        expect(roomPlayerStateMock.loadRoomCurrentTrack).toHaveBeenCalledTimes(1);
    });

    it('should delegate refreshing room controls to the room player state', () => {
        render(2, true, 1);

        roomPlayerStateMock.refreshRoomControls.mockClear();

        component.refreshRoomControls();

        expect(roomPlayerStateMock.refreshRoomControls).toHaveBeenCalledTimes(1);
    });

    it('should update room navigation controls using the room player state', () => {
        roomPlayerStateMock.roomCurrentTrack.set(track);
        roomPlayerStateMock.roomCanGoPrevious.set(false);
        roomPlayerStateMock.roomCanGoNext.set(true);

        render(2, true, 1);

        expect(component.canGoPrevious()).toBe(false);
        expect(component.canGoNext()).toBe(true);
        expect(getButtons()[0].disabled).toBe(true);
        expect(getButtons()[2].disabled).toBe(false);

        roomPlayerStateMock.roomCanGoPrevious.set(true);
        roomPlayerStateMock.roomCanGoNext.set(false);

        fixture.detectChanges();

        expect(component.canGoPrevious()).toBe(true);
        expect(component.canGoNext()).toBe(false);
        expect(getButtons()[0].disabled).toBe(false);
        expect(getButtons()[2].disabled).toBe(true);
    });

    it('should display the room playback state instead of the personal playback state', () => {
        playerStateMock.isPlaying.set(true);
        roomPlayerStateMock.roomCurrentTrack.set(track);
        roomPlayerStateMock.isPlaying.set(false);

        render(2, true, 1);

        expect(component.isPlaying()).toBe(false);
        expect(getButtons()[1].textContent).toContain('play_arrow');

        roomPlayerStateMock.isPlaying.set(true);

        fixture.detectChanges();

        expect(component.isPlaying()).toBe(true);
        expect(getButtons()[1].textContent).toContain('pause');
    });

    it('should toggle room playback when clicked', () => {
        roomPlayerStateMock.roomCurrentTrack.set(track);

        render(2, true, 1);

        getButtons()[1].click();

        expect(roomPlayerStateMock.togglePlay).toHaveBeenCalledTimes(1);
        expect(playerStateMock.togglePlay).not.toHaveBeenCalled();
    });

    it('should disable room playback when no room track is selected', () => {
        render(2, true, 1);

        const button = getButtons()[1];

        expect(button.disabled).toBe(true);

        button.click();

        expect(roomPlayerStateMock.togglePlay).not.toHaveBeenCalled();
        expect(playerStateMock.togglePlay).not.toHaveBeenCalled();
    });

    it('should navigate to the next room track when clicked', () => {
        roomPlayerStateMock.roomCurrentTrack.set(track);
        roomPlayerStateMock.roomCanGoNext.set(true);

        render(2, true, 1);

        getButtons()[2].click();

        expect(roomPlayerStateMock.nextTrack).toHaveBeenCalledExactlyOnceWith(true);
        expect(playerStateMock.nextTrack).not.toHaveBeenCalled();
    });

    it('should forward automatic room navigation to the room player state', () => {
        render(2, true, 1);

        component.nextTrack(false);

        expect(roomPlayerStateMock.nextTrack).toHaveBeenCalledExactlyOnceWith(false);
        expect(playerStateMock.nextTrack).not.toHaveBeenCalled();
    });

    it('should navigate to the previous room track when clicked', () => {
        roomPlayerStateMock.roomCurrentTrack.set(track);
        roomPlayerStateMock.roomCanGoPrevious.set(true);

        render(2, true, 1);

        getButtons()[0].click();

        expect(roomPlayerStateMock.previousTrack).toHaveBeenCalledTimes(1);
        expect(playerStateMock.previousTrack).not.toHaveBeenCalled();
    });

    it('should disable room playback controls while loading', () => {
        roomPlayerStateMock.roomCurrentTrack.set(track);
        roomPlayerStateMock.roomCanGoPrevious.set(true);
        roomPlayerStateMock.roomCanGoNext.set(true);
        roomPlayerStateMock.roomPlaybackLoading.set(true);

        render(2, true, 1);

        const buttons = getButtons();

        expect(buttons[0].disabled).toBe(true);
        expect(buttons[1].disabled).toBe(true);
        expect(buttons[2].disabled).toBe(true);

        buttons[0].click();
        buttons[1].click();
        buttons[2].click();

        expect(roomPlayerStateMock.previousTrack).not.toHaveBeenCalled();
        expect(roomPlayerStateMock.togglePlay).not.toHaveBeenCalled();
        expect(roomPlayerStateMock.nextTrack).not.toHaveBeenCalled();
    });

    /* Mode 2: Room participant */

    it('should hide playback controls for room participants', () => {
        roomPlayerStateMock.roomCurrentTrack.set(track);

        render(2, false, 1);

        expect(getButtons().length).toBe(0);
        expect(getSlider()).toBeNull();
        expect(fixture.nativeElement.querySelector('mat-progress-bar')).not.toBeNull();
    });

    it('should display a determinate progress bar for room participants', () => {
        render(2, false, 1);

        const progressBar = fixture.nativeElement.querySelector('mat-progress-bar');

        expect(progressBar).not.toBeNull();
        expect(progressBar.getAttribute('aria-valuenow')).toBe('35');
    });

    it('should not toggle room playback when controls are hidden', async () => {
        roomPlayerStateMock.roomCurrentTrack.set(track);

        render(2, false, 1);

        await component.togglePlay();

        expect(roomPlayerStateMock.togglePlay).not.toHaveBeenCalled();
        expect(playerStateMock.togglePlay).not.toHaveBeenCalled();
    });

    it('should not navigate between room tracks when controls are hidden', () => {
        render(2, false, 1);

        component.nextTrack();
        component.previousTrack();

        expect(roomPlayerStateMock.nextTrack).not.toHaveBeenCalled();
        expect(roomPlayerStateMock.previousTrack).not.toHaveBeenCalled();
        expect(playerStateMock.nextTrack).not.toHaveBeenCalled();
        expect(playerStateMock.previousTrack).not.toHaveBeenCalled();
    });

    /* Queue changed output */

    it('should emit queueChanged when the active room queue changes', () => {
        roomPlayerStateMock.roomId.set(1);

        render(2, true, 1);

        const queueChangedMock = vi.fn();

        component.queueChanged.subscribe(queueChangedMock);

        roomPlayerStateMock.queueChanged$.next();

        expect(queueChangedMock).toHaveBeenCalledTimes(1);
    });

    it('should emit queueChanged for room participants', () => {
        roomPlayerStateMock.roomId.set(1);

        render(2, false, 1);

        const queueChangedMock = vi.fn();

        component.queueChanged.subscribe(queueChangedMock);

        roomPlayerStateMock.queueChanged$.next();

        expect(queueChangedMock).toHaveBeenCalledTimes(1);
    });

    it('should not emit queueChanged when another room queue changes', () => {
        roomPlayerStateMock.roomId.set(2);

        render(2, true, 1);

        const queueChangedMock = vi.fn();

        component.queueChanged.subscribe(queueChangedMock);

        roomPlayerStateMock.queueChanged$.next();

        expect(queueChangedMock).not.toHaveBeenCalled();
    });

    it('should not emit queueChanged in personal mode', () => {
        roomPlayerStateMock.roomId.set(1);

        render(1, true, 1);

        const queueChangedMock = vi.fn();

        component.queueChanged.subscribe(queueChangedMock);

        roomPlayerStateMock.queueChanged$.next();

        expect(queueChangedMock).not.toHaveBeenCalled();
    });

    it('should unsubscribe from room queue changes when destroyed', () => {
        roomPlayerStateMock.roomId.set(1);

        render(2, true, 1);

        const queueChangedMock = vi.fn();

        component.queueChanged.subscribe(queueChangedMock);

        roomPlayerStateMock.queueChanged$.next();

        expect(queueChangedMock).toHaveBeenCalledTimes(1);

        fixture.destroy();

        roomPlayerStateMock.queueChanged$.next();

        expect(queueChangedMock).toHaveBeenCalledTimes(1);
    });

    /* Progress bar: Position and duration */

    it('should display the personal playback position and duration', () => {
        playerStateMock.currentTrack.set(track);
        playerStateMock.position.set(65000);

        render();

        const slider = getSlider();

        expect(component.position()).toBe(65000);
        expect(component.duration()).toBe(210000);
        expect(slider.min).toBe('0');
        expect(slider.max).toBe('210000');
        expect(slider.valueAsNumber).toBe(65000);
        expect(fixture.nativeElement.querySelector('.duration-labels span:first-child').textContent).toContain('1:05');
        expect(fixture.nativeElement.querySelector('.duration-labels span:last-child').textContent).toContain('3:30');
    });

    it('should update the displayed playback position when it changes', () => {
        playerStateMock.currentTrack.set(track);

        render();

        playerStateMock.position.set(125000);

        fixture.detectChanges();

        expect(getSlider().valueAsNumber).toBe(125000);
        expect(fixture.nativeElement.querySelector('.duration-labels span:first-child').textContent).toContain('2:05');
    });

    it('should reset the personal playback position when a room is active', () => {
        playerStateMock.currentTrack.set(track);
        playerStateMock.position.set(65000);

        render();

        expect(component.position()).toBe(65000);

        playerStateMock.isRoomActive.set(true);

        fixture.detectChanges();

        expect(component.position()).toBe(0);
        expect(getSlider().valueAsNumber).toBe(0);
        expect(fixture.nativeElement.querySelector('.duration-labels span:first-child').textContent).toContain('0:00');
    });

    it('should display the room playback position in room mode', () => {
        playerStateMock.position.set(30000);
        roomPlayerStateMock.roomCurrentTrack.set(track);
        roomPlayerStateMock.position.set(90000);

        render(2, true, 1);

        expect(component.position()).toBe(90000);
        expect(component.duration()).toBe(210000);
        expect(getSlider().valueAsNumber).toBe(90000);
        expect(fixture.nativeElement.querySelector('.duration-labels span:first-child').textContent).toContain('1:30');
    });

    it.each([1, 2])('should return zero duration when no track is selected in mode %i', (mode) => {
        render(mode);

        expect(component.duration()).toBe(0);
        expect(getSlider().max).toBe('0');
    });

    /* Personal playback: Seek availability */

    it('should enable personal seeking when Spotify is ready and the track matches', () => {
        enablePersonalSeek();

        render();

        expect(component.canSeek()).toBe(true);
        expect(getSlider().disabled).toBe(false);
    });

    it('should disable personal seeking when no track is selected', () => {
        spotifyPlaybackMock.isReady.set(true);

        render();

        expect(component.canSeek()).toBe(false);
        expect(getSlider().disabled).toBe(true);
    });

    it('should disable personal seeking when the track has no Spotify ID', () => {
        enablePersonalSeek();

        playerStateMock.currentTrack.set({
            ...track,
            spotifyId: null
        });

        render();

        expect(component.canSeek()).toBe(false);
        expect(getSlider().disabled).toBe(true);
    });

    it('should disable personal seeking when a room is active', () => {
        enablePersonalSeek();

        playerStateMock.isRoomActive.set(true);

        render();

        expect(component.canSeek()).toBe(false);
        expect(getSlider().disabled).toBe(true);
    });

    it('should disable personal seeking while playback is loading', () => {
        enablePersonalSeek();

        playerStateMock.playbackLoading.set(true);

        render();

        expect(component.canSeek()).toBe(false);
        expect(getSlider().disabled).toBe(true);
    });

    it('should disable personal seeking in simulation mode', () => {
        enablePersonalSeek();

        spotifyPlaybackMock.simulationMode.set(true);

        render();

        expect(component.canSeek()).toBe(false);
        expect(getSlider().disabled).toBe(true);
    });

    it('should disable personal seeking when Spotify is not ready', () => {
        enablePersonalSeek();

        spotifyPlaybackMock.isReady.set(false);

        render();

        expect(component.canSeek()).toBe(false);
        expect(getSlider().disabled).toBe(true);
    });

    it('should disable personal seeking when the Spotify track does not match', () => {
        enablePersonalSeek();

        spotifyPlaybackMock.currentSpotifyId.set('different-spotify-id');

        render();

        expect(component.canSeek()).toBe(false);
        expect(getSlider().disabled).toBe(true);
    });

    it('should update seek availability when the Spotify playback state changes', () => {
        enablePersonalSeek();

        render();

        expect(getSlider().disabled).toBe(false);

        spotifyPlaybackMock.simulationMode.set(true);

        fixture.detectChanges();

        expect(getSlider().disabled).toBe(true);

        spotifyPlaybackMock.simulationMode.set(false);

        fixture.detectChanges();

        expect(getSlider().disabled).toBe(false);
    });

    /* Personal playback: Seek */

    it('should seek to the selected personal playback position', () => {
        enablePersonalSeek();

        render();

        const slider = getSlider();

        slider.value = '60000';
        slider.dispatchEvent(new Event('change'));

        expect(playerStateMock.seek).toHaveBeenCalledExactlyOnceWith(60000);
        expect(roomPlayerStateMock.seek).not.toHaveBeenCalled();
    });

    it('should not seek personal playback when seeking is disabled', () => {
        playerStateMock.currentTrack.set(track);

        render();

        const slider = getSlider();

        slider.value = '60000';
        slider.dispatchEvent(new Event('change'));

        expect(playerStateMock.seek).not.toHaveBeenCalled();
        expect(roomPlayerStateMock.seek).not.toHaveBeenCalled();
    });

    /* Room playback: Seek */

    it('should enable room seeking when controls are visible and room seeking is available', () => {
        roomPlayerStateMock.roomCurrentTrack.set(track);
        roomPlayerStateMock.canSeek.set(true);

        render(2, true, 1);

        expect(component.canSeek()).toBe(true);
        expect(getSlider().disabled).toBe(false);
    });

    it('should disable room seeking when the room player state does not allow it', () => {
        roomPlayerStateMock.roomCurrentTrack.set(track);
        roomPlayerStateMock.canSeek.set(false);

        render(2, true, 1);

        expect(component.canSeek()).toBe(false);
        expect(getSlider().disabled).toBe(true);
    });

    it('should disable room seeking when controls are hidden', () => {
        roomPlayerStateMock.roomCurrentTrack.set(track);
        roomPlayerStateMock.canSeek.set(true);

        render(2, false, 1);

        expect(component.canSeek()).toBe(false);
        expect(getSlider()).toBeNull();
    });

    it('should seek to the selected room playback position', () => {
        roomPlayerStateMock.roomCurrentTrack.set(track);
        roomPlayerStateMock.canSeek.set(true);

        render(2, true, 1);

        const slider = getSlider();

        slider.value = '75000';
        slider.dispatchEvent(new Event('change'));

        expect(roomPlayerStateMock.seek).toHaveBeenCalledExactlyOnceWith(75000);
        expect(playerStateMock.seek).not.toHaveBeenCalled();
    });

    it('should not seek room playback when seeking is disabled', () => {
        roomPlayerStateMock.roomCurrentTrack.set(track);
        roomPlayerStateMock.canSeek.set(false);

        render(2, true, 1);

        const slider = getSlider();

        slider.value = '75000';
        slider.dispatchEvent(new Event('change'));

        expect(roomPlayerStateMock.seek).not.toHaveBeenCalled();
        expect(playerStateMock.seek).not.toHaveBeenCalled();
    });

    /* Duration formatting */

    it.each([
        { milliseconds: 0, expected: '0:00' },
        { milliseconds: 999, expected: '0:00' },
        { milliseconds: 5000, expected: '0:05' },
        { milliseconds: 59000, expected: '0:59' },
        { milliseconds: 60000, expected: '1:00' },
        { milliseconds: 65000, expected: '1:05' },
        { milliseconds: 65999, expected: '1:05' },
        { milliseconds: 210000, expected: '3:30' },
        { milliseconds: 3600000, expected: '60:00' }
    ])('should format $milliseconds milliseconds as $expected', ({ milliseconds, expected }) => {
        expect(component.formatDuration(milliseconds)).toBe(expected);
    });
});
import { Component, input, output, forwardRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By, SafeUrl } from '@angular/platform-browser';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatRadioButton } from '@angular/material/radio';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';

import { Overview } from '../../../app/pages/rooms/room-overview/overview';
import { PlayerComponent } from '../../../app/components/player-component/player-component';
import { SearchComponent } from '../../../app/components/search-component/search-component';
import { TrackCard } from '../../../app/components/cards/track-card/track-card';
import { QRCodeComponent } from 'angularx-qrcode';

import { RoomService } from '../../../app/services/room.services';
import { SpotifyPlaybackService } from '../../../app/services/spotify-playback.service';
import { RoomPlayerStateService } from '../../../app/services/room-player-state.services';

import { Room } from '../../../app/model/room.model';
import { Track } from '../../../app/model/track.model';

// Child component stubs

@Component({
    selector: 'app-player-component',
    standalone: true,
    template: '<p>Room player</p>',
    providers: [{
        provide: PlayerComponent,
        useExisting: forwardRef(() => PlayerComponentStub)
    }]
})
class PlayerComponentStub {
    mode = input<number>(1);
    roomId = input<number>();
    showControls = input<boolean>(true);
    queueChanged = output<void>();

    loadRoomCurrentTrack = vi.fn();
    refreshRoomControls = vi.fn();
}

@Component({
    selector: 'app-search-component',
    standalone: true,
    template: '<p>Search music</p>'
})
class SearchComponentStub {
    trackSelected = output<Track>();
    trackMode = input<number>(3);
}

@Component({
    selector: 'app-track-card',
    standalone: true,
    template: '<p>{{ track().name }}</p>'
})
class TrackCardStub {
    track = input.required<Track>();
    mode = input<number>(1);
}

@Component({
    selector: 'qrcode',
    standalone: true,
    template: ''
})
class QRCodeStub {
    qrdata = input<string>('');
    width = input<number>(0);
    colorDark = input<string>('');
    errorCorrectionLevel = input<string>('M');
    qrCodeURL = output<SafeUrl>();
}

describe('Overview (room-overview page)', () => {
    let fixture: ComponentFixture<Overview>;
    let component: Overview;

    // Test tracks
    const track: Track = {
        id: 11,
        name: 'Test track',
        number: 1,
        explicit: false,
        album: {
            id: 2,
            name: 'Test album',
            totalTracks: 5,
            releaseDate: '2026-01-01',
            artists: [{
                id: 3,
                name: 'Test artist',
                smallImage: 'artist.jpg'
            }],
            smallImage: 'album.jpg'
        }
    };

    const secondTrack: Track = {
        ...track,
        id: 12,
        name: 'Second track'
    };

    // Test room
    const room: Room = {
        id: 7,
        code: 'ABC123',
        role: 'HOST',
        hostName: 'Test host',
        numberOfParticipants: 3,
        createdAt: '2026-01-01',
        defaultPlaylist: {
            id: 1,
            name: 'Default test playlist',
            description: 'Description',
            creationDate: '2026-01-01',
            size: 2,
            image: 'playlist.jpg',
            tracks: []
        }
    };

    const guestRoom: Room = {
        ...room,
        role: 'PARTICIPANT'
    };

    // ActivatedRouteMock
    const routeMock = {
        snapshot: {
            paramMap: convertToParamMap({ code: 'ABC123' })
        }
    };

    // RouterMock
    const routerMock = {
        navigate: vi.fn()
    };

    // MatSnackBarMock
    const snackMock = {
        open: vi.fn()
    };

    // RoomServiceMock
    const serviceMock = {
        getRoom: vi.fn(),
        getRoomQueue: vi.fn(),
        addTrackAsHost: vi.fn(),
        addTrackAsParticipant: vi.fn(),
        leaveRoom: vi.fn(),
        closeRoom: vi.fn()
    };

    // SpotifyPlaybackServiceMock
    const spotifyPlaybackMock = {
        enterRoom: vi.fn(),
        exitRoom: vi.fn()
    };

    // RoomPlayerStateServiceMock
    const roomPlayerStateMock = {
        reset: vi.fn()
    };

    beforeEach(async () => {
        vi.clearAllMocks();

        routeMock.snapshot.paramMap = convertToParamMap({ code: 'ABC123' });

        serviceMock.getRoom.mockReturnValue(of(room));
        serviceMock.getRoomQueue.mockReturnValue(of([track]));
        serviceMock.addTrackAsHost.mockReturnValue(of(undefined));
        serviceMock.addTrackAsParticipant.mockReturnValue(of(undefined));
        serviceMock.leaveRoom.mockReturnValue(of(undefined));
        serviceMock.closeRoom.mockReturnValue(of(undefined));

        spotifyPlaybackMock.enterRoom.mockResolvedValue(undefined);
        spotifyPlaybackMock.exitRoom.mockResolvedValue(undefined);

        await TestBed.configureTestingModule({
            imports: [Overview],
            providers: [
                provideNoopAnimations(),
                {
                    provide: ActivatedRoute,
                    useValue: routeMock
                },
                {
                    provide: Router,
                    useValue: routerMock
                },
                {
                    provide: RoomService,
                    useValue: serviceMock
                },
                {
                    provide: MatSnackBar,
                    useValue: snackMock
                },
                {
                    provide: SpotifyPlaybackService,
                    useValue: spotifyPlaybackMock
                },
                {
                    provide: RoomPlayerStateService,
                    useValue: roomPlayerStateMock
                }
            ]
        }).overrideComponent(Overview, {
            remove: {
                imports: [QRCodeComponent, PlayerComponent, SearchComponent, TrackCard]
            },
            add: {
                imports: [QRCodeStub, PlayerComponentStub, SearchComponentStub, TrackCardStub]
            }
        }).compileComponents();

        fixture = TestBed.createComponent(Overview);
        component = fixture.componentInstance;

        fixture.detectChanges();

        await Promise.resolve();
        await fixture.whenStable();

        fixture.detectChanges();
    });

    // Test helpers

    function player(): PlayerComponentStub | undefined {
        return fixture.debugElement.query(By.directive(PlayerComponentStub))?.componentInstance as PlayerComponentStub | undefined;
    }

    function setGuest(): void {
        component.room.set(guestRoom);
        fixture.detectChanges();
    }

    function recreateComponent(): void {
        fixture.destroy();

        vi.clearAllMocks();

        fixture = TestBed.createComponent(Overview);
        component = fixture.componentInstance;
    }

    /* Room initialization */

    it('should load the room from the route and then fetch its queue', () => {
        expect(serviceMock.getRoom).toHaveBeenCalledExactlyOnceWith('ABC123');
        expect(spotifyPlaybackMock.enterRoom).toHaveBeenCalledExactlyOnceWith(7, 'HOST');
        expect(serviceMock.getRoomQueue).toHaveBeenCalledExactlyOnceWith(7);
        expect(component.room()).toEqual(room);
        expect(component.queue()).toEqual([track]);
    });

    it('should enter the Spotify room context as host', () => {
        expect(spotifyPlaybackMock.enterRoom).toHaveBeenCalledExactlyOnceWith(room.id, 'HOST');
    });

    it('should enter the Spotify room context as participant', async () => {
        serviceMock.getRoom.mockReturnValue(of(guestRoom));

        recreateComponent();

        fixture.detectChanges();

        await Promise.resolve();
        await fixture.whenStable();

        fixture.detectChanges();

        expect(spotifyPlaybackMock.enterRoom).toHaveBeenCalledExactlyOnceWith(guestRoom.id, 'PARTICIPANT');
        expect(component.room()).toEqual(guestRoom);
        expect(component.queue()).toEqual([track]);
        expect(player()?.showControls()).toBe(false);
    });

    it('should enter the Spotify room context before loading the queue', () => {
        expect(serviceMock.getRoom.mock.invocationCallOrder[0]).toBeLessThan(spotifyPlaybackMock.enterRoom.mock.invocationCallOrder[0]);
        expect(spotifyPlaybackMock.enterRoom.mock.invocationCallOrder[0]).toBeLessThan(serviceMock.getRoomQueue.mock.invocationCallOrder[0]);
    });

    it('should wait for the room response before entering the Spotify room context', async () => {
        const response = new Subject<Room>();

        serviceMock.getRoom.mockReturnValue(response.asObservable());

        recreateComponent();

        fixture.detectChanges();

        expect(serviceMock.getRoom).toHaveBeenCalledExactlyOnceWith('ABC123');
        expect(spotifyPlaybackMock.enterRoom).not.toHaveBeenCalled();
        expect(serviceMock.getRoomQueue).not.toHaveBeenCalled();
        expect(component.room()).toBeUndefined();

        response.next(room);
        response.complete();

        await Promise.resolve();

        fixture.detectChanges();

        expect(spotifyPlaybackMock.enterRoom).toHaveBeenCalledExactlyOnceWith(7, 'HOST');
        expect(serviceMock.getRoomQueue).toHaveBeenCalledExactlyOnceWith(7);
        expect(component.room()).toEqual(room);
    });

    it('should wait for the Spotify room context before displaying the room and loading its queue', async () => {
        let resolveEnterRoom!: () => void;

        const pendingEnterRoom = new Promise<void>(resolve => {
            resolveEnterRoom = resolve;
        });

        spotifyPlaybackMock.enterRoom.mockReturnValue(pendingEnterRoom);

        recreateComponent();

        fixture.detectChanges();

        expect(spotifyPlaybackMock.enterRoom).toHaveBeenCalledExactlyOnceWith(7, 'HOST');
        expect(component.room()).toBeUndefined();
        expect(serviceMock.getRoomQueue).not.toHaveBeenCalled();
        expect(fixture.nativeElement.querySelector('.room-header')).toBeNull();
        expect(fixture.nativeElement.querySelector('app-player-component')).toBeNull();

        resolveEnterRoom();

        await Promise.resolve();

        fixture.detectChanges();

        expect(component.room()).toEqual(room);
        expect(serviceMock.getRoomQueue).toHaveBeenCalledExactlyOnceWith(7);
        expect(fixture.nativeElement.querySelector('.room-header')).not.toBeNull();
        expect(fixture.nativeElement.querySelector('app-player-component')).not.toBeNull();
    });

    it('should not fetch a room when the route has no code', () => {
        routeMock.snapshot.paramMap = convertToParamMap({});

        recreateComponent();

        fixture.detectChanges();

        expect(serviceMock.getRoom).not.toHaveBeenCalled();
        expect(spotifyPlaybackMock.enterRoom).not.toHaveBeenCalled();
        expect(serviceMock.getRoomQueue).not.toHaveBeenCalled();
        expect(component.room()).toBeUndefined();
    });

    it('should report a room-loading error', () => {
        const error = new Error('Room unavailable');
        const spy = vi.spyOn(console, 'error').mockImplementation(() => {});

        try {
            serviceMock.getRoom.mockReturnValue(throwError(() => error));

            recreateComponent();

            fixture.detectChanges();

            expect(spy).toHaveBeenCalledWith(error);
            expect(component.room()).toBeUndefined();
            expect(spotifyPlaybackMock.enterRoom).not.toHaveBeenCalled();
            expect(serviceMock.getRoomQueue).not.toHaveBeenCalled();
        } finally {
            spy.mockRestore();
        }
    });

    /* Room display */

    it('should render host header and the participant count', () => {
        const element: HTMLElement = fixture.nativeElement;

        expect(element.querySelector('.room-header h2')?.textContent).toContain('Room ABC123');
        expect(element.querySelector('.room-header')?.textContent).toContain('You');
        expect(element.querySelector('.room-header')?.textContent).toContain('3');
        expect(element.querySelector('.red-btn')?.textContent).toContain('Close Room');
    });

    it('should render participant header with host name and Leave Room', () => {
        setGuest();

        const element: HTMLElement = fixture.nativeElement;

        expect(element.querySelector('.room-header')?.textContent).toContain('Test host');
        expect(element.querySelector('.red-btn')?.textContent).toContain('Leave Room');
        expect(element.querySelector('.room-sidebar')).toBeNull();
    });

    it('should hide all room markup when no room is available', () => {
        component.room.set(undefined);

        fixture.detectChanges();

        expect(fixture.nativeElement.querySelector('.room-header')).toBeNull();
        expect(fixture.nativeElement.querySelector('app-player-component')).toBeNull();
        expect(fixture.nativeElement.querySelector('app-search-component')).toBeNull();
    });

    /* Host sidebar */

    it('should render host-only sidebar and default playlist information', () => {
        const element: HTMLElement = fixture.nativeElement;

        expect(element.querySelector('.room-sidebar')).not.toBeNull();
        expect(element.querySelector('.room-code')?.textContent).toContain('ABC123');
        expect(element.querySelector('.default-playlist')?.textContent).toContain('Default test playlist');
        expect(element.querySelector('.default-playlist')?.textContent).toContain('2 songs');
        expect(element.querySelector('.playlist-image')?.getAttribute('src')).toBe('playlist.jpg');
    });

    it('should display the fallback image when default playlist image URL is empty', () => {
        component.room.set({
            ...room,
            defaultPlaylist: {
                ...room.defaultPlaylist,
                image: ''
            }
        });

        fixture.detectChanges();

        expect(fixture.nativeElement.querySelector('.playlist-image')?.getAttribute('src')).toBe('/image_not_found.png');
    });

    /* QR code */

    it('should configure the QR code and its download name', () => {
        const qr = fixture.debugElement.query(By.directive(QRCodeStub)).componentInstance as QRCodeStub;

        expect(qr.qrdata()).toBe('http://localhost:4200/rooms/ABC123');
        expect(qr.width()).toBe(170);
        expect(qr.colorDark()).toBe('#48217A');
        expect(qr.errorCorrectionLevel()).toBe('M');
        expect(fixture.nativeElement.querySelector('.qr-actions a')?.getAttribute('download')).toBe('room-ABC123.png');
    });

    it('should update the QR download link from its child output', () => {
        const qr = fixture.debugElement.query(By.directive(QRCodeStub)).componentInstance as QRCodeStub;

        qr.qrCodeURL.emit('data:image/png;base64,dGVzdA==');

        fixture.detectChanges();

        expect(component.qrDownloadUrl()).toBe('data:image/png;base64,dGVzdA==');
        expect(fixture.nativeElement.querySelector('.qr-actions a')?.getAttribute('href')).toBe('data:image/png;base64,dGVzdA==');
    });

    it('should copy the room code and display a snackbar', async () => {
        const writeText = vi.fn().mockResolvedValue(undefined);
        const previous = Object.getOwnPropertyDescriptor(navigator, 'clipboard');

        Object.defineProperty(navigator, 'clipboard', {
            configurable: true,
            value: { writeText }
        });

        try {
            const button: HTMLButtonElement = fixture.nativeElement.querySelector('.copy-btn');

            button.click();

            await vi.waitFor(() => {
                expect(writeText).toHaveBeenCalledWith('ABC123');
                expect(snackMock.open).toHaveBeenCalledWith('Room code copied to clipboard', 'Close', {
                    duration: 3000,
                    horizontalPosition: 'center',
                    verticalPosition: 'bottom'
                });
            });
        } finally {
            if (previous) {
                Object.defineProperty(navigator, 'clipboard', previous);
            } else {
                Reflect.deleteProperty(navigator, 'clipboard');
            }
        }
    });

    /* Player component */

    it('should pass host inputs to the player component', () => {
        expect(player()?.mode()).toBe(2);
        expect(player()?.roomId()).toBe(7);
        expect(player()?.showControls()).toBe(true);
    });

    it('should hide host-only controls and disable player controls for a participant', () => {
        setGuest();

        expect(fixture.nativeElement.querySelector('qrcode')).toBeNull();
        expect(fixture.nativeElement.querySelector('.default-playlist')).toBeNull();
        expect(fixture.nativeElement.querySelector('.add-mode-container')).toBeNull();
        expect(player()?.showControls()).toBe(false);
        expect(player()?.roomId()).toBe(7);
        expect(player()?.mode()).toBe(2);
    });

    it('should refresh the queue when the player emits queueChanged', () => {
        vi.clearAllMocks();

        player()?.queueChanged.emit();

        expect(serviceMock.getRoomQueue).toHaveBeenCalledExactlyOnceWith(7);
    });

    it('should refresh room information when the refresh button is clicked', () => {
        vi.clearAllMocks();

        const button: HTMLButtonElement = fixture.nativeElement.querySelector('.queue-header button');

        button.click();

        expect(serviceMock.getRoomQueue).toHaveBeenCalledExactlyOnceWith(7);
        expect(player()?.loadRoomCurrentTrack).toHaveBeenCalledTimes(1);
        expect(player()?.refreshRoomControls).toHaveBeenCalledTimes(1);
    });

    it('should not reinitialize the Spotify room context when refreshing the room', () => {
        vi.clearAllMocks();

        component.refreshRoom();

        expect(spotifyPlaybackMock.enterRoom).not.toHaveBeenCalled();
        expect(spotifyPlaybackMock.exitRoom).not.toHaveBeenCalled();
        expect(roomPlayerStateMock.reset).not.toHaveBeenCalled();

        expect(serviceMock.getRoomQueue).toHaveBeenCalledExactlyOnceWith(7);
    });

    /* Queue display */

    it('should apply different queue panel heights depending on role', () => {
        const queuePanel = (): HTMLElement => fixture.nativeElement.querySelector('.queue-header').parentElement;

        expect(queuePanel().style.maxHeight).toBe('437px');

        setGuest();

        expect(queuePanel().style.maxHeight).toBe('371px');
    });

    it('should render queued tracks as mode 2 cards', () => {
        const card = fixture.debugElement.query(By.directive(TrackCardStub)).componentInstance as TrackCardStub;

        expect(card.track()).toEqual(track);
        expect(card.mode()).toBe(2);
        expect(fixture.nativeElement.querySelector('#tab-name')?.textContent).toContain('1 songs');
    });

    it('should render multiple queued tracks and the correct count', () => {
        component.queue.set([track, secondTrack]);

        fixture.detectChanges();

        const cards: NodeListOf<HTMLElement> = fixture.nativeElement.querySelectorAll('app-track-card');

        expect(cards.length).toBe(2);
        expect(cards[0].textContent).toContain('Test track');
        expect(cards[1].textContent).toContain('Second track');
        expect(fixture.nativeElement.querySelector('#tab-name')?.textContent).toContain('2 songs');
    });

    it('should render the empty queue state', () => {
        component.queue.set([]);

        fixture.detectChanges();

        const element: HTMLElement = fixture.nativeElement;

        expect(element.querySelector('.empty-queue')?.textContent).toContain('Empty queue!');
        expect(element.querySelector('.empty-queue')?.textContent).toContain('Default playlist playing');
        expect(element.querySelector('app-track-card')).toBeNull();
        expect(element.querySelector('#tab-name')?.textContent).toContain('0 songs');
    });

    it('should not fetch queue data if the room is absent', () => {
        component.room.set(undefined);

        vi.clearAllMocks();

        component.loadQueue();

        expect(serviceMock.getRoomQueue).not.toHaveBeenCalled();
    });

    it('should report errors from loading the queue', () => {
        const error = new Error('Queue unavailable');
        const spy = vi.spyOn(console, 'error').mockImplementation(() => {});

        try {
            serviceMock.getRoomQueue.mockReturnValue(throwError(() => error));

            component.loadQueue();

            expect(spy).toHaveBeenCalledWith(error);
            expect(component.queue()).toEqual([track]);
        } finally {
            spy.mockRestore();
        }
    });

    it('should load the newly returned queue contents', () => {
        serviceMock.getRoomQueue.mockReturnValue(of([secondTrack]));

        component.loadQueue();

        fixture.detectChanges();

        expect(component.queue()).toEqual([secondTrack]);
        expect(fixture.nativeElement.querySelector('app-track-card')?.textContent).toContain('Second track');
    });

    /* Track addition mode */

    it('should render add-mode radios only for the host', () => {
        expect(fixture.nativeElement.querySelector('.add-mode-container')?.textContent).toContain('As host');
        expect(fixture.nativeElement.querySelector('.add-mode-container')?.textContent).toContain('As participant');
        expect(component.addMode()).toBe('HOST');

        setGuest();

        expect(fixture.nativeElement.querySelector('.add-mode-container')).toBeNull();
    });

    it('should update add mode using the radio button in the template', () => {
        const radios = fixture.debugElement.queryAll(By.directive(MatRadioButton));

        expect(radios.length).toBe(2);

        const input: HTMLInputElement = radios[1].nativeElement.querySelector('input');

        input.click();

        fixture.detectChanges();

        expect(component.addMode()).toBe('PARTICIPANT');
    });

    /* Search component */

    it.each(['HOST', 'PARTICIPANT'])('should configure the search component in track mode 5 for role %s', (role) => {
        if (role === 'PARTICIPANT') {
            setGuest();
        }

        const search = fixture.debugElement.query(By.directive(SearchComponentStub)).componentInstance as SearchComponentStub;

        expect(search.trackMode()).toBe(5);
    });

    it('should add the selected track emitted by SearchComponent', () => {
        const search = fixture.debugElement.query(By.directive(SearchComponentStub)).componentInstance as SearchComponentStub;

        search.trackSelected.emit(track);

        expect(serviceMock.addTrackAsHost).toHaveBeenCalledExactlyOnceWith(7, track);
    });

    /* Add tracks */

    it('should add a track as host and reload the queue', () => {
        vi.clearAllMocks();

        component.addTrackToQueue(track);

        expect(serviceMock.addTrackAsHost).toHaveBeenCalledExactlyOnceWith(7, track);
        expect(serviceMock.addTrackAsParticipant).not.toHaveBeenCalled();
        expect(serviceMock.getRoomQueue).toHaveBeenCalledExactlyOnceWith(7);
        expect(player()?.refreshRoomControls).toHaveBeenCalledTimes(1);
    });

    it('should add a track as participant when the host selects that mode', () => {
        component.addMode.set('PARTICIPANT');

        component.addTrackToQueue(track);

        expect(serviceMock.addTrackAsParticipant).toHaveBeenCalledExactlyOnceWith(7, track);
        expect(serviceMock.addTrackAsHost).not.toHaveBeenCalled();
        expect(player()?.refreshRoomControls).toHaveBeenCalledTimes(1);
    });

    it('should add a track as participant for a participant room', () => {
        setGuest();

        component.addTrackToQueue(track);

        expect(serviceMock.addTrackAsParticipant).toHaveBeenCalledExactlyOnceWith(7, track);
        expect(serviceMock.addTrackAsHost).not.toHaveBeenCalled();
    });

    it('should not allow a participant to add tracks as host even if the add mode is HOST', () => {
        setGuest();

        component.addMode.set('HOST');

        component.addTrackToQueue(track);

        expect(serviceMock.addTrackAsParticipant).toHaveBeenCalledExactlyOnceWith(7, track);
        expect(serviceMock.addTrackAsHost).not.toHaveBeenCalled();
    });

    it('should not add a track without a room', () => {
        component.room.set(undefined);

        vi.clearAllMocks();

        component.addTrackToQueue(track);

        expect(serviceMock.addTrackAsHost).not.toHaveBeenCalled();
        expect(serviceMock.addTrackAsParticipant).not.toHaveBeenCalled();
        expect(serviceMock.getRoomQueue).not.toHaveBeenCalled();
    });

    it('should not refresh the queue until the add-track request completes', () => {
        const response = new Subject<void>();

        serviceMock.addTrackAsHost.mockReturnValue(response.asObservable());

        vi.clearAllMocks();

        component.addTrackToQueue(track);

        expect(serviceMock.getRoomQueue).not.toHaveBeenCalled();
        expect(player()?.refreshRoomControls).not.toHaveBeenCalled();

        response.next();
        response.complete();

        expect(serviceMock.getRoomQueue).toHaveBeenCalledExactlyOnceWith(7);
        expect(player()?.refreshRoomControls).toHaveBeenCalledTimes(1);
    });

    it('should log add-track errors without refreshing the queue', () => {
        const error = new Error('Adding failed');
        const spy = vi.spyOn(console, 'error').mockImplementation(() => {});

        try {
            serviceMock.addTrackAsHost.mockReturnValue(throwError(() => error));

            vi.clearAllMocks();

            component.addTrackToQueue(track);

            expect(spy).toHaveBeenCalledWith(error);
            expect(serviceMock.getRoomQueue).not.toHaveBeenCalled();
            expect(player()?.refreshRoomControls).not.toHaveBeenCalled();
        } finally {
            spy.mockRestore();
        }
    });

    /* Close room */

    it('should close the room from the host button and navigate', async () => {
        const button: HTMLButtonElement = fixture.nativeElement.querySelector('.red-btn');

        button.click();

        await Promise.resolve();

        expect(serviceMock.closeRoom).toHaveBeenCalledExactlyOnceWith('ABC123');
        expect(serviceMock.leaveRoom).not.toHaveBeenCalled();
        expect(roomPlayerStateMock.reset).toHaveBeenCalledTimes(1);
        expect(spotifyPlaybackMock.exitRoom).toHaveBeenCalledTimes(1);
        expect(routerMock.navigate).toHaveBeenCalledExactlyOnceWith(['/rooms']);
    });

    it('should reset the room player state before exiting the Spotify room context when closing', async () => {
        component.closeRoom();

        await Promise.resolve();

        expect(roomPlayerStateMock.reset).toHaveBeenCalledTimes(1);
        expect(spotifyPlaybackMock.exitRoom).toHaveBeenCalledTimes(1);

        expect(roomPlayerStateMock.reset.mock.invocationCallOrder[0]).toBeLessThan(spotifyPlaybackMock.exitRoom.mock.invocationCallOrder[0]);
        expect(spotifyPlaybackMock.exitRoom.mock.invocationCallOrder[0]).toBeLessThan(routerMock.navigate.mock.invocationCallOrder[0]);
    });

    it('should wait for a successful close response before resetting the player and navigating', async () => {
        const response = new Subject<void>();

        serviceMock.closeRoom.mockReturnValue(response.asObservable());

        component.closeRoom();

        expect(serviceMock.closeRoom).toHaveBeenCalledExactlyOnceWith('ABC123');
        expect(roomPlayerStateMock.reset).not.toHaveBeenCalled();
        expect(spotifyPlaybackMock.exitRoom).not.toHaveBeenCalled();
        expect(routerMock.navigate).not.toHaveBeenCalled();

        response.next();
        response.complete();

        await Promise.resolve();

        expect(roomPlayerStateMock.reset).toHaveBeenCalledTimes(1);
        expect(spotifyPlaybackMock.exitRoom).toHaveBeenCalledTimes(1);
        expect(routerMock.navigate).toHaveBeenCalledExactlyOnceWith(['/rooms']);
    });

    it('should wait for Spotify room exit before navigating after closing the room', async () => {
        let resolveExitRoom!: () => void;

        const pendingExitRoom = new Promise<void>(resolve => {
            resolveExitRoom = resolve;
        });

        spotifyPlaybackMock.exitRoom.mockReturnValue(pendingExitRoom);

        component.closeRoom();

        expect(serviceMock.closeRoom).toHaveBeenCalledExactlyOnceWith('ABC123');
        expect(roomPlayerStateMock.reset).toHaveBeenCalledTimes(1);
        expect(spotifyPlaybackMock.exitRoom).toHaveBeenCalledTimes(1);
        expect(routerMock.navigate).not.toHaveBeenCalled();

        resolveExitRoom();

        await Promise.resolve();

        expect(routerMock.navigate).toHaveBeenCalledExactlyOnceWith(['/rooms']);
    });

    it('should not reset the player or navigate if closing the room fails', () => {
        const error = new Error('Closing failed');
        const spy = vi.spyOn(console, 'error').mockImplementation(() => {});

        try {
            serviceMock.closeRoom.mockReturnValue(throwError(() => error));

            component.closeRoom();

            expect(spy).toHaveBeenCalledWith(error);
            expect(roomPlayerStateMock.reset).not.toHaveBeenCalled();
            expect(spotifyPlaybackMock.exitRoom).not.toHaveBeenCalled();
            expect(routerMock.navigate).not.toHaveBeenCalled();
            expect(component.room()).toEqual(room);
        } finally {
            spy.mockRestore();
        }
    });

    /* Leave room */

    it('should leave the room from the participant button and navigate', async () => {
        setGuest();

        const button: HTMLButtonElement = fixture.nativeElement.querySelector('.red-btn');

        button.click();

        await Promise.resolve();

        expect(serviceMock.leaveRoom).toHaveBeenCalledExactlyOnceWith('ABC123');
        expect(serviceMock.closeRoom).not.toHaveBeenCalled();
        expect(roomPlayerStateMock.reset).toHaveBeenCalledTimes(1);
        expect(spotifyPlaybackMock.exitRoom).toHaveBeenCalledTimes(1);
        expect(routerMock.navigate).toHaveBeenCalledExactlyOnceWith(['/rooms']);
    });

    it('should reset the room player state before exiting the Spotify room context when leaving', async () => {
        setGuest();

        component.leaveRoom();

        await Promise.resolve();

        expect(roomPlayerStateMock.reset).toHaveBeenCalledTimes(1);
        expect(spotifyPlaybackMock.exitRoom).toHaveBeenCalledTimes(1);

        expect(roomPlayerStateMock.reset.mock.invocationCallOrder[0]).toBeLessThan(spotifyPlaybackMock.exitRoom.mock.invocationCallOrder[0]);
        expect(spotifyPlaybackMock.exitRoom.mock.invocationCallOrder[0]).toBeLessThan(routerMock.navigate.mock.invocationCallOrder[0]);
    });

    it('should wait for a successful leave response before resetting the player and navigating', async () => {
        const response = new Subject<void>();

        serviceMock.leaveRoom.mockReturnValue(response.asObservable());

        setGuest();

        component.leaveRoom();

        expect(serviceMock.leaveRoom).toHaveBeenCalledExactlyOnceWith('ABC123');
        expect(roomPlayerStateMock.reset).not.toHaveBeenCalled();
        expect(spotifyPlaybackMock.exitRoom).not.toHaveBeenCalled();
        expect(routerMock.navigate).not.toHaveBeenCalled();

        response.next();
        response.complete();

        await Promise.resolve();

        expect(roomPlayerStateMock.reset).toHaveBeenCalledTimes(1);
        expect(spotifyPlaybackMock.exitRoom).toHaveBeenCalledTimes(1);
        expect(routerMock.navigate).toHaveBeenCalledExactlyOnceWith(['/rooms']);
    });

    it('should wait for Spotify room exit before navigating after leaving the room', async () => {
        let resolveExitRoom!: () => void;

        const pendingExitRoom = new Promise<void>(resolve => {
            resolveExitRoom = resolve;
        });

        spotifyPlaybackMock.exitRoom.mockReturnValue(pendingExitRoom);

        setGuest();

        component.leaveRoom();

        expect(serviceMock.leaveRoom).toHaveBeenCalledExactlyOnceWith('ABC123');
        expect(roomPlayerStateMock.reset).toHaveBeenCalledTimes(1);
        expect(spotifyPlaybackMock.exitRoom).toHaveBeenCalledTimes(1);
        expect(routerMock.navigate).not.toHaveBeenCalled();

        resolveExitRoom();

        await Promise.resolve();

        expect(routerMock.navigate).toHaveBeenCalledExactlyOnceWith(['/rooms']);
    });

    it('should not reset the player or navigate if leaving the room fails', () => {
        const error = new Error('Leaving failed');
        const spy = vi.spyOn(console, 'error').mockImplementation(() => {});

        try {
            serviceMock.leaveRoom.mockReturnValue(throwError(() => error));

            setGuest();

            component.leaveRoom();

            expect(spy).toHaveBeenCalledWith(error);
            expect(roomPlayerStateMock.reset).not.toHaveBeenCalled();
            expect(spotifyPlaybackMock.exitRoom).not.toHaveBeenCalled();
            expect(routerMock.navigate).not.toHaveBeenCalled();
            expect(component.room()).toEqual(guestRoom);
        } finally {
            spy.mockRestore();
        }
    });

    /* Room exit restrictions */

    it('should not close or leave when there is no room', () => {
        component.room.set(undefined);

        vi.clearAllMocks();

        component.closeRoom();
        component.leaveRoom();

        expect(serviceMock.closeRoom).not.toHaveBeenCalled();
        expect(serviceMock.leaveRoom).not.toHaveBeenCalled();
        expect(roomPlayerStateMock.reset).not.toHaveBeenCalled();
        expect(spotifyPlaybackMock.exitRoom).not.toHaveBeenCalled();
        expect(routerMock.navigate).not.toHaveBeenCalled();
    });

    it('should not exit the Spotify room context when the overview component is destroyed', () => {
        fixture.destroy();

        expect(roomPlayerStateMock.reset).not.toHaveBeenCalled();
        expect(spotifyPlaybackMock.exitRoom).not.toHaveBeenCalled();
        expect(serviceMock.closeRoom).not.toHaveBeenCalled();
        expect(serviceMock.leaveRoom).not.toHaveBeenCalled();
    });
});
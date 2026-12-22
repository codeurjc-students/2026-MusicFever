import { Component, input, output, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatDialog } from '@angular/material/dialog';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';

import { Rooms } from '../../../app/pages/rooms/room-lobby/rooms';
import { PlaylistSelector } from '../../../app/components/playlist-selector/playlist-selector';
import { RestrictedAccess } from '../../../app/components/restricted-access/restricted-access';
import { SpotifyWarningDialog } from '../../../app/components/dialogs/spotify-warning-dialog/spotify-warning-dialog';

import { Playlist } from '../../../app/model/playlist.model';
import { ActiveUser } from '../../../app/model/user.model';

import { AuthService } from '../../../app/services/auth.services';
import { RoomService } from '../../../app/services/room.services';
import { SpotifyConnectionStatus, SpotifyService } from '../../../app/services/spotify.services';

// Child component stubs

@Component({
    selector: 'app-playlist-selector',
    standalone: true,
    template: `
        <button (click)="playlistSelected.emit(testPlaylist)">
            Select playlist
        </button>
    `
})
class PlaylistSelectorStub {
    mode = input<number>(1);
    playlistSelected = output<Playlist>();
    testPlaylist!: Playlist;
}

@Component({
    selector: 'app-restricted-access',
    standalone: true,
    template: '<p>Unlock this feature</p>'
})
class RestrictedAccessStub {}

describe('Rooms', () => {
    let fixture: ComponentFixture<Rooms>;
    let component: Rooms;

    // Test playlist
    const playlist: Playlist = {
        id: 1,
        name: 'Test playlist',
        description: 'Test description',
        creationDate: '2026-01-01',
        size: 0,
        image: 'test-playlist.jpg',
        tracks: []
    };

    // Test authenticated user
    const activeUser: ActiveUser = {
        username: 'Test user',
        email: "Test Email",
        profilePicture: 'test-user.jpg',
        isAdmin: false
    };

    // RouterMock
    const routerMock = {
        navigate: vi.fn()
    };

    // ActivatedRouteMock
    const routeMock = {
        snapshot: {
            queryParamMap: convertToParamMap({})
        }
    };

    // AuthServiceMock
    const authServiceMock = {
        currentUser: signal<ActiveUser | null>(activeUser)
    };

    // RoomServiceMock
    const roomServiceMock = {
        joinRoom: vi.fn(),
        createRoom: vi.fn()
    };

    // MatSnackBarMock
    const snackBarMock = {
        open: vi.fn()
    };

    // SpotifyServiceMock
    const spotifyServiceMock = {
        getConnectionStatus: vi.fn()
    };

    // MatDialogMock
    const dialogMock = {
        open: vi.fn()
    };

    // MatDialogRefMock
    const dialogRefMock = {
        afterClosed: vi.fn()
    };

    beforeEach(async () => {
        vi.clearAllMocks();

        authServiceMock.currentUser.set(activeUser);
        routeMock.snapshot.queryParamMap = convertToParamMap({});

        roomServiceMock.joinRoom.mockReturnValue(of({}));
        roomServiceMock.createRoom.mockReturnValue(of({ code: 'ABC123' }));

        spotifyServiceMock.getConnectionStatus.mockReturnValue(of('CONNECTED'));

        dialogRefMock.afterClosed.mockReturnValue(of(true));
        dialogMock.open.mockReturnValue(dialogRefMock);

        await TestBed.configureTestingModule({
            imports: [Rooms],
            providers: [
                {
                    provide: Router,
                    useValue: routerMock
                },
                {
                    provide: ActivatedRoute,
                    useValue: routeMock
                },
                {
                    provide: AuthService,
                    useValue: authServiceMock
                },
                {
                    provide: RoomService,
                    useValue: roomServiceMock
                },
                {
                    provide: MatSnackBar,
                    useValue: snackBarMock
                },
                {
                    provide: SpotifyService,
                    useValue: spotifyServiceMock
                },
                {
                    provide: MatDialog,
                    useValue: dialogMock
                }
            ]
        }).overrideComponent(Rooms, {
            remove: {
                imports: [PlaylistSelector, RestrictedAccess]
            },
            add: {
                imports: [PlaylistSelectorStub, RestrictedAccessStub]
            }
        }).compileComponents();

        fixture = TestBed.createComponent(Rooms);
        component = fixture.componentInstance;

        fixture.detectChanges();
    });

    // Test helpers

    function selectPlaylist(): void {
        component.tabCreateRoom();
        component.onPlaylistSelected(playlist);
        fixture.detectChanges();
    }

    function getCreateButton(): HTMLButtonElement {
        return fixture.nativeElement.querySelector('.purple-btn');
    }

    /* General display */

    it('should display both room options initially', () => {
        const element = fixture.nativeElement;

        expect(component.selectedOption()).toBeNull();
        expect(element.querySelectorAll('.btn-room-selector').length).toBe(2);
        expect(element.textContent).toContain('Join Room');
        expect(element.textContent).toContain('Create Room');
        expect(element.querySelector('.room-selector')).toBeNull();
    });

    it('should open the join room section when clicked', () => {
        const button = fixture.nativeElement.querySelectorAll('.btn-room-selector')[0];

        button.click();
        fixture.detectChanges();

        const element = fixture.nativeElement;

        expect(component.selectedOption()).toBe('JOIN');
        expect(element.querySelector('.room-selector').textContent).toContain('Join Room');
        expect(element.querySelector('input[matInput]')).not.toBeNull();
        expect(element.querySelector('app-playlist-selector')).toBeNull();
    });

    it('should close the join room section when selected again', () => {
        component.tabJoinRoom();
        fixture.detectChanges();

        component.tabJoinRoom();
        fixture.detectChanges();

        expect(component.selectedOption()).toBeNull();
        expect(fixture.nativeElement.querySelectorAll('.btn-room-selector').length).toBe(2);
    });

    it('should open the create room section when clicked', () => {
        const button = fixture.nativeElement.querySelectorAll('.btn-room-selector')[1];

        button.click();
        fixture.detectChanges();

        const element = fixture.nativeElement;

        expect(component.selectedOption()).toBe('CREATE');
        expect(element.querySelector('app-playlist-selector')).not.toBeNull();
        expect(element.querySelector('app-restricted-access')).toBeNull();
    });

    it('should close the create room section when selected again', () => {
        component.tabCreateRoom();
        fixture.detectChanges();

        component.tabCreateRoom();
        fixture.detectChanges();

        expect(component.selectedOption()).toBeNull();
    });

    it('should switch between join and create room sections', () => {
        component.tabJoinRoom();
        fixture.detectChanges();

        expect(component.selectedOption()).toBe('JOIN');

        component.tabCreateRoom();
        fixture.detectChanges();

        expect(component.selectedOption()).toBe('CREATE');
        expect(fixture.nativeElement.querySelector('app-playlist-selector')).not.toBeNull();
        expect(fixture.nativeElement.querySelector('.anonymous-display')).toBeNull();
    });

    it('should initialize the join section when a room code is provided', () => {
        routeMock.snapshot.queryParamMap = convertToParamMap({ code: 'ABC123' });

        component.ngOnInit();
        fixture.detectChanges();

        expect(component.selectedOption()).toBe('JOIN');
        expect(component.roomCode.value).toBe('ABC123');

        const input: HTMLInputElement = fixture.nativeElement.querySelector('input[matInput]');

        expect(input.value).toBe('ABC123');
    });

    /* Join room */

    it('should disable joining when the room code is incomplete', () => {
        component.tabJoinRoom();
        component.roomCode.setValue('ABC');
        fixture.detectChanges();

        const button = fixture.nativeElement.querySelector('.purple-btn');

        expect(button.disabled).toBe(true);
    });

    it('should enable joining when the room code is valid', () => {
        component.tabJoinRoom();
        component.roomCode.setValue('ABC123');
        fixture.detectChanges();

        const button = fixture.nativeElement.querySelector('.purple-btn');

        expect(button.disabled).toBe(false);
    });

    it('should join a room and navigate to it', () => {
        component.tabJoinRoom();
        component.roomCode.setValue('ABC123');
        component.username.setValue('Test user');
        fixture.detectChanges();

        const button = fixture.nativeElement.querySelector('.purple-btn');

        button.click();

        expect(roomServiceMock.joinRoom).toHaveBeenCalledExactlyOnceWith('ABC123', 'Test user');
        expect(routerMock.navigate).toHaveBeenCalledWith(['/rooms', 'ABC123']);
        expect(spotifyServiceMock.getConnectionStatus).not.toHaveBeenCalled();
        expect(dialogMock.open).not.toHaveBeenCalled();
    });

    it('should allow joining without a username', () => {
        component.roomCode.setValue('ABC123');
        component.username.setValue('');

        component.joinRoom();

        expect(roomServiceMock.joinRoom).toHaveBeenCalledWith('ABC123', '');
        expect(routerMock.navigate).toHaveBeenCalledWith(['/rooms', 'ABC123']);
    });

    it('should display an error when the room code is invalid', () => {
        roomServiceMock.joinRoom.mockReturnValue(throwError(() => ({ status: 404 })));

        component.tabJoinRoom();
        component.roomCode.setValue('ABC123');
        fixture.detectChanges();

        fixture.nativeElement.querySelector('.purple-btn').click();
        fixture.detectChanges();

        expect(component.roomCode.hasError('invalidCode')).toBe(true);
        expect(component.roomCode.touched).toBe(true);
        expect(routerMock.navigate).not.toHaveBeenCalled();
    });

    it('should display an error when the username already exists', () => {
        roomServiceMock.joinRoom.mockReturnValue(throwError(() => ({ status: 409 })));

        component.roomCode.setValue('ABC123');
        component.username.setValue('ExistingUser');

        component.joinRoom();

        expect(component.username.hasError('userAlreadyExists')).toBe(true);
        expect(component.username.touched).toBe(true);
        expect(routerMock.navigate).not.toHaveBeenCalled();
    });

    it('should reject usernames starting with an underscore', () => {
        component.tabJoinRoom();
        component.username.setValue('_TestUser');
        component.roomCode.setValue('ABC123');
        fixture.detectChanges();

        expect(component.username.hasError('pattern')).toBe(true);

        const button = fixture.nativeElement.querySelector('.purple-btn');

        expect(button.disabled).toBe(true);
    });

    it('should accept usernames that do not start with an underscore', () => {
        component.username.setValue('Test_User');

        expect(component.username.valid).toBe(true);

        component.username.setValue('TestUser');

        expect(component.username.valid).toBe(true);
    });

    /* Authentication */

    it('should display the anonymous username field when unauthenticated', () => {
        authServiceMock.currentUser.set(null);
        component.tabJoinRoom();
        fixture.detectChanges();

        const element = fixture.nativeElement;

        expect(element.querySelector('.anonymous-display')).not.toBeNull();
        expect(element.querySelector('.anonymous-display').textContent).toContain('Insert Username');
        expect(element.querySelector('.login-link')).not.toBeNull();
    });

    it('should hide the username field when authenticated', () => {
        component.tabJoinRoom();
        fixture.detectChanges();

        expect(fixture.nativeElement.querySelector('.anonymous-display')).toBeNull();
    });

    it('should display restricted access when creating a room unauthenticated', () => {
        authServiceMock.currentUser.set(null);
        component.tabCreateRoom();
        fixture.detectChanges();

        const element = fixture.nativeElement;

        expect(element.querySelector('app-restricted-access').textContent).toContain('Unlock this feature');
        expect(element.querySelector('app-playlist-selector')).toBeNull();
        expect(element.querySelector('.purple-btn')).toBeNull();
    });

    it('should not create a room when unauthenticated even if a playlist is selected', () => {
        authServiceMock.currentUser.set(null);
        component.onPlaylistSelected(playlist);

        component.createRoom();

        expect(spotifyServiceMock.getConnectionStatus).not.toHaveBeenCalled();
        expect(dialogMock.open).not.toHaveBeenCalled();
        expect(roomServiceMock.createRoom).not.toHaveBeenCalled();
        expect(routerMock.navigate).not.toHaveBeenCalled();
        expect(component.creatingRoom()).toBe(false);
    });

    it('should navigate to login preserving the room code', () => {
        authServiceMock.currentUser.set(null);
        component.tabJoinRoom();
        component.roomCode.setValue('ABC123');
        fixture.detectChanges();

        const button = fixture.nativeElement.querySelector('.login-link');

        button.click();

        expect(routerMock.navigate).toHaveBeenCalledExactlyOnceWith(['/login'], {
            queryParams: {
                returnUrl: '/rooms?code=ABC123'
            }
        });
    });

    it('should navigate to login without a room code', () => {
        component.login();

        expect(routerMock.navigate).toHaveBeenCalledWith(['/login'], {
            queryParams: {
                returnUrl: '/rooms'
            }
        });
    });

    /* Create room */

    it('should disable room creation when no playlist is selected', () => {
        component.tabCreateRoom();
        fixture.detectChanges();

        expect(getCreateButton().disabled).toBe(true);
        expect(component.selectedPlaylist()).toBeNull();
    });

    it('should enable room creation when a playlist is selected', () => {
        selectPlaylist();

        expect(getCreateButton().disabled).toBe(false);
        expect(component.selectedPlaylist()).toEqual(playlist);
    });

    it('should receive the selected playlist from PlaylistSelector', () => {
        component.tabCreateRoom();
        fixture.detectChanges();

        const selector = fixture.debugElement.query(By.directive(PlaylistSelectorStub)).componentInstance as PlaylistSelectorStub;

        selector.playlistSelected.emit(playlist);
        fixture.detectChanges();

        expect(component.selectedPlaylist()).toEqual(playlist);
        expect(selector.mode()).toBe(2);
    });

    it('should create a room and navigate to it when Spotify is connected', () => {
        selectPlaylist();

        getCreateButton().click();

        expect(spotifyServiceMock.getConnectionStatus).toHaveBeenCalledTimes(1);
        expect(dialogMock.open).not.toHaveBeenCalled();
        expect(roomServiceMock.createRoom).toHaveBeenCalledExactlyOnceWith(playlist);
        expect(routerMock.navigate).toHaveBeenCalledExactlyOnceWith(['/rooms', 'ABC123']);
        expect(component.creatingRoom()).toBe(false);
    });

    it('should display a message when creating without a playlist', () => {
        component.createRoom();

        expect(snackBarMock.open).toHaveBeenCalledWith('Please select a playlist', 'OK', { duration: 3000 });
        expect(spotifyServiceMock.getConnectionStatus).not.toHaveBeenCalled();
        expect(dialogMock.open).not.toHaveBeenCalled();
        expect(roomServiceMock.createRoom).not.toHaveBeenCalled();
        expect(routerMock.navigate).not.toHaveBeenCalled();
        expect(component.creatingRoom()).toBe(false);
    });

    /* Spotify connection status */

    it('should check the Spotify connection before creating the room', () => {
        const response = new Subject<SpotifyConnectionStatus>();

        spotifyServiceMock.getConnectionStatus.mockReturnValue(response.asObservable());

        selectPlaylist();

        getCreateButton().click();

        expect(spotifyServiceMock.getConnectionStatus).toHaveBeenCalledTimes(1);
        expect(roomServiceMock.createRoom).not.toHaveBeenCalled();
        expect(dialogMock.open).not.toHaveBeenCalled();
        expect(component.creatingRoom()).toBe(true);

        response.next('CONNECTED');
        response.complete();

        expect(roomServiceMock.createRoom).toHaveBeenCalledExactlyOnceWith(playlist);
        expect(routerMock.navigate).toHaveBeenCalledExactlyOnceWith(['/rooms', 'ABC123']);
        expect(component.creatingRoom()).toBe(false);
    });

    it.each(['DISCONNECTED', 'RECONNECT_REQUIRED'] as SpotifyConnectionStatus[])('should open the Spotify warning dialog when the connection status is %s', (status) => {
        const response = new Subject<boolean>();

        spotifyServiceMock.getConnectionStatus.mockReturnValue(of(status));
        dialogRefMock.afterClosed.mockReturnValue(response.asObservable());

        selectPlaylist();

        getCreateButton().click();

        expect(dialogMock.open).toHaveBeenCalledExactlyOnceWith(SpotifyWarningDialog, {
            width: '420px',
            maxWidth: '90vw',
            panelClass: 'spotify-warning-dialog'
        });

        expect(dialogRefMock.afterClosed).toHaveBeenCalledTimes(1);
        expect(roomServiceMock.createRoom).not.toHaveBeenCalled();
        expect(routerMock.navigate).not.toHaveBeenCalled();
        expect(component.creatingRoom()).toBe(true);

        response.next(false);
        response.complete();
    });

    /* Spotify warning confirmation */

    it.each(['DISCONNECTED', 'RECONNECT_REQUIRED'] as SpotifyConnectionStatus[])('should create the room after confirming the warning with status %s', (status) => {
        const response = new Subject<boolean>();

        spotifyServiceMock.getConnectionStatus.mockReturnValue(of(status));
        dialogRefMock.afterClosed.mockReturnValue(response.asObservable());

        selectPlaylist();

        getCreateButton().click();

        expect(roomServiceMock.createRoom).not.toHaveBeenCalled();

        response.next(true);
        response.complete();

        expect(roomServiceMock.createRoom).toHaveBeenCalledExactlyOnceWith(playlist);
        expect(routerMock.navigate).toHaveBeenCalledExactlyOnceWith(['/rooms', 'ABC123']);
        expect(component.creatingRoom()).toBe(false);
    });

    it.each(['DISCONNECTED', 'RECONNECT_REQUIRED'] as SpotifyConnectionStatus[])('should not create the room when the warning is cancelled with status %s', (status) => {
        spotifyServiceMock.getConnectionStatus.mockReturnValue(of(status));
        dialogRefMock.afterClosed.mockReturnValue(of(false));

        selectPlaylist();

        getCreateButton().click();
        fixture.detectChanges();

        expect(dialogMock.open).toHaveBeenCalledTimes(1);
        expect(roomServiceMock.createRoom).not.toHaveBeenCalled();
        expect(routerMock.navigate).not.toHaveBeenCalled();
        expect(snackBarMock.open).not.toHaveBeenCalled();
        expect(component.creatingRoom()).toBe(false);
        expect(getCreateButton().disabled).toBe(false);
        expect(component.selectedPlaylist()).toEqual(playlist);
    });

    it('should not create the room when the warning dialog is dismissed', () => {
        spotifyServiceMock.getConnectionStatus.mockReturnValue(of('DISCONNECTED'));
        dialogRefMock.afterClosed.mockReturnValue(of(undefined));

        selectPlaylist();

        getCreateButton().click();
        fixture.detectChanges();

        expect(dialogMock.open).toHaveBeenCalledTimes(1);
        expect(roomServiceMock.createRoom).not.toHaveBeenCalled();
        expect(routerMock.navigate).not.toHaveBeenCalled();
        expect(component.creatingRoom()).toBe(false);
        expect(getCreateButton().disabled).toBe(false);
    });

    /* Room creation loading state */

    it('should disable the create button while checking Spotify status', () => {
        const response = new Subject<SpotifyConnectionStatus>();

        spotifyServiceMock.getConnectionStatus.mockReturnValue(response.asObservable());

        selectPlaylist();

        getCreateButton().click();
        fixture.detectChanges();

        expect(component.creatingRoom()).toBe(true);
        expect(getCreateButton().disabled).toBe(true);
        expect(roomServiceMock.createRoom).not.toHaveBeenCalled();

        response.next('CONNECTED');
        response.complete();

        fixture.detectChanges();

        expect(component.creatingRoom()).toBe(false);
        expect(getCreateButton().disabled).toBe(false);
    });

    it('should disable the create button while waiting for the warning confirmation', () => {
        const response = new Subject<boolean>();

        spotifyServiceMock.getConnectionStatus.mockReturnValue(of('DISCONNECTED'));
        dialogRefMock.afterClosed.mockReturnValue(response.asObservable());

        selectPlaylist();

        getCreateButton().click();
        fixture.detectChanges();

        expect(component.creatingRoom()).toBe(true);
        expect(getCreateButton().disabled).toBe(true);
        expect(roomServiceMock.createRoom).not.toHaveBeenCalled();

        response.next(false);
        response.complete();

        fixture.detectChanges();

        expect(component.creatingRoom()).toBe(false);
        expect(getCreateButton().disabled).toBe(false);
    });

    it('should disable the create button while the room is being created', () => {
        const response = new Subject<{ code: string }>();

        roomServiceMock.createRoom.mockReturnValue(response.asObservable());

        selectPlaylist();

        getCreateButton().click();
        fixture.detectChanges();

        expect(component.creatingRoom()).toBe(true);
        expect(getCreateButton().disabled).toBe(true);
        expect(roomServiceMock.createRoom).toHaveBeenCalledTimes(1);
        expect(routerMock.navigate).not.toHaveBeenCalled();

        response.next({ code: 'ABC123' });
        response.complete();

        fixture.detectChanges();

        expect(component.creatingRoom()).toBe(false);
        expect(getCreateButton().disabled).toBe(false);
        expect(routerMock.navigate).toHaveBeenCalledExactlyOnceWith(['/rooms', 'ABC123']);
    });

    it('should keep the loading state active after confirming the warning until room creation completes', () => {
        const confirmation = new Subject<boolean>();
        const response = new Subject<{ code: string }>();

        spotifyServiceMock.getConnectionStatus.mockReturnValue(of('DISCONNECTED'));
        dialogRefMock.afterClosed.mockReturnValue(confirmation.asObservable());
        roomServiceMock.createRoom.mockReturnValue(response.asObservable());

        selectPlaylist();

        getCreateButton().click();

        expect(component.creatingRoom()).toBe(true);

        confirmation.next(true);
        confirmation.complete();

        fixture.detectChanges();

        expect(component.creatingRoom()).toBe(true);
        expect(getCreateButton().disabled).toBe(true);
        expect(roomServiceMock.createRoom).toHaveBeenCalledTimes(1);
        expect(routerMock.navigate).not.toHaveBeenCalled();

        response.next({ code: 'ABC123' });
        response.complete();

        fixture.detectChanges();

        expect(component.creatingRoom()).toBe(false);
        expect(getCreateButton().disabled).toBe(false);
        expect(routerMock.navigate).toHaveBeenCalledExactlyOnceWith(['/rooms', 'ABC123']);
    });

    /* Concurrent room creation requests */

    it('should prevent multiple room creation requests while checking Spotify status', () => {
        const response = new Subject<SpotifyConnectionStatus>();

        spotifyServiceMock.getConnectionStatus.mockReturnValue(response.asObservable());

        component.onPlaylistSelected(playlist);

        component.createRoom();
        component.createRoom();

        expect(spotifyServiceMock.getConnectionStatus).toHaveBeenCalledTimes(1);
        expect(roomServiceMock.createRoom).not.toHaveBeenCalled();

        response.next('CONNECTED');
        response.complete();

        expect(roomServiceMock.createRoom).toHaveBeenCalledTimes(1);
        expect(routerMock.navigate).toHaveBeenCalledTimes(1);
    });

    it('should prevent opening multiple Spotify warning dialogs', () => {
        const response = new Subject<boolean>();

        spotifyServiceMock.getConnectionStatus.mockReturnValue(of('DISCONNECTED'));
        dialogRefMock.afterClosed.mockReturnValue(response.asObservable());

        component.onPlaylistSelected(playlist);

        component.createRoom();
        component.createRoom();

        expect(spotifyServiceMock.getConnectionStatus).toHaveBeenCalledTimes(1);
        expect(dialogMock.open).toHaveBeenCalledTimes(1);
        expect(roomServiceMock.createRoom).not.toHaveBeenCalled();

        response.next(true);
        response.complete();

        expect(roomServiceMock.createRoom).toHaveBeenCalledTimes(1);
        expect(routerMock.navigate).toHaveBeenCalledTimes(1);
    });

    it('should prevent multiple room creation requests while creating the room', () => {
        const response = new Subject<{ code: string }>();

        roomServiceMock.createRoom.mockReturnValue(response.asObservable());

        component.onPlaylistSelected(playlist);

        component.createRoom();
        component.createRoom();

        expect(spotifyServiceMock.getConnectionStatus).toHaveBeenCalledTimes(1);
        expect(roomServiceMock.createRoom).toHaveBeenCalledTimes(1);

        response.next({ code: 'ABC123' });
        response.complete();

        expect(routerMock.navigate).toHaveBeenCalledTimes(1);
        expect(component.creatingRoom()).toBe(false);
    });

    it('should allow retrying room creation after cancelling the warning', () => {
        spotifyServiceMock.getConnectionStatus.mockReturnValue(of('DISCONNECTED'));
        dialogRefMock.afterClosed.mockReturnValueOnce(of(false)).mockReturnValueOnce(of(true));

        component.onPlaylistSelected(playlist);

        component.createRoom();

        expect(component.creatingRoom()).toBe(false);
        expect(roomServiceMock.createRoom).not.toHaveBeenCalled();

        component.createRoom();

        expect(spotifyServiceMock.getConnectionStatus).toHaveBeenCalledTimes(2);
        expect(dialogMock.open).toHaveBeenCalledTimes(2);
        expect(roomServiceMock.createRoom).toHaveBeenCalledTimes(1);
        expect(routerMock.navigate).toHaveBeenCalledTimes(1);
        expect(component.creatingRoom()).toBe(false);
    });

    /* Error handling */

    it('should display the backend error when room creation fails', () => {
        roomServiceMock.createRoom.mockReturnValue(throwError(() => ({
            error: {
                message: 'Room creation failed'
            }
        })));

        component.onPlaylistSelected(playlist);
        component.createRoom();

        expect(snackBarMock.open).toHaveBeenCalledWith('Room creation failed', 'OK', { duration: 3000 });
        expect(routerMock.navigate).not.toHaveBeenCalled();
        expect(component.creatingRoom()).toBe(false);
    });

    it('should display the default error when no backend message is provided', () => {
        roomServiceMock.createRoom.mockReturnValue(throwError(() => ({ status: 500 })));

        component.onPlaylistSelected(playlist);
        component.createRoom();

        expect(snackBarMock.open).toHaveBeenCalledWith('Unable to check Spotify connection or create room', 'OK', { duration: 3000 });
        expect(routerMock.navigate).not.toHaveBeenCalled();
        expect(component.creatingRoom()).toBe(false);
    });

    it('should display the backend error when checking Spotify status fails', () => {
        spotifyServiceMock.getConnectionStatus.mockReturnValue(throwError(() => ({
            error: {
                message: 'Spotify status unavailable'
            }
        })));

        component.onPlaylistSelected(playlist);
        component.createRoom();

        expect(snackBarMock.open).toHaveBeenCalledWith('Spotify status unavailable', 'OK', { duration: 3000 });
        expect(dialogMock.open).not.toHaveBeenCalled();
        expect(roomServiceMock.createRoom).not.toHaveBeenCalled();
        expect(routerMock.navigate).not.toHaveBeenCalled();
        expect(component.creatingRoom()).toBe(false);
    });

    it('should display the default error when checking Spotify status fails without a message', () => {
        spotifyServiceMock.getConnectionStatus.mockReturnValue(throwError(() => ({ status: 502 })));

        selectPlaylist();

        getCreateButton().click();
        fixture.detectChanges();

        expect(snackBarMock.open).toHaveBeenCalledWith('Unable to check Spotify connection or create room', 'OK', { duration: 3000 });
        expect(dialogMock.open).not.toHaveBeenCalled();
        expect(roomServiceMock.createRoom).not.toHaveBeenCalled();
        expect(routerMock.navigate).not.toHaveBeenCalled();
        expect(component.creatingRoom()).toBe(false);
        expect(getCreateButton().disabled).toBe(false);
    });

    it('should reset the loading state when room creation fails after confirmation', () => {
        spotifyServiceMock.getConnectionStatus.mockReturnValue(of('DISCONNECTED'));
        dialogRefMock.afterClosed.mockReturnValue(of(true));
        roomServiceMock.createRoom.mockReturnValue(throwError(() => ({ status: 500 })));

        selectPlaylist();

        getCreateButton().click();
        fixture.detectChanges();

        expect(dialogMock.open).toHaveBeenCalledTimes(1);
        expect(roomServiceMock.createRoom).toHaveBeenCalledTimes(1);
        expect(snackBarMock.open).toHaveBeenCalledWith('Unable to check Spotify connection or create room', 'OK', { duration: 3000 });
        expect(component.creatingRoom()).toBe(false);
        expect(getCreateButton().disabled).toBe(false);
        expect(routerMock.navigate).not.toHaveBeenCalled();
    });

    it('should allow retrying room creation after an error', () => {
        roomServiceMock.createRoom.mockReturnValueOnce(throwError(() => ({ status: 500 }))).mockReturnValueOnce(of({ code: 'ABC123' }));

        component.onPlaylistSelected(playlist);

        component.createRoom();

        expect(component.creatingRoom()).toBe(false);
        expect(routerMock.navigate).not.toHaveBeenCalled();

        component.createRoom();

        expect(spotifyServiceMock.getConnectionStatus).toHaveBeenCalledTimes(2);
        expect(roomServiceMock.createRoom).toHaveBeenCalledTimes(2);
        expect(routerMock.navigate).toHaveBeenCalledExactlyOnceWith(['/rooms', 'ABC123']);
        expect(component.creatingRoom()).toBe(false);
    });
});
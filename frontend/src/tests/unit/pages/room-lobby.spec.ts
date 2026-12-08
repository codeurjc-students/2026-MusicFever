
import { Component, input, output, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { Rooms } from '../../../app/pages/rooms/room-lobby/rooms'
import { PlaylistSelector } from '../../../app/components/playlist-selector/playlist-selector';
import { RestrictedAccess } from '../../../app/components/restricted-access/restricted-access';

import { Playlist } from '../../../app/model/playlist.model';
import { ActiveUser } from '../../../app/model/user.model';

import { AuthService } from '../../../app/services/auth.services';
import { RoomService } from '../../../app/services/room.services';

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
    image: {
      width: 200,
      height: 200,
      url: 'test-playlist.jpg'
    },
    tracks: []
  };

  // Test authenticated user
  const activeUser: ActiveUser = {
    username: 'Test user',
    profilePicture: {
      width: 100,
      height: 100,
      url: 'test-user.jpg'
    }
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

  beforeEach(async () => {
    vi.clearAllMocks();

    authServiceMock.currentUser.set(activeUser);
    routeMock.snapshot.queryParamMap = convertToParamMap({});

    roomServiceMock.joinRoom.mockReturnValue(of({}));
    roomServiceMock.createRoom.mockReturnValue(of({
      code: 'ABC123'
    }));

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
        }
      ]
    })
    .overrideComponent(Rooms, {
      remove: {
        imports: [PlaylistSelector, RestrictedAccess]
      },
      add: {
        imports: [PlaylistSelectorStub, RestrictedAccessStub]
      }
    })
    .compileComponents();

    fixture = TestBed.createComponent(Rooms);
    component = fixture.componentInstance;

    fixture.detectChanges();
  });

  // General display

  it('should display both room options initially', () => {
    const element = fixture.nativeElement;

    expect(component.selectedOption())
      .toBeNull();

    expect(element.querySelectorAll('.btn-room-selector').length)
      .toBe(2);

    expect(element.textContent)
      .toContain('Join Room');

    expect(element.textContent)
      .toContain('Create Room');

    expect(element.querySelector('.room-selector'))
      .toBeNull();
  });

  it('should open the join room section when clicked', () => {
    const button = fixture.nativeElement.querySelectorAll(
      '.btn-room-selector'
    )[0];

    button.click();
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(component.selectedOption())
      .toBe('JOIN');

    expect(element.querySelector('.room-selector').textContent)
      .toContain('Join Room');

    expect(element.querySelector('input[matInput]'))
      .not.toBeNull();

    expect(element.querySelector('app-playlist-selector'))
      .toBeNull();
  });

  it('should close the join room section when selected again', () => {
    component.tabJoinRoom();
    fixture.detectChanges();

    component.tabJoinRoom();
    fixture.detectChanges();

    expect(component.selectedOption())
      .toBeNull();

    expect(fixture.nativeElement.querySelectorAll('.btn-room-selector').length)
      .toBe(2);
  });

  it('should open the create room section when clicked', () => {
    const button = fixture.nativeElement.querySelectorAll(
      '.btn-room-selector'
    )[1];

    button.click();
    fixture.detectChanges();

    expect(component.selectedOption())
      .toBe('CREATE');

    expect(fixture.nativeElement.querySelector('app-playlist-selector'))
      .not.toBeNull();

    expect(fixture.nativeElement.querySelector('app-restricted-access'))
      .toBeNull();
  });

  it('should close the create room section when selected again', () => {
    component.tabCreateRoom();
    fixture.detectChanges();

    component.tabCreateRoom();
    fixture.detectChanges();

    expect(component.selectedOption())
      .toBeNull();
  });

  it('should switch between join and create room sections', () => {
    component.tabJoinRoom();
    fixture.detectChanges();

    expect(component.selectedOption())
      .toBe('JOIN');

    component.tabCreateRoom();
    fixture.detectChanges();

    expect(component.selectedOption())
      .toBe('CREATE');

    expect(fixture.nativeElement.querySelector('app-playlist-selector'))
      .not.toBeNull();

    expect(fixture.nativeElement.querySelector('.anonymous-display'))
      .toBeNull();
  });

  it('should initialize the join section when a room code is provided', () => {
    routeMock.snapshot.queryParamMap = convertToParamMap({
      code: 'ABC123'
    });

    component.ngOnInit();
    fixture.detectChanges();

    expect(component.selectedOption())
      .toBe('JOIN');

    expect(component.roomCode.value)
      .toBe('ABC123');

    const input: HTMLInputElement =
      fixture.nativeElement.querySelector('input[matInput]');

    expect(input.value)
      .toBe('ABC123');
  });

  // Join room

  it('should disable joining when the room code is incomplete', () => {
    component.tabJoinRoom();
    component.roomCode.setValue('ABC');
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('.purple-btn');

    expect(button.disabled)
      .toBe(true);
  });

  it('should enable joining when the room code is valid', () => {
    component.tabJoinRoom();
    component.roomCode.setValue('ABC123');
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('.purple-btn');

    expect(button.disabled)
      .toBe(false);
  });

  it('should join a room and navigate to it', () => {
    component.tabJoinRoom();
    component.roomCode.setValue('ABC123');
    component.username.setValue('Test user');
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('.purple-btn');

    button.click();

    expect(roomServiceMock.joinRoom)
      .toHaveBeenCalledWith('ABC123', 'Test user');

    expect(roomServiceMock.joinRoom)
      .toHaveBeenCalledTimes(1);

    expect(routerMock.navigate)
      .toHaveBeenCalledWith(['/rooms', 'ABC123']);
  });

  it('should allow joining without a username', () => {
    component.roomCode.setValue('ABC123');
    component.username.setValue('');

    component.joinRoom();

    expect(roomServiceMock.joinRoom)
      .toHaveBeenCalledWith('ABC123', '');

    expect(routerMock.navigate)
      .toHaveBeenCalledWith(['/rooms', 'ABC123']);
  });

  it('should display an error when the room code is invalid', () => {
    roomServiceMock.joinRoom.mockReturnValue(
      throwError(() => ({ status: 404 }))
    );

    component.tabJoinRoom();
    component.roomCode.setValue('ABC123');
    fixture.detectChanges();

    fixture.nativeElement.querySelector('.purple-btn').click();
    fixture.detectChanges();

    expect(component.roomCode.hasError('invalidCode'))
      .toBe(true);

    expect(component.roomCode.touched)
      .toBe(true);

    expect(routerMock.navigate)
      .not.toHaveBeenCalled();
  });

  it('should display an error when the username already exists', () => {
    roomServiceMock.joinRoom.mockReturnValue(
      throwError(() => ({ status: 409 }))
    );

    component.roomCode.setValue('ABC123');
    component.username.setValue('ExistingUser');

    component.joinRoom();

    expect(component.username.hasError('userAlreadyExists'))
      .toBe(true);

    expect(component.username.touched)
      .toBe(true);

    expect(routerMock.navigate)
      .not.toHaveBeenCalled();
  });

  it('should reject usernames starting with an underscore', () => {
    component.tabJoinRoom();
    component.username.setValue('_TestUser');
    component.roomCode.setValue('ABC123');
    fixture.detectChanges();

    expect(component.username.hasError('pattern'))
      .toBe(true);

    const button = fixture.nativeElement.querySelector('.purple-btn');

    expect(button.disabled)
      .toBe(true);
  });

  it('should accept usernames that do not start with an underscore', () => {
    component.username.setValue('Test_User');

    expect(component.username.valid)
      .toBe(true);

    component.username.setValue('TestUser');

    expect(component.username.valid)
      .toBe(true);
  });

  // Authentication

  it('should display the anonymous username field when unauthenticated', () => {
    authServiceMock.currentUser.set(null);
    component.tabJoinRoom();
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(element.querySelector('.anonymous-display'))
      .not.toBeNull();

    expect(element.querySelector('.anonymous-display').textContent)
      .toContain('Insert Username');

    expect(element.querySelector('.login-link'))
      .not.toBeNull();
  });

  it('should hide the username field when authenticated', () => {
    component.tabJoinRoom();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.anonymous-display'))
      .toBeNull();
  });

  it('should display restricted access when creating a room unauthenticated', () => {
    authServiceMock.currentUser.set(null);
    component.tabCreateRoom();
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(element.querySelector('app-restricted-access').textContent)
      .toContain('Unlock this feature');

    expect(element.querySelector('app-playlist-selector'))
      .toBeNull();
  });

  it('should navigate to login preserving the room code', () => {
    authServiceMock.currentUser.set(null);
    component.tabJoinRoom();
    component.roomCode.setValue('ABC123');
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('.login-link');

    button.click();

    expect(routerMock.navigate)
      .toHaveBeenCalledWith(['/login'], {
        queryParams: {
          returnUrl: '/rooms?code=ABC123'
        }
      });

    expect(routerMock.navigate)
      .toHaveBeenCalledTimes(1);
  });

  it('should navigate to login without a room code', () => {
    component.login();

    expect(routerMock.navigate)
      .toHaveBeenCalledWith(['/login'], {
        queryParams: {
          returnUrl: '/rooms'
        }
      });
  });

  // Create room

  it('should disable room creation when no playlist is selected', () => {
    component.tabCreateRoom();
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('.purple-btn');

    expect(button.disabled)
      .toBe(true);

    expect(component.selectedPlaylist())
      .toBeNull();
  });

  it('should enable room creation when a playlist is selected', () => {
    component.tabCreateRoom();
    component.onPlaylistSelected(playlist);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('.purple-btn');

    expect(button.disabled)
      .toBe(false);

    expect(component.selectedPlaylist())
      .toEqual(playlist);
  });

  it('should receive the selected playlist from PlaylistSelector', () => {
    component.tabCreateRoom();
    fixture.detectChanges();

    const selector = fixture.debugElement.query(
      By.directive(PlaylistSelectorStub)
    ).componentInstance as PlaylistSelectorStub;

    selector.playlistSelected.emit(playlist);
    fixture.detectChanges();

    expect(component.selectedPlaylist())
      .toEqual(playlist);

    expect(selector.mode())
      .toBe(2);
  });

  it('should create a room and navigate to it', () => {
    component.tabCreateRoom();
    component.onPlaylistSelected(playlist);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('.purple-btn');

    button.click();

    expect(roomServiceMock.createRoom)
      .toHaveBeenCalledWith(playlist);

    expect(roomServiceMock.createRoom)
      .toHaveBeenCalledTimes(1);

    expect(routerMock.navigate)
      .toHaveBeenCalledWith(['/rooms', 'ABC123']);

    expect(routerMock.navigate)
      .toHaveBeenCalledTimes(1);
  });

  it('should display a message when creating without a playlist', () => {
    component.createRoom();

    expect(snackBarMock.open)
      .toHaveBeenCalledWith('Please select a playlist', 'OK', {
        duration: 3000
      });

    expect(roomServiceMock.createRoom)
      .not.toHaveBeenCalled();

    expect(routerMock.navigate)
      .not.toHaveBeenCalled();
  });

  it('should display the backend error when room creation fails', () => {
    roomServiceMock.createRoom.mockReturnValue(
      throwError(() => ({
        error: {
          message: 'Room creation failed'
        }
      }))
    );

    component.onPlaylistSelected(playlist);
    component.createRoom();

    expect(snackBarMock.open)
      .toHaveBeenCalledWith('Room creation failed', 'OK', {
        duration: 3000
      });

    expect(routerMock.navigate)
      .not.toHaveBeenCalled();
  });

  it('should display the default error when no backend message is provided', () => {
    roomServiceMock.createRoom.mockReturnValue(
      throwError(() => ({ status: 500 }))
    );

    component.onPlaylistSelected(playlist);
    component.createRoom();

    expect(snackBarMock.open)
      .toHaveBeenCalledWith('Error creating room', 'OK', {
        duration: 3000
      });

    expect(routerMock.navigate)
      .not.toHaveBeenCalled();
  });
});
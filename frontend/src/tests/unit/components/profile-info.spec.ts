
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';

import { ProfileInfo } from '../../../app/components/profile-info/profile-info';
import { UserDisplay, ActiveUser } from '../../../app/model/user.model';
import { UserService } from '../../../app/services/user.services';
import { AuthService } from '../../../app/services/auth.services';
import { SpotifyConnectionStatus, SpotifyService } from '../../../app/services/spotify.services';
import { SpotifyPlaybackService } from '../../../app/services/spotify-playback.service';

describe('ProfileInfo', () => {
  let fixture: ComponentFixture<ProfileInfo>;
  let component: ProfileInfo;

  // Test user

  const user: UserDisplay = {
    username: 'Test user',
    profilePicture: 'test-user.jpg',
    email: 'test@example.com',
    accountCreatedDate: '2026-01-01',
    musicProvider: 'SPOTIFY',
    isAdmin: false
  };

  const activeUser: ActiveUser = {
    username: user.username,
    email: user.email,
    profilePicture: user.profilePicture,
    isAdmin: false
  };

  // Service mocks

  const userServiceMock = {
    updateProfile: vi.fn()
  };

  const authServiceMock = {
    currentUser: signal<ActiveUser | null>(activeUser),
    setCurrentUser: vi.fn(),
    logout: vi.fn()
  };

  const spotifyServiceMock = {
    getConnectionStatus: vi.fn(),
    connectSpotify: vi.fn(),
    disconnectSpotify: vi.fn()
  };

  const spotifyPlaybackMock = {
    disconnect: vi.fn(),
    simulationMode: signal(false)
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    authServiceMock.currentUser.set(activeUser);
    spotifyPlaybackMock.simulationMode.set(false);

    userServiceMock.updateProfile.mockReturnValue(of(user));

    spotifyServiceMock.getConnectionStatus.mockReturnValue(
      of('CONNECTED')
    );

    spotifyServiceMock.connectSpotify.mockReturnValue(
      throwError(() => new Error('Connection error'))
    );

    spotifyServiceMock.disconnectSpotify.mockReturnValue(
      of(undefined)
    );

    await TestBed.configureTestingModule({
      imports: [ProfileInfo],
      providers: [
        {
          provide: UserService,
          useValue: userServiceMock
        },
        {
          provide: AuthService,
          useValue: authServiceMock
        },
        {
          provide: SpotifyService,
          useValue: spotifyServiceMock
        },
        {
          provide: SpotifyPlaybackService,
          useValue: spotifyPlaybackMock
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ProfileInfo);
    component = fixture.componentInstance;

    fixture.componentRef.setInput('userProfile', user);
    fixture.detectChanges();
  });

  // Helpers

  function startEditing(): void {
    const button: HTMLButtonElement =
      fixture.nativeElement.querySelector('.purple-btn');

    button.click();
    fixture.detectChanges();
  }

  function getConnectButton(): HTMLButtonElement | null {
    return fixture.nativeElement.querySelector('#clickable');
  }

  function getDisconnectButton(): HTMLButtonElement | null {
    return fixture.nativeElement.querySelector('.app-container button');
  }

  function getSaveButton(): HTMLButtonElement | null {
    return fixture.nativeElement.querySelector('.save-btn');
  }

  // Initialization

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should display the user profile', () => {
    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelector('.profile-container')).not.toBeNull();
    expect(element.querySelector('.profile-info')?.textContent)
      .toContain('Test user');

    expect(element.querySelector('.profile-info')?.textContent)
      .toContain('test@example.com');

    expect(element.querySelector('.profile-info')?.textContent)
      .toContain('2026-01-01');

    expect(element.querySelector('#profile-picture')?.getAttribute('src'))
      .toBe('test-user.jpg');
  });

  it('should display the default profile picture when missing', () => {
    fixture.componentRef.setInput('userProfile', {
      ...user,
      profilePicture: null
    });

    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('#profile-picture')
        .getAttribute('src')
    ).toBe('/image_not_found.png');
  });

  it('should display the administrator title for an admin', () => {
    fixture.componentRef.setInput('userProfile', {
      ...user,
      isAdmin: true
    });

    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('h4')?.textContent)
      .toContain('Administrator Profile');
  });

  it('should display the regular profile title for a non-admin', () => {
    expect(fixture.nativeElement.querySelector('h4')?.textContent)
      .toContain('Your Profile');
  });

  it('should load Spotify status on initialization', () => {
    expect(spotifyServiceMock.getConnectionStatus)
      .toHaveBeenCalledTimes(1);

    expect(component.spotifyStatus()).toBe('CONNECTED');
  });

  // Profile editing

  it('should enter edit mode with the current email', () => {
    startEditing();

    expect(component.isEditing).toBe(true);

    expect(fixture.nativeElement.querySelector('h4')?.textContent)
      .toContain('Edit Profile');

    const input: HTMLInputElement =
      fixture.nativeElement.querySelector('input[type="email"]');

    expect(input.value).toBe('test@example.com');
    expect(component.draftEmail.value).toBe('test@example.com');

    expect(fixture.nativeElement.querySelector('.photo-btn'))
      .not.toBeNull();

    expect(fixture.nativeElement.querySelector('.logout-btn'))
      .toBeNull();
  });

  it('should discard changes and restore the original profile', () => {
    startEditing();

    component.draftEmail.setValue('changed@example.com');
    component.draftImage.set('data:image/png;base64,dGVzdA==');

    fixture.detectChanges();

    fixture.nativeElement.querySelector('.discard-btn').click();
    fixture.detectChanges();

    expect(component.isEditing).toBe(false);
    expect(component.draftImage()).toBeNull();
    expect(component.draftEmail.value).toBe('');

    expect(
      fixture.nativeElement.querySelector('#profile-picture')
        .getAttribute('src')
    ).toBe('test-user.jpg');

    expect(userServiceMock.updateProfile).not.toHaveBeenCalled();
  });

  it('should exit edit mode without saving when nothing changed', () => {
    startEditing();

    getSaveButton()?.click();
    fixture.detectChanges();

    expect(userServiceMock.updateProfile).not.toHaveBeenCalled();
    expect(component.isEditing).toBe(false);
  });

  it('should save a changed email and emit the updated profile', () => {
    const updatedUser: UserDisplay = {
      ...user,
      email: 'changed@example.com'
    };

    userServiceMock.updateProfile.mockReturnValue(of(updatedUser));

    const profileUpdatedMock = vi.fn();
    component.profileUpdated.subscribe(profileUpdatedMock);

    startEditing();

    component.draftEmail.setValue('changed@example.com');
    fixture.detectChanges();

    getSaveButton()?.click();
    fixture.detectChanges();

    expect(userServiceMock.updateProfile)
      .toHaveBeenCalledExactlyOnceWith({
        email: 'changed@example.com'
      });

    expect(profileUpdatedMock)
      .toHaveBeenCalledExactlyOnceWith(updatedUser);

    expect(component.isEditing).toBe(false);
  });

  it('should save a changed photo without changing the email', () => {
    const image = 'data:image/png;base64,dGVzdA==';

    const updatedUser: UserDisplay = {
      ...user,
      profilePicture: 'updated-user.jpg'
    };

    userServiceMock.updateProfile.mockReturnValue(of(updatedUser));

    const profileUpdatedMock = vi.fn();
    component.profileUpdated.subscribe(profileUpdatedMock);

    startEditing();

    component.draftImage.set(image);

    component.saveChanges();

    expect(userServiceMock.updateProfile)
      .toHaveBeenCalledExactlyOnceWith({
        image
      });

    expect(profileUpdatedMock)
      .toHaveBeenCalledExactlyOnceWith(updatedUser);
  });

  it('should save the changed email and photo together', () => {
    const image = 'data:image/png;base64,dGVzdA==';

    startEditing();

    component.draftEmail.setValue('changed@example.com');
    component.draftImage.set(image);

    component.saveChanges();

    expect(userServiceMock.updateProfile)
      .toHaveBeenCalledExactlyOnceWith({
        email: 'changed@example.com',
        image
      });
  });

  it('should update the active user profile picture after saving', () => {
    const updatedUser: UserDisplay = {
      ...user,
      profilePicture: 'new-picture.jpg'
    };

    userServiceMock.updateProfile.mockReturnValue(of(updatedUser));

    startEditing();

    component.draftEmail.setValue('changed@example.com');
    component.saveChanges();

    expect(authServiceMock.setCurrentUser)
      .toHaveBeenCalledExactlyOnceWith({
        ...activeUser,
        profilePicture: 'new-picture.jpg'
      });
  });

  it('should not update the active user when unauthenticated', () => {
    authServiceMock.currentUser.set(null);

    startEditing();

    component.draftEmail.setValue('changed@example.com');
    component.saveChanges();

    expect(userServiceMock.updateProfile).toHaveBeenCalledTimes(1);
    expect(authServiceMock.setCurrentUser).not.toHaveBeenCalled();
  });

  it('should not update the active user when the returned picture is null', () => {
    userServiceMock.updateProfile.mockReturnValue(of({
      ...user,
      profilePicture: null
    }));

    startEditing();

    component.draftEmail.setValue('changed@example.com');
    component.saveChanges();

    expect(authServiceMock.setCurrentUser).not.toHaveBeenCalled();
  });

  it.each([
    '',
    'invalid-email',
    'test@'
  ])('should disable saving for invalid email: %s', (email) => {
    startEditing();

    component.draftEmail.setValue(email);
    fixture.detectChanges();

    expect(component.draftEmail.invalid).toBe(true);
    expect(getSaveButton()?.disabled).toBe(true);

    getSaveButton()?.click();

    expect(userServiceMock.updateProfile).not.toHaveBeenCalled();
  });

  it('should mark the email as touched when attempting an invalid save', () => {
    startEditing();

    component.draftEmail.setValue('invalid-email');
    component.saveChanges();

    expect(component.draftEmail.touched).toBe(true);
    expect(component.isEditing).toBe(true);

    expect(userServiceMock.updateProfile).not.toHaveBeenCalled();
  });

  it('should trim the email before saving', () => {
    startEditing();

    component.draftEmail.setValue('  changed@example.com  ');
    component.saveChanges();

    expect(userServiceMock.updateProfile)
      .toHaveBeenCalledWith({
        email: 'changed@example.com'
      });
  });

  it('should preserve edit mode while saving is in progress', () => {
    const response = new Subject<UserDisplay>();

    userServiceMock.updateProfile.mockReturnValue(
      response.asObservable()
    );

    startEditing();

    component.draftEmail.setValue('changed@example.com');
    component.saveChanges();

    expect(component.isEditing).toBe(true);

    response.next({
      ...user,
      email: 'changed@example.com'
    });
    response.complete();

    expect(component.isEditing).toBe(false);
  });

  it('should keep edit mode open when saving fails', () => {
    const error = new Error('Update failed');

    const consoleErrorMock = vi.spyOn(console, 'error')
      .mockImplementation(() => {});

    try {
      userServiceMock.updateProfile.mockReturnValue(
        throwError(() => error)
      );

      const profileUpdatedMock = vi.fn();
      component.profileUpdated.subscribe(profileUpdatedMock);

      startEditing();

      component.draftEmail.setValue('changed@example.com');
      component.saveChanges();

      expect(consoleErrorMock)
        .toHaveBeenCalledWith('Profile could not be saved', error);

      expect(component.isEditing).toBe(true);
      expect(profileUpdatedMock).not.toHaveBeenCalled();
    } finally {
      consoleErrorMock.mockRestore();
    }
  });

  // Profile photo

  it('should preview a selected photo', async () => {
    startEditing();

    const file = new File(
      ['test'],
      'test-photo.png',
      { type: 'image/png' }
    );

    const input: HTMLInputElement =
      fixture.nativeElement.querySelector('input[type="file"]');

    Object.defineProperty(input, 'files', {
      configurable: true,
      value: [file]
    });

    input.dispatchEvent(new Event('change'));

    await vi.waitFor(() => {
      fixture.detectChanges();

      expect(component.draftImage())
        .toBe('data:image/png;base64,dGVzdA==');
    });

    expect(
      fixture.nativeElement.querySelector('#profile-picture')
        .getAttribute('src')
    ).toBe('data:image/png;base64,dGVzdA==');

    expect(userServiceMock.updateProfile).not.toHaveBeenCalled();
  });

  it('should ignore a photo selection without files', () => {
    const event = {
      target: {
        files: null
      }
    } as unknown as Event;

    component.onPhotoSelected(event);

    expect(component.draftImage()).toBeNull();
  });

  // Logout

  it('should logout when clicked', () => {
    fixture.nativeElement.querySelector('.logout-btn').click();

    expect(authServiceMock.logout).toHaveBeenCalledTimes(1);
  });

  it('should hide logout while editing', () => {
    startEditing();

    expect(fixture.nativeElement.querySelector('.logout-btn'))
      .toBeNull();
  });

  // Spotify connection status

  it('should display Spotify as connected', () => {
    const element: HTMLElement = fixture.nativeElement;

    expect(component.spotifyStatus()).toBe('CONNECTED');

    expect(element.querySelector('.app-container')?.textContent)
      .toContain('Connected');

    expect(element.querySelector('.app-container img')?.getAttribute('src'))
      .toBe('/spotify.webp');
  });

  it('should display the disconnected state', () => {
    component.spotifyStatus.set('DISCONNECTED');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.app-container')?.textContent)
      .toContain('No music account connected');
  });

  it('should display the reconnection required state', () => {
    component.spotifyStatus.set('RECONNECT_REQUIRED');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.app-container')?.textContent)
      .toContain('Reconnection required');
  });

  it.each([
    'CONNECTED',
    'DISCONNECTED',
    'RECONNECT_REQUIRED'
  ] as SpotifyConnectionStatus[])(
    'should load Spotify status %s',
    (status) => {
      spotifyServiceMock.getConnectionStatus.mockReturnValue(of(status));

      component.loadSpotifyStatus();

      expect(component.spotifyStatus()).toBe(status);
    }
  );

  it('should display loading while Spotify status is unknown', () => {
    component.spotifyStatus.set(null);
    component.spotifyError.set(null);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.app-container')?.textContent)
      .toContain('Loading...');
  });

  it('should display an error when Spotify status cannot be loaded', () => {
    spotifyServiceMock.getConnectionStatus.mockReturnValue(
      throwError(() => new Error('Status error'))
    );

    component.spotifyStatus.set(null);
    component.loadSpotifyStatus();

    fixture.detectChanges();

    expect(component.spotifyError())
      .toBe('Unable to load Spotify status');

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain('Unable to load Spotify status');
  });

  // Spotify controls

  it('should hide Spotify connection controls outside edit mode', () => {
    expect(getConnectButton()).toBeNull();
    expect(getDisconnectButton()).toBeNull();
  });

  it('should display disconnect in edit mode when connected', () => {
    startEditing();

    expect(getDisconnectButton()).not.toBeNull();
    expect(getDisconnectButton()?.textContent)
      .toContain('Disconnect the account');

    expect(getConnectButton()).toBeNull();
  });

  it('should display connect in edit mode when disconnected', () => {
    component.spotifyStatus.set('DISCONNECTED');

    startEditing();

    expect(getConnectButton()).not.toBeNull();

    expect(fixture.nativeElement.querySelector('.profile-info')?.textContent)
      .toContain('Link your account');

    expect(getDisconnectButton()).toBeNull();
  });

  it('should display reconnect in edit mode when required', () => {
    component.spotifyStatus.set('RECONNECT_REQUIRED');

    startEditing();

    expect(getConnectButton()).not.toBeNull();

    expect(fixture.nativeElement.querySelector('.profile-info')?.textContent)
      .toContain('Reconnect your account');
  });

  it('should hide connection controls when Spotify status is unknown', () => {
    component.spotifyStatus.set(null);

    startEditing();

    expect(getConnectButton()).toBeNull();
    expect(getDisconnectButton()).toBeNull();
  });

  // Spotify connection

  it('should request Spotify authorization when connecting', () => {
    const response = new Subject<{ authorizationUrl: string }>();

    spotifyServiceMock.connectSpotify.mockReturnValue(
      response.asObservable()
    );

    component.spotifyStatus.set('DISCONNECTED');
    startEditing();

    getConnectButton()?.click();
    fixture.detectChanges();

    expect(spotifyServiceMock.connectSpotify).toHaveBeenCalledTimes(1);
    expect(component.spotifyLoading()).toBe(true);
    expect(getConnectButton()?.disabled).toBe(true);

    response.error(new Error('Connection error'));
  });

  it('should prevent multiple simultaneous connection requests', () => {
    const response = new Subject<{ authorizationUrl: string }>();

    spotifyServiceMock.connectSpotify.mockReturnValue(
      response.asObservable()
    );

    component.connectSpotify();
    component.connectSpotify();

    expect(spotifyServiceMock.connectSpotify).toHaveBeenCalledTimes(1);
    expect(component.spotifyLoading()).toBe(true);

    response.error(new Error('Connection error'));
  });

  it('should clear previous errors when starting a connection', () => {
    const response = new Subject<{ authorizationUrl: string }>();

    spotifyServiceMock.connectSpotify.mockReturnValue(
      response.asObservable()
    );

    component.spotifyError.set('Previous error');
    component.connectSpotify();

    expect(component.spotifyError()).toBeNull();
    expect(component.spotifyLoading()).toBe(true);

    response.error(new Error('Connection error'));
  });

  it('should display an error when Spotify authorization fails', () => {
    component.spotifyStatus.set('DISCONNECTED');

    startEditing();
    getConnectButton()?.click();

    fixture.detectChanges();

    expect(component.spotifyLoading()).toBe(false);

    expect(component.spotifyError())
      .toBe('Unable to connect Spotify');

    expect(getConnectButton()?.disabled).toBe(false);
  });

  it.each([
    'invalid-url',
    'http://accounts.spotify.com/authorize',
    'https://example.com/authorize',
    'https://accounts.spotify.com.example.com/authorize',
    'https://accounts.spotify.com/api/token',
    'https://accounts.spotify.com/authorize/invalid',
    'https://user@accounts.spotify.com/authorize',
    'https://user:password@accounts.spotify.com/authorize',
    'javascript:alert(1)'
  ])(
    'should reject an invalid Spotify authorization URL: %s',
    (authorizationUrl) => {
      spotifyServiceMock.connectSpotify.mockReturnValue(
        of({ authorizationUrl })
      );

      component.connectSpotify();

      expect(component.spotifyLoading()).toBe(false);

      expect(component.spotifyError())
        .toBe('Invalid Spotify authorization URL');
    }
  );

  // Spotify disconnection

  it('should disconnect Spotify successfully', () => {
    startEditing();

    getDisconnectButton()?.click();

    expect(spotifyPlaybackMock.disconnect)
      .toHaveBeenCalledTimes(1);

    expect(spotifyServiceMock.disconnectSpotify)
      .toHaveBeenCalledTimes(1);

    expect(component.spotifyStatus()).toBe('DISCONNECTED');
    expect(component.spotifyLoading()).toBe(false);

    expect(spotifyPlaybackMock.simulationMode()).toBe(true);
  });

  it('should update the UI after disconnecting Spotify', () => {
    startEditing();

    getDisconnectButton()?.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.app-container')?.textContent)
      .toContain('No music account connected');

    expect(getDisconnectButton()).toBeNull();
    expect(getConnectButton()).not.toBeNull();
  });

  it('should disable disconnect while the request is pending', () => {
    const response = new Subject<void>();

    spotifyServiceMock.disconnectSpotify.mockReturnValue(
      response.asObservable()
    );

    startEditing();

    getDisconnectButton()?.click();
    fixture.detectChanges();

    expect(component.spotifyLoading()).toBe(true);
    expect(getDisconnectButton()?.disabled).toBe(true);

    expect(spotifyPlaybackMock.simulationMode()).toBe(false);

    response.next();
    response.complete();

    fixture.detectChanges();

    expect(component.spotifyLoading()).toBe(false);
    expect(spotifyPlaybackMock.simulationMode()).toBe(true);
  });

  it('should prevent multiple simultaneous disconnections', () => {
    const response = new Subject<void>();

    spotifyServiceMock.disconnectSpotify.mockReturnValue(
      response.asObservable()
    );

    component.disconnectSpotify();
    component.disconnectSpotify();

    expect(spotifyServiceMock.disconnectSpotify)
      .toHaveBeenCalledTimes(1);

    expect(spotifyPlaybackMock.disconnect)
      .toHaveBeenCalledTimes(1);

    response.next();
    response.complete();
  });

  it('should disconnect playback before disconnecting Spotify', () => {
    component.disconnectSpotify();

    expect(
      spotifyPlaybackMock.disconnect.mock.invocationCallOrder[0]
    ).toBeLessThan(
      spotifyServiceMock.disconnectSpotify.mock.invocationCallOrder[0]
    );
  });

  it('should display an error when Spotify disconnection fails', () => {
    spotifyServiceMock.disconnectSpotify.mockReturnValue(
      throwError(() => new Error('Disconnection error'))
    );

    startEditing();

    getDisconnectButton()?.click();
    fixture.detectChanges();

    expect(component.spotifyStatus()).toBe('CONNECTED');
    expect(component.spotifyLoading()).toBe(false);

    expect(component.spotifyError())
      .toBe('Unable to disconnect Spotify');

    expect(spotifyPlaybackMock.simulationMode()).toBe(false);

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain('Unable to disconnect Spotify');
  });
});

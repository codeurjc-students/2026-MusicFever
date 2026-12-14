import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { Router } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';

import { Profile } from '../../../app/pages/profile/profile';
import { ActiveUser, UserDisplay } from '../../../app/model/user.model';
import { AuthService } from '../../../app/services/auth.services';
import { UserService } from '../../../app/services/user.services';
import { SpotifyConnectionStatus, SpotifyService } from '../../../app/services/spotify.services';
import { SpotifyPlaybackService } from '../../../app/services/spotify-playback.service';

describe('Profile', () => {
    let fixture: ComponentFixture<Profile>;
    let component: Profile;

    // Test user to display
    const user: UserDisplay = {
        username: 'Test user',
        profilePicture: 'test-user.jpg',
        email: 'test@example.com',
        accountCreatedDate: '2026-01-01',
        musicProvider: 'SPOTIFY'
    };

    const activeUser: ActiveUser = {
        username: user.username,
        profilePicture: user.profilePicture,
        isAdmin: false
    };

    // UserServiceMock
    const userServiceMock = {
        getProfile: vi.fn(),
        updateProfile: vi.fn(),
        getUserRooms: vi.fn()
    };

    // AuthServiceMock
    const authServiceMock = {
        currentUser: vi.fn(),
        setCurrentUser: vi.fn(),
        logout: vi.fn()
    };

    // RouterMock
    const routerMock = {
        navigate: vi.fn()
    };

    // SpotifyServiceMock
    const spotifyServiceMock = {
        getConnectionStatus: vi.fn(),
        connectSpotify: vi.fn(),
        disconnectSpotify: vi.fn()
    };

    // SpotifyPlaybackServiceMock
    const spotifyPlaybackMock = {
        disconnect: vi.fn(),
        simulationMode: signal(false)
    };

    beforeEach(async () => {
        vi.clearAllMocks();

        userServiceMock.getProfile.mockReturnValue(of(user));
        userServiceMock.getUserRooms.mockReturnValue(of([]));
        userServiceMock.updateProfile.mockReturnValue(of(user));

        authServiceMock.currentUser.mockReturnValue(activeUser);

        spotifyServiceMock.getConnectionStatus.mockReturnValue(of('CONNECTED'));
        spotifyServiceMock.disconnectSpotify.mockReturnValue(of(undefined));
        spotifyServiceMock.connectSpotify.mockReturnValue(throwError(() => new Error('Connection error')));

        spotifyPlaybackMock.simulationMode.set(false);

        await TestBed.configureTestingModule({
            imports: [Profile],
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
                    provide: Router,
                    useValue: routerMock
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

        fixture = TestBed.createComponent(Profile);
        component = fixture.componentInstance;

        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
    });

    // Test helpers

    function startEditing(): void {
        fixture.nativeElement.querySelector('.profile-container .purple-btn').click();
        fixture.detectChanges();
    }

    function getConnectButton(): HTMLButtonElement {
        return fixture.nativeElement.querySelector('#clickable');
    }

    function getDisconnectButton(): HTMLButtonElement {
        return fixture.nativeElement.querySelector('.app-container button');
    }

    /* Profile initialization */

    it('should load and display the user profile', () => {
        const element = fixture.nativeElement;

        expect(userServiceMock.getProfile).toHaveBeenCalledTimes(1);
        expect(element.querySelector('.profile-info').textContent).toContain('Test user');
        expect(element.querySelector('.profile-info').textContent).toContain('test@example.com');
        expect(element.querySelector('.profile-info').textContent).toContain('2026-01-01');
        expect(element.querySelector('#profile-picture').getAttribute('src')).toBe('test-user.jpg');
    });

    it('should load the user rooms on initialization', () => {
        expect(userServiceMock.getUserRooms).toHaveBeenCalledTimes(1);
        expect(component.rooms()).toEqual([]);
    });

    it('should load the Spotify connection status on initialization', () => {
        expect(spotifyServiceMock.getConnectionStatus).toHaveBeenCalledTimes(1);
        expect(component.spotifyStatus()).toBe('CONNECTED');
    });

    /* Profile editing */

    it('should enter edit mode with the current email', async () => {
        const element = fixture.nativeElement;

        startEditing();

        await fixture.whenStable();

        expect(element.querySelector('.profile-container h4').textContent).toContain('Edit Profile');
        expect(element.querySelector('input[type="email"]').value).toBe('test@example.com');
        expect(element.querySelector('.photo-btn').textContent).toContain('Change photo');
    });

    it('should preview the selected photo without saving it', async () => {
        const element = fixture.nativeElement;
        const file = new File(['test'], 'test-photo.png', { type: 'image/png' });

        startEditing();

        const photoInput: HTMLInputElement = element.querySelector('input[type="file"]');

        Object.defineProperty(photoInput, 'files', {
            value: [file]
        });

        photoInput.dispatchEvent(new Event('change'));

        await vi.waitFor(() => {
            fixture.detectChanges();

            expect(element.querySelector('#profile-picture').getAttribute('src')).toBe('data:image/png;base64,dGVzdA==');
        });

        expect(userServiceMock.updateProfile).not.toHaveBeenCalled();
    });

    it('should discard changes and restore the original profile picture', () => {
        const element = fixture.nativeElement;

        startEditing();

        component.draftEmail.setValue('changed@example.com');
        component.draftImage.set('data:image/png;base64,dGVzdA==');

        fixture.detectChanges();

        element.querySelector('.discard-btn').click();

        fixture.detectChanges();

        expect(element.querySelector('input[type="email"]')).toBeNull();
        expect(element.querySelector('.profile-info').textContent).toContain('test@example.com');
        expect(element.querySelector('#profile-picture').getAttribute('src')).toBe('test-user.jpg');
        expect(userServiceMock.updateProfile).not.toHaveBeenCalled();
    });

    it('should exit edit mode without updating the profile when nothing changed', () => {
        const element = fixture.nativeElement;

        startEditing();

        element.querySelector('.save-btn').click();

        fixture.detectChanges();

        expect(userServiceMock.updateProfile).not.toHaveBeenCalled();
        expect(element.querySelector('.profile-container h4').textContent).toContain('Your Profile');
    });

    it('should save the new email and photo and update the active user', async () => {
        const element = fixture.nativeElement;
        const draftImage = 'data:image/png;base64,dGVzdA==';

        const updatedUser: UserDisplay = {
            ...user,
            email: 'changed@example.com',
            profilePicture: 'updated-user.jpg'
        };

        userServiceMock.updateProfile.mockReturnValue(of(updatedUser));

        startEditing();

        await fixture.whenStable();

        const emailInput: HTMLInputElement = element.querySelector('input[type="email"]');

        emailInput.value = 'changed@example.com';
        emailInput.dispatchEvent(new Event('input', { bubbles: true }));

        component.draftImage.set(draftImage);

        fixture.detectChanges();

        element.querySelector('.save-btn').click();

        fixture.detectChanges();

        expect(userServiceMock.updateProfile).toHaveBeenCalledWith({
            email: 'changed@example.com',
            image: draftImage
        });

        expect(userServiceMock.updateProfile).toHaveBeenCalledTimes(1);

        expect(authServiceMock.setCurrentUser).toHaveBeenCalledWith({
            ...activeUser,
            profilePicture: updatedUser.profilePicture
        });

        expect(element.querySelector('.profile-info').textContent).toContain('changed@example.com');
        expect(element.querySelector('#profile-picture').getAttribute('src')).toBe('updated-user.jpg');
        expect(element.querySelector('input[type="email"]')).toBeNull();
    });

    it('should keep edit mode open when saving fails', () => {
        const element = fixture.nativeElement;
        const error = new Error('Update failed');
        const consoleErrorMock = vi.spyOn(console, 'error').mockImplementation(() => {});

        userServiceMock.updateProfile.mockReturnValue(throwError(() => error));

        try {
            startEditing();

            component.draftEmail.setValue('changed@example.com');

            fixture.detectChanges();

            element.querySelector('.save-btn').click();

            fixture.detectChanges();

            expect(consoleErrorMock).toHaveBeenCalledWith('Profile could not be saved', error);
            expect(element.querySelector('input[type="email"]')).not.toBeNull();
            expect(component.userProfile()).toEqual(user);
            expect(authServiceMock.setCurrentUser).not.toHaveBeenCalled();
        } finally {
            consoleErrorMock.mockRestore();
        }
    });

    it.each(['', 'invalid-email', 'test@'])('should disable saving when the email is invalid: %s', (email) => {
        startEditing();

        component.draftEmail.setValue(email);

        fixture.detectChanges();

        const button = fixture.nativeElement.querySelector('.save-btn');

        expect(component.draftEmail.invalid).toBe(true);
        expect(button.disabled).toBe(true);

        button.click();

        expect(userServiceMock.updateProfile).not.toHaveBeenCalled();
    });

    it('should mark the email as touched when attempting to save an invalid email', () => {
        startEditing();

        component.draftEmail.setValue('invalid-email');

        component.saveChanges();

        expect(component.draftEmail.touched).toBe(true);
        expect(component.isEditing).toBe(true);
        expect(userServiceMock.updateProfile).not.toHaveBeenCalled();
    });

    /* Profile actions */

    it('should log out when the logout button is clicked', () => {
        const button = fixture.nativeElement.querySelector('.logout-btn');

        button.click();

        expect(authServiceMock.logout).toHaveBeenCalledTimes(1);
    });

    it('should navigate to the analytics page when clicked', () => {
        const button = fixture.nativeElement.querySelector('.container .purple-btn');

        button.click();

        expect(routerMock.navigate).toHaveBeenCalledWith(['/stats']);
        expect(routerMock.navigate).toHaveBeenCalledTimes(1);
    });

    /* Spotify connection status */

    it('should display Spotify as connected', () => {
        const account = fixture.nativeElement.querySelector('.app-container');

        expect(component.spotifyStatus()).toBe('CONNECTED');
        expect(account.textContent).toContain('Spotify');
        expect(account.textContent).toContain('Connected');
        expect(account.querySelector('img').getAttribute('src')).toBe('/spotify.webp');
    });

    it('should display a message when no music account is connected', () => {
        component.spotifyStatus.set('DISCONNECTED');

        fixture.detectChanges();

        expect(fixture.nativeElement.querySelector('.app-container').textContent).toContain('No music account connected');
    });

    it('should display a warning when Spotify reconnection is required', () => {
        component.spotifyStatus.set('RECONNECT_REQUIRED');

        fixture.detectChanges();

        const account = fixture.nativeElement.querySelector('.app-container');

        expect(account.textContent).toContain('Spotify');
        expect(account.textContent).toContain('Reconnection required');
        expect(account.querySelector('mat-icon').textContent).toContain('warning');
    });

    it('should use the Spotify connection status instead of the user music provider', () => {
        expect(component.userProfile()?.musicProvider).toBe('SPOTIFY');

        component.spotifyStatus.set('DISCONNECTED');

        fixture.detectChanges();

        expect(fixture.nativeElement.querySelector('.app-container').textContent).toContain('No music account connected');
    });

    it.each(['CONNECTED', 'DISCONNECTED', 'RECONNECT_REQUIRED'] as SpotifyConnectionStatus[])('should update the Spotify status to %s', (status) => {
        spotifyServiceMock.getConnectionStatus.mockReturnValue(of(status));

        component.loadSpotifyStatus();

        expect(component.spotifyStatus()).toBe(status);
    });

    it('should display a loading message while fetching the Spotify status', () => {
        const response = new Subject<SpotifyConnectionStatus>();

        spotifyServiceMock.getConnectionStatus.mockReturnValue(response.asObservable());

        component.spotifyStatus.set(null);
        component.loadSpotifyStatus();

        fixture.detectChanges();

        expect(component.spotifyStatus()).toBeNull();
        expect(fixture.nativeElement.querySelector('.app-container').textContent).toContain('Loading...');

        response.next('CONNECTED');
        response.complete();

        fixture.detectChanges();

        expect(component.spotifyStatus()).toBe('CONNECTED');
        expect(fixture.nativeElement.querySelector('.app-container').textContent).toContain('Connected');
    });

    it('should display an error when the Spotify status cannot be loaded', () => {
        spotifyServiceMock.getConnectionStatus.mockReturnValue(throwError(() => new Error('Status error')));

        component.spotifyStatus.set(null);
        component.loadSpotifyStatus();

        fixture.detectChanges();

        expect(component.spotifyStatus()).toBeNull();
        expect(component.spotifyError()).toBe('Unable to load Spotify status');
        expect(fixture.nativeElement.querySelector('.app-container').textContent).toContain('Status unavailable');
        expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('Unable to load Spotify status');
    });

    /* Spotify connection controls */

    it.each(['CONNECTED', 'DISCONNECTED', 'RECONNECT_REQUIRED'] as SpotifyConnectionStatus[])('should hide Spotify connection controls outside edit mode for status %s', (status) => {
        component.spotifyStatus.set(status);

        fixture.detectChanges();

        expect(getConnectButton()).toBeNull();
        expect(getDisconnectButton()).toBeNull();
    });

    it('should display the disconnect button when editing a connected account', () => {
        startEditing();

        expect(getDisconnectButton()).not.toBeNull();
        expect(getDisconnectButton().textContent).toContain('Disconnect the account');
        expect(getConnectButton()).toBeNull();
    });

    it('should display the connect button when editing a disconnected account', () => {
        component.spotifyStatus.set('DISCONNECTED');

        startEditing();

        expect(getConnectButton()).not.toBeNull();
        expect(getConnectButton().textContent).toContain('Spotify');
        expect(fixture.nativeElement.querySelector('.profile-info').textContent).toContain('Link your account');
        expect(getDisconnectButton()).toBeNull();
    });

    it('should display the reconnect option when reconnection is required', () => {
        component.spotifyStatus.set('RECONNECT_REQUIRED');

        startEditing();

        expect(getConnectButton()).not.toBeNull();
        expect(fixture.nativeElement.querySelector('.profile-info').textContent).toContain('Reconnect your account');
        expect(getDisconnectButton()).toBeNull();
    });

    it('should hide connection controls when the Spotify status is unknown', () => {
        component.spotifyStatus.set(null);

        startEditing();

        expect(getConnectButton()).toBeNull();
        expect(getDisconnectButton()).toBeNull();
    });

    /* Spotify connection */

    it('should request Spotify authorization when the connect button is clicked', () => {
        const response = new Subject<{ authorizationUrl: string }>();

        spotifyServiceMock.connectSpotify.mockReturnValue(response.asObservable());

        component.spotifyStatus.set('DISCONNECTED');

        startEditing();

        getConnectButton().click();

        fixture.detectChanges();

        expect(spotifyServiceMock.connectSpotify).toHaveBeenCalledTimes(1);
        expect(component.spotifyLoading()).toBe(true);
        expect(getConnectButton().disabled).toBe(true);

        response.error(new Error('Connection error'));
    });

    it('should request Spotify authorization when reconnecting an account', () => {
        const response = new Subject<{ authorizationUrl: string }>();

        spotifyServiceMock.connectSpotify.mockReturnValue(response.asObservable());

        component.spotifyStatus.set('RECONNECT_REQUIRED');

        startEditing();

        getConnectButton().click();

        expect(spotifyServiceMock.connectSpotify).toHaveBeenCalledTimes(1);
        expect(component.spotifyLoading()).toBe(true);

        response.error(new Error('Connection error'));
    });

    it('should clear previous Spotify errors when starting a connection', () => {
        const response = new Subject<{ authorizationUrl: string }>();

        spotifyServiceMock.connectSpotify.mockReturnValue(response.asObservable());

        component.spotifyError.set('Previous error');

        component.connectSpotify();

        expect(component.spotifyError()).toBeNull();
        expect(component.spotifyLoading()).toBe(true);

        response.error(new Error('Connection error'));
    });

    it('should prevent multiple simultaneous Spotify connection requests', () => {
        const response = new Subject<{ authorizationUrl: string }>();

        spotifyServiceMock.connectSpotify.mockReturnValue(response.asObservable());

        component.connectSpotify();
        component.connectSpotify();

        expect(spotifyServiceMock.connectSpotify).toHaveBeenCalledTimes(1);
        expect(component.spotifyLoading()).toBe(true);

        response.error(new Error('Connection error'));
    });

    it('should display an error when Spotify authorization fails', () => {
        spotifyServiceMock.connectSpotify.mockReturnValue(throwError(() => new Error('Connection error')));

        component.spotifyStatus.set('DISCONNECTED');

        startEditing();

        getConnectButton().click();

        fixture.detectChanges();

        expect(component.spotifyLoading()).toBe(false);
        expect(component.spotifyStatus()).toBe('DISCONNECTED');
        expect(component.spotifyError()).toBe('Unable to connect Spotify');
        expect(getConnectButton().disabled).toBe(false);
        expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('Unable to connect Spotify');
    });

    /* Spotify authorization URL validation */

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
    ])('should reject an invalid Spotify authorization URL: %s', (authorizationUrl) => {
        spotifyServiceMock.connectSpotify.mockReturnValue(of({ authorizationUrl }));

        component.spotifyStatus.set('DISCONNECTED');

        startEditing();

        getConnectButton().click();

        fixture.detectChanges();

        expect(spotifyServiceMock.connectSpotify).toHaveBeenCalledTimes(1);
        expect(component.spotifyLoading()).toBe(false);
        expect(component.spotifyError()).toBe('Invalid Spotify authorization URL');
        expect(component.spotifyStatus()).toBe('DISCONNECTED');
        expect(getConnectButton().disabled).toBe(false);
        expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('Invalid Spotify authorization URL');
    });

    /* Spotify disconnection */

    it('should disconnect Spotify when the disconnect button is clicked', () => {
        startEditing();

        getDisconnectButton().click();

        fixture.detectChanges();

        expect(spotifyPlaybackMock.disconnect).toHaveBeenCalledTimes(1);
        expect(spotifyServiceMock.disconnectSpotify).toHaveBeenCalledTimes(1);
        expect(component.spotifyStatus()).toBe('DISCONNECTED');
        expect(component.spotifyLoading()).toBe(false);
        expect(component.spotifyError()).toBeNull();
    });

    it('should enable simulation mode after disconnecting Spotify', () => {
        expect(spotifyPlaybackMock.simulationMode()).toBe(false);

        component.disconnectSpotify();

        expect(spotifyPlaybackMock.simulationMode()).toBe(true);
    });

    it('should update the displayed account after disconnecting Spotify', () => {
        startEditing();

        getDisconnectButton().click();

        fixture.detectChanges();

        expect(fixture.nativeElement.querySelector('.app-container').textContent).toContain('No music account connected');
        expect(getDisconnectButton()).toBeNull();
        expect(getConnectButton()).not.toBeNull();
        expect(component.isEditing).toBe(true);
    });

    it('should disable the disconnect button while disconnection is in progress', () => {
        const response = new Subject<void>();

        spotifyServiceMock.disconnectSpotify.mockReturnValue(response.asObservable());

        startEditing();

        getDisconnectButton().click();

        fixture.detectChanges();

        expect(component.spotifyLoading()).toBe(true);
        expect(component.spotifyStatus()).toBe('CONNECTED');
        expect(getDisconnectButton().disabled).toBe(true);
        expect(spotifyPlaybackMock.simulationMode()).toBe(false);

        response.next();
        response.complete();

        fixture.detectChanges();

        expect(component.spotifyLoading()).toBe(false);
        expect(component.spotifyStatus()).toBe('DISCONNECTED');
        expect(spotifyPlaybackMock.simulationMode()).toBe(true);
    });

    it('should prevent multiple simultaneous Spotify disconnection requests', () => {
        const response = new Subject<void>();

        spotifyServiceMock.disconnectSpotify.mockReturnValue(response.asObservable());

        component.disconnectSpotify();
        component.disconnectSpotify();

        expect(spotifyServiceMock.disconnectSpotify).toHaveBeenCalledTimes(1);
        expect(spotifyPlaybackMock.disconnect).toHaveBeenCalledTimes(1);
        expect(component.spotifyLoading()).toBe(true);

        response.next();
        response.complete();
    });

    it('should clear previous Spotify errors when starting a disconnection', () => {
        const response = new Subject<void>();

        spotifyServiceMock.disconnectSpotify.mockReturnValue(response.asObservable());

        component.spotifyError.set('Previous error');

        component.disconnectSpotify();

        expect(component.spotifyError()).toBeNull();
        expect(component.spotifyLoading()).toBe(true);

        response.next();
        response.complete();
    });

    it('should disconnect the playback SDK before requesting Spotify disconnection', () => {
        component.disconnectSpotify();

        expect(spotifyPlaybackMock.disconnect.mock.invocationCallOrder[0]).toBeLessThan(spotifyServiceMock.disconnectSpotify.mock.invocationCallOrder[0]);
    });

    it('should display an error when Spotify disconnection fails', () => {
        spotifyServiceMock.disconnectSpotify.mockReturnValue(throwError(() => new Error('Disconnection error')));

        startEditing();

        getDisconnectButton().click();

        fixture.detectChanges();

        expect(component.spotifyLoading()).toBe(false);
        expect(component.spotifyStatus()).toBe('CONNECTED');
        expect(component.spotifyError()).toBe('Unable to disconnect Spotify');
        expect(spotifyPlaybackMock.simulationMode()).toBe(false);
        expect(getDisconnectButton().disabled).toBe(false);
        expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('Unable to disconnect Spotify');
    });

    /* Concurrent Spotify operations */

    it('should not disconnect Spotify while a connection request is in progress', () => {
        const response = new Subject<{ authorizationUrl: string }>();

        spotifyServiceMock.connectSpotify.mockReturnValue(response.asObservable());

        component.connectSpotify();
        component.disconnectSpotify();

        expect(spotifyServiceMock.disconnectSpotify).not.toHaveBeenCalled();
        expect(spotifyPlaybackMock.disconnect).not.toHaveBeenCalled();

        response.error(new Error('Connection error'));
    });

    it('should not connect Spotify while a disconnection request is in progress', () => {
        const response = new Subject<void>();

        spotifyServiceMock.disconnectSpotify.mockReturnValue(response.asObservable());

        component.disconnectSpotify();
        component.connectSpotify();

        expect(spotifyServiceMock.connectSpotify).not.toHaveBeenCalled();

        response.next();
        response.complete();
    });
});
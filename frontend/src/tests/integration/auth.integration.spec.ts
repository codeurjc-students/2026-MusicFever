import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of, Subject, throwError } from 'rxjs';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

import { AuthService } from '../../app/services/auth.services';
import { SpotifyConnectionStatus } from '../../app/services/spotify.services';
import { ActiveUser } from '../../app/model/user.model';

import { createAuthTestEnvironment, mockSpotifyPlayback, registerTestUser } from './support/auth-support';

describe('AuthService Integration', () => {
    let authService: AuthService;
    let environment: ReturnType<typeof createAuthTestEnvironment>;
    let spotify: ReturnType<typeof mockSpotifyPlayback>;

    const user: ActiveUser = {
        username: 'Test user',
        email: "Test Email",
        profilePicture: 'test-user.jpg',
        isAdmin: false
    };

    const secondUser: ActiveUser = {
        username: 'Second user',
        email: "Second email",
        profilePicture: 'second-user.jpg',
        isAdmin: false
    };

    beforeEach(() => {
        environment = createAuthTestEnvironment();

        TestBed.configureTestingModule({
            providers: environment.providers
        });

        authService = TestBed.inject(AuthService);
        spotify = mockSpotifyPlayback();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    async function authenticateUser(): Promise<ActiveUser> {
        const credentials = await registerTestUser(authService);

        environment.session.clear();

        const response = await firstValueFrom(authService.login(null, credentials.email, credentials.password));

        expect(response.status).toBe('SUCCESS');

        const authenticatedUser = await firstValueFrom(authService.getCurrentUser());

        expect(authenticatedUser).not.toBeNull();

        authService.setCurrentUser(authenticatedUser);

        await vi.waitFor(() => {
            expect(spotify.playback.simulationMode()).toBe(true);
        }, { timeout: 5000 });

        return authenticatedUser!;
    }

    /* Authentication */

    it('should initialize without an authenticated user', () => {
        expect(authService.currentUser()).toBeNull();
    });

    it('should authenticate a user and retrieve it from the real backend', async () => {
        const authenticatedUser = await authenticateUser();

        expect(authService.currentUser()).toEqual(authenticatedUser);
        expect(environment.session.cookies.has('AuthToken')).toBe(true);
    });

    it('should enable simulation mode for an authenticated user without Spotify', async () => {
        await authenticateUser();

        expect(spotify.playback.simulationMode()).toBe(true);
        expect(spotify.initialize).not.toHaveBeenCalled();
    });

    /* Spotify session initialization */

    it('should initialize Spotify when the authenticated user is connected', () => {
        const statusMock = vi.spyOn(spotify.spotifyService, 'getConnectionStatus').mockReturnValue(of('CONNECTED'));

        authService.setCurrentUser(user);

        expect(authService.currentUser()).toEqual(user);
        expect(statusMock).toHaveBeenCalledTimes(1);
        expect(spotify.playback.simulationMode()).toBe(false);
        expect(spotify.initialize).toHaveBeenCalledTimes(1);
    });

    it.each(['DISCONNECTED', 'RECONNECT_REQUIRED'] as SpotifyConnectionStatus[])('should enable simulation mode when the Spotify status is %s', (status) => {
        vi.spyOn(spotify.spotifyService, 'getConnectionStatus').mockReturnValue(of(status));

        authService.setCurrentUser(user);

        expect(spotify.playback.simulationMode()).toBe(true);
        expect(spotify.initialize).not.toHaveBeenCalled();
    });

    it('should enable simulation mode when the Spotify status request fails', () => {
        vi.spyOn(spotify.spotifyService, 'getConnectionStatus').mockReturnValue(throwError(() => new Error('Spotify unavailable')));

        authService.setCurrentUser(user);

        expect(authService.currentUser()).toEqual(user);
        expect(spotify.playback.simulationMode()).toBe(true);
        expect(spotify.initialize).not.toHaveBeenCalled();
    });

    it('should reset the previous playback and room context when setting a new user', () => {
        vi.spyOn(spotify.spotifyService, 'getConnectionStatus').mockReturnValue(of('CONNECTED'));

        spotify.playback.activeRoomId.set(7);
        spotify.playback.activeRoomRole.set('HOST');
        spotify.playback.simulationMode.set(true);

        authService.setCurrentUser(user);

        expect(authService.currentUser()).toEqual(user);
        expect(spotify.disconnect).toHaveBeenCalledTimes(1);
        expect(spotify.reset).toHaveBeenCalledTimes(1);
        expect(spotify.playback.activeRoomId()).toBeNull();
        expect(spotify.playback.activeRoomRole()).toBeNull();
        expect(spotify.playback.simulationMode()).toBe(false);
    });

    /* Current user updates */

    it('should update the profile picture without restarting Spotify for the same user', () => {
        const statusMock = vi.spyOn(spotify.spotifyService, 'getConnectionStatus').mockReturnValue(of('CONNECTED'));

        authService.setCurrentUser(user);

        vi.clearAllMocks();

        const updatedUser: ActiveUser = {
            ...user,
            profilePicture: 'updated-picture.jpg'
        };

        authService.setCurrentUser(updatedUser);

        expect(authService.currentUser()).toEqual(updatedUser);
        expect(statusMock).not.toHaveBeenCalled();
        expect(spotify.disconnect).not.toHaveBeenCalled();
        expect(spotify.initialize).not.toHaveBeenCalled();
        expect(spotify.reset).not.toHaveBeenCalled();
    });

    it('should preserve the active room when updating the same user', () => {
        vi.spyOn(spotify.spotifyService, 'getConnectionStatus').mockReturnValue(of('CONNECTED'));

        authService.setCurrentUser(user);

        spotify.playback.activeRoomId.set(7);
        spotify.playback.activeRoomRole.set('HOST');

        authService.setCurrentUser({
            ...user,
            profilePicture: 'updated-picture.jpg'
        });

        expect(spotify.playback.activeRoomId()).toBe(7);
        expect(spotify.playback.activeRoomRole()).toBe('HOST');
    });

    it('should reset Spotify when the authenticated user changes', () => {
        const statusMock = vi.spyOn(spotify.spotifyService, 'getConnectionStatus').mockReturnValue(of('CONNECTED'));

        authService.setCurrentUser(user);

        vi.clearAllMocks();

        authService.setCurrentUser(secondUser);

        expect(authService.currentUser()).toEqual(secondUser);
        expect(statusMock).toHaveBeenCalledTimes(1);
        expect(spotify.disconnect).toHaveBeenCalledTimes(1);
        expect(spotify.reset).toHaveBeenCalledTimes(1);
        expect(spotify.initialize).toHaveBeenCalledTimes(1);
    });

    it('should clear the playback context when the current user becomes null', () => {
        const statusMock = vi.spyOn(spotify.spotifyService, 'getConnectionStatus').mockReturnValue(of('DISCONNECTED'));

        authService.setCurrentUser(user);

        spotify.playback.activeRoomId.set(7);
        spotify.playback.activeRoomRole.set('HOST');

        vi.clearAllMocks();

        authService.setCurrentUser(null);

        expect(authService.currentUser()).toBeNull();
        expect(spotify.disconnect).toHaveBeenCalledTimes(1);
        expect(spotify.reset).toHaveBeenCalledTimes(1);
        expect(spotify.playback.activeRoomId()).toBeNull();
        expect(spotify.playback.activeRoomRole()).toBeNull();
        expect(spotify.playback.simulationMode()).toBe(false);
        expect(statusMock).not.toHaveBeenCalled();
        expect(spotify.initialize).not.toHaveBeenCalled();
    });

    /* Concurrent authentication sessions */

    it('should ignore a Spotify status response after the current user is cleared', () => {
        const response = new Subject<SpotifyConnectionStatus>();

        vi.spyOn(spotify.spotifyService, 'getConnectionStatus').mockReturnValue(response.asObservable());

        authService.setCurrentUser(user);
        authService.setCurrentUser(null);

        response.next('CONNECTED');
        response.complete();

        expect(authService.currentUser()).toBeNull();
        expect(spotify.initialize).not.toHaveBeenCalled();
        expect(spotify.playback.simulationMode()).toBe(false);
    });

    it('should ignore Spotify errors from a previous authentication session', () => {
        const response = new Subject<SpotifyConnectionStatus>();

        vi.spyOn(spotify.spotifyService, 'getConnectionStatus').mockReturnValue(response.asObservable());

        authService.setCurrentUser(user);
        authService.setCurrentUser(null);

        response.error(new Error('Previous session error'));

        expect(authService.currentUser()).toBeNull();
        expect(spotify.playback.simulationMode()).toBe(false);
        expect(spotify.initialize).not.toHaveBeenCalled();
    });

    it('should ignore a connected status belonging to a previous user', () => {
        const firstResponse = new Subject<SpotifyConnectionStatus>();
        const secondResponse = new Subject<SpotifyConnectionStatus>();

        vi.spyOn(spotify.spotifyService, 'getConnectionStatus').mockReturnValueOnce(firstResponse.asObservable()).mockReturnValueOnce(secondResponse.asObservable());

        authService.setCurrentUser(user);
        authService.setCurrentUser(secondUser);

        secondResponse.next('DISCONNECTED');
        secondResponse.complete();

        firstResponse.next('CONNECTED');
        firstResponse.complete();

        expect(authService.currentUser()).toEqual(secondUser);
        expect(spotify.playback.simulationMode()).toBe(true);
        expect(spotify.initialize).not.toHaveBeenCalled();
    });

    it('should ignore a disconnected status belonging to a previous user', () => {
        const firstResponse = new Subject<SpotifyConnectionStatus>();
        const secondResponse = new Subject<SpotifyConnectionStatus>();

        vi.spyOn(spotify.spotifyService, 'getConnectionStatus').mockReturnValueOnce(firstResponse.asObservable()).mockReturnValueOnce(secondResponse.asObservable());

        authService.setCurrentUser(user);
        authService.setCurrentUser(secondUser);

        secondResponse.next('CONNECTED');
        secondResponse.complete();

        firstResponse.next('DISCONNECTED');
        firstResponse.complete();

        expect(authService.currentUser()).toEqual(secondUser);
        expect(spotify.playback.simulationMode()).toBe(false);
        expect(spotify.initialize).toHaveBeenCalledTimes(1);
    });

    /* Logout */

    it('should log out using the real backend and clear the authenticated user', async () => {
        await authenticateUser();

        vi.clearAllMocks();

        authService.logout();

        await vi.waitFor(() => {
            expect(authService.currentUser()).toBeNull();
            expect(environment.routerMock.navigate).toHaveBeenCalledWith(['/']);
        }, { timeout: 5000 });

        expect(environment.session.cookies.has('AuthToken')).toBe(false);

        const currentUser = await firstValueFrom(authService.getCurrentUser());

        expect(currentUser).toBeNull();
    });

    it('should disconnect Spotify and clear the room context when logging out', async () => {
        await authenticateUser();

        spotify.playback.activeRoomId.set(7);
        spotify.playback.activeRoomRole.set('HOST');

        vi.clearAllMocks();

        authService.logout();

        await vi.waitFor(() => {
            expect(spotify.disconnect).toHaveBeenCalled();
            expect(authService.currentUser()).toBeNull();
            expect(environment.routerMock.navigate).toHaveBeenCalledWith(['/']);
        }, { timeout: 5000 });

        expect(spotify.reset).toHaveBeenCalledTimes(1);
        expect(spotify.playback.activeRoomId()).toBeNull();
        expect(spotify.playback.activeRoomRole()).toBeNull();
        expect(spotify.playback.simulationMode()).toBe(false);
    });

    it('should include the CSRF token and credentials when logging out', async () => {
        await authenticateUser();

        environment.session.requests.length = 0;

        authService.logout();

        await vi.waitFor(() => {
            expect(authService.currentUser()).toBeNull();
            expect(environment.routerMock.navigate).toHaveBeenCalledWith(['/']);
        }, { timeout: 5000 });

        const requests = environment.session.requests;
        const csrfRequest = requests.find(request => request.url.endsWith('/auth/csrf'));
        const logoutRequest = requests.find(request => request.url.endsWith('/auth/logout'));

        expect(csrfRequest).toBeDefined();
        expect(logoutRequest).toBeDefined();
        expect(logoutRequest?.method).toBe('POST');
        expect(logoutRequest?.headers.get('X-XSRF-TOKEN')).toBeTruthy();
        expect(logoutRequest?.withCredentials).toBe(true);
        expect(requests.indexOf(csrfRequest!)).toBeLessThan(requests.indexOf(logoutRequest!));
    });
});
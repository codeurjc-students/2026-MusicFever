import { TestBed } from '@angular/core/testing';
import { HttpRequest } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { describe, it, expect, beforeEach } from 'vitest';

import { SpotifyService } from '../../app/services/spotify.services';
import { AuthService } from '../../app/services/auth.services';

import { createAuthTestEnvironment, registerTestUser } from './support/auth-support.spec';

describe('SpotifyService Integration', () => {
    let service: SpotifyService;
    let authService: AuthService;
    let environment: ReturnType<typeof createAuthTestEnvironment>;

    const apiUrl = 'https://127.0.0.1:8443/api/v1/spotify';
    const csrfUrl = 'https://127.0.0.1:8443/api/v1/auth/csrf';

    const spotifyId = '1234567890123456789012';
    const deviceId = 'test-device';

    beforeEach(() => {
        environment = createAuthTestEnvironment();

        TestBed.configureTestingModule({
            providers: environment.providers
        });

        service = TestBed.inject(SpotifyService);
        authService = TestBed.inject(AuthService);
    });

    // Test helpers

    async function authenticate(): Promise<void> {
        await registerTestUser(authService);

        expect(environment.session.cookies.has('AuthToken')).toBe(true);

        environment.session.requests.length = 0;
    }

    function getRequest(endpoint: string): HttpRequest<unknown> {
        const request = environment.session.requests.find((request: HttpRequest<unknown>) => request.url === `${apiUrl}/${endpoint}`);

        expect(request).toBeDefined();

        return request!;
    }

    function expectCsrfProtection(request: HttpRequest<unknown>): void {
        const csrfRequest = environment.session.requests.find((request: HttpRequest<unknown>) => request.url === csrfUrl);

        expect(csrfRequest).toBeDefined();
        expect(csrfRequest?.method).toBe('GET');
        expect(csrfRequest?.withCredentials).toBe(true);
        expect(request.headers.get('X-XSRF-TOKEN')).toBeTruthy();
        expect(request.withCredentials).toBe(true);

        expect(environment.session.requests.indexOf(csrfRequest!)).toBeLessThan(environment.session.requests.indexOf(request));
    }

    /* Connection status */

    it('should retrieve the Spotify connection status from the real API', async () => {
        await authenticate();

        const status = await firstValueFrom(service.getConnectionStatus());

        expect(status).toBe('DISCONNECTED');
    });

    it('should report DISCONNECTED for a newly registered user', async () => {
        await authenticate();

        const status = await firstValueFrom(service.getConnectionStatus());

        expect(status).toBe('DISCONNECTED');
    });

    it('should retrieve the connection status using GET and credentials', async () => {
        await authenticate();

        await firstValueFrom(service.getConnectionStatus());

        const request = getRequest('status');

        expect(request.method).toBe('GET');
        expect(request.withCredentials).toBe(true);
        expect(request.headers.has('X-XSRF-TOKEN')).toBe(false);
        expect(environment.session.requests.length).toBe(1);
    });

    /* Spotify authorization */

    it('should retrieve a Spotify authorization URL from the real API', async () => {
        await authenticate();

        const response = await firstValueFrom(service.connectSpotify());

        expect(response.authorizationUrl).toBeTruthy();

        const url = new URL(response.authorizationUrl);

        expect(url.origin).toBe('https://accounts.spotify.com');
        expect(url.pathname).toBe('/authorize');
        expect(url.username).toBe('');
        expect(url.password).toBe('');
    });

    it('should include the OAuth authorization parameters', async () => {
        await authenticate();

        const response = await firstValueFrom(service.connectSpotify());
        const url = new URL(response.authorizationUrl);

        expect(url.searchParams.get('response_type')).toBe('code');
        expect(url.searchParams.get('client_id')).toBeTruthy();
        expect(url.searchParams.get('redirect_uri')).toBeTruthy();
        expect(url.searchParams.get('state')).toBeTruthy();
    });

    it('should request Spotify authorization using POST with an empty body', async () => {
        await authenticate();

        await firstValueFrom(service.connectSpotify());

        const request = getRequest('connect');

        expect(request.method).toBe('POST');
        expect(request.body).toEqual({});

        expectCsrfProtection(request);
    });

    it('should remain disconnected until the OAuth authorization is completed', async () => {
        await authenticate();

        await firstValueFrom(service.connectSpotify());

        const status = await firstValueFrom(service.getConnectionStatus());

        expect(status).toBe('DISCONNECTED');
    });

    /* Spotify disconnection */

    it('should disconnect Spotify using the real API', async () => {
        await authenticate();

        await firstValueFrom(service.disconnectSpotify());

        const status = await firstValueFrom(service.getConnectionStatus());

        expect(status).toBe('DISCONNECTED');
    });

    it('should allow disconnecting an already disconnected account', async () => {
        await authenticate();

        await firstValueFrom(service.disconnectSpotify());
        await firstValueFrom(service.disconnectSpotify());

        const status = await firstValueFrom(service.getConnectionStatus());

        expect(status).toBe('DISCONNECTED');
    });

    it('should disconnect Spotify using DELETE with CSRF protection', async () => {
        await authenticate();

        await firstValueFrom(service.disconnectSpotify());

        const request = getRequest('disconnect');

        expect(request.method).toBe('DELETE');

        expectCsrfProtection(request);
    });

    /* Spotify access token */

    it('should reject an access token request when Spotify is not connected', async () => {
        await authenticate();

        await expect(firstValueFrom(service.getAccessToken())).rejects.toMatchObject({
            status: 409,
            error: {
                message: 'SPOTIFY_NOT_CONNECTED'
            }
        });
    });

    it('should request the Spotify access token using POST with an empty body', async () => {
        await authenticate();

        await expect(firstValueFrom(service.getAccessToken())).rejects.toMatchObject({
            status: 409
        });

        const request = getRequest('token');

        expect(request.method).toBe('POST');
        expect(request.body).toEqual({});

        expectCsrfProtection(request);
    });

    /* Spotify playback */

    it('should reject playback when Spotify is not connected', async () => {
        await authenticate();

        await expect(firstValueFrom(service.playTrack(spotifyId, deviceId))).rejects.toMatchObject({
            status: 409,
            error: {
                message: 'SPOTIFY_NOT_CONNECTED'
            }
        });
    });

    it('should send the Spotify track ID and device ID in the request body', async () => {
        await authenticate();

        await expect(firstValueFrom(service.playTrack(spotifyId, deviceId))).rejects.toMatchObject({
            status: 409
        });

        const request = getRequest('play');

        expect(request.body).toEqual({
            spotifyId,
            deviceId
        });
    });

    it('should request playback using POST with CSRF protection', async () => {
        await authenticate();

        await expect(firstValueFrom(service.playTrack(spotifyId, deviceId))).rejects.toMatchObject({
            status: 409
        });

        const request = getRequest('play');

        expect(request.method).toBe('POST');

        expectCsrfProtection(request);
    });

    /* Playback request validation */

    it.each([
        '',
        'invalid',
        '123456789012345678901',
        '12345678901234567890123',
        '123456789012345678901!',
        'spotify:track:1234567890123456789012'
    ])('should reject playback with an invalid Spotify track ID: %s', async (invalidId: string) => {
        await authenticate();

        await expect(firstValueFrom(service.playTrack(invalidId, deviceId))).rejects.toMatchObject({
            status: 400
        });
    });

    it.each([
        '',
        ' ',
        '   '
    ])('should reject playback with an empty or blank device ID: "%s"', async (invalidDeviceId: string) => {
        await authenticate();

        await expect(firstValueFrom(service.playTrack(spotifyId, invalidDeviceId))).rejects.toMatchObject({
            status: 400
        });
    });

    /* Authentication restrictions */

    it('should reject connection status requests from unauthenticated users', async () => {
        await expect(firstValueFrom(service.getConnectionStatus())).rejects.toMatchObject({
            status: 401
        });
    });

    it('should reject Spotify authorization requests from unauthenticated users', async () => {
        await expect(firstValueFrom(service.connectSpotify())).rejects.toMatchObject({
            status: 401
        });
    });

    it('should reject Spotify disconnection requests from unauthenticated users', async () => {
        await expect(firstValueFrom(service.disconnectSpotify())).rejects.toMatchObject({
            status: 401
        });
    });

    it('should reject access token requests from unauthenticated users', async () => {
        await expect(firstValueFrom(service.getAccessToken())).rejects.toMatchObject({
            status: 401
        });
    });

    it('should reject playback requests from unauthenticated users', async () => {
        await expect(firstValueFrom(service.playTrack(spotifyId, deviceId))).rejects.toMatchObject({
            status: 401
        });
    });

    /* Authentication session isolation */

    it('should reject Spotify requests after losing the authentication session', async () => {
        await authenticate();

        const status = await firstValueFrom(service.getConnectionStatus());

        expect(status).toBe('DISCONNECTED');

        environment.session.clear();

        await expect(firstValueFrom(service.getConnectionStatus())).rejects.toMatchObject({
            status: 401
        });
    });
});
import { TestBed } from '@angular/core/testing';
import { HttpInterceptorFn, HttpRequest, HttpResponse, HttpErrorResponse, provideHttpClient, withInterceptors, withNoXsrfProtection } from '@angular/common/http';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { defer, firstValueFrom, of } from 'rxjs';
import { expect, vi } from 'vitest';
import { EMPTY } from 'rxjs';

import { SessionRefreshService } from '../../../app/services/session-refresh.service';
import { csrfInterceptor } from '../../../app/interceptors/csrf.interceptor';
import { AuthService } from '../../../app/services/auth.services';
import { SpotifyPlaybackService } from '../../../app/services/spotify-playback.service';
import { SpotifyService } from '../../../app/services/spotify.services';
import { RoomPlayerStateService } from '../../../app/services/room-player-state.services';

export function createBackendSession() {
    const backendOrigin = 'https://127.0.0.1:8443';

    const cookies = new Map<string, string>();
    const requests: HttpRequest<unknown>[] = [];

    const interceptor: HttpInterceptorFn = (req, next) => {
        if (!req.url.startsWith(`${backendOrigin}/`)) {
            return next(req);
        }

        return defer(async () => {
            requests.push(req);

            const headers = new Headers();

            for (const name of req.headers.keys()) {
                for (const value of req.headers.getAll(name) ?? []) {
                    headers.append(name, value);
                }
            }

            const contentType = req.detectContentTypeHeader();

            if (contentType && !headers.has('Content-Type')) {
                headers.set('Content-Type', contentType);
            }

            if (req.withCredentials && cookies.size > 0) {
                headers.set('Cookie', Array.from(cookies.entries()).map(([name, value]) => `${name}=${value}`).join('; '));
            }

            const response = await fetch(req.urlWithParams, {
                method: req.method,
                headers,
                body: ['GET', 'HEAD'].includes(req.method) ? undefined : req.serializeBody() as BodyInit | null,
                redirect: 'manual'
            });

            if (req.withCredentials) {
                for (const cookie of response.headers.getSetCookie()) {
                    const [pair, ...attributes] = cookie.split(';');
                    const separator = pair.indexOf('=');

                    if (separator === -1) continue;

                    const name = pair.slice(0, separator).trim();
                    const value = pair.slice(separator + 1);

                    const expired = attributes.some(attribute => {
                        const [key, ...parts] = attribute.trim().split('=');
                        const attributeValue = parts.join('=');

                        if (key.toLowerCase() === 'max-age') {
                            return Number(attributeValue) <= 0;
                        }

                        if (key.toLowerCase() === 'expires') {
                            return Date.parse(attributeValue) <= Date.now();
                        }

                        return false;
                    });

                    if (expired || !value) {
                        cookies.delete(name);
                    } else {
                        cookies.set(name, value);
                    }
                }
            }

            const text = await response.text();

            let body: unknown = null;

            if (text) {
                try {
                    body = JSON.parse(text);
                } catch {
                    body = text;
                }
            }

            if (!response.ok) {
                throw new HttpErrorResponse({
                    error: body,
                    status: response.status,
                    statusText: response.statusText,
                    url: req.urlWithParams
                });
            }

            return new HttpResponse({
                body,
                status: response.status,
                statusText: response.statusText,
                url: req.urlWithParams
            });
        });
    };

    return {
        interceptor,
        cookies,
        requests,
        clear(): void {
            cookies.clear();
            requests.length = 0;
        }
    };
}

export function createAuthTestEnvironment() {
    const session = createBackendSession();

    const routerMock = {
        navigate: vi.fn().mockResolvedValue(true),
        navigateByUrl: vi.fn().mockResolvedValue(true)
    };

    const providers = [
        provideHttpClient(withNoXsrfProtection(), withInterceptors([csrfInterceptor, session.interceptor])),
        {
            provide: Router,
            useValue: routerMock
        },
        {
            provide: ActivatedRoute,
            useValue: {
                snapshot: {
                    queryParamMap: convertToParamMap({}),
                    paramMap: convertToParamMap({})
                },
                queryParams: of({}),
                params: of({}),
                fragment: of(null),
                data: of({})
            }
        }
    ];

    return {
        session,
        routerMock,
        providers
    };
}

export function mockSpotifyPlayback() {
    const playback = TestBed.inject(SpotifyPlaybackService);
    const spotifyService = TestBed.inject(SpotifyService);
    const roomPlayerState = TestBed.inject(RoomPlayerStateService);

    const initialize = vi.spyOn(playback, 'initialize').mockResolvedValue(undefined);
    const disconnect = vi.spyOn(playback, 'disconnect').mockImplementation(() => {});
    const reset = vi.spyOn(roomPlayerState, 'reset');

    return {
        playback,
        spotifyService,
        roomPlayerState,
        initialize,
        disconnect,
        reset
    };
}

export function generateCredentials() {
    const uniqueId = crypto.randomUUID().replace(/-/g, '').slice(0, 20);

    return {
        username: `test_${uniqueId}`,
        email: `test_${uniqueId}@example.com`,
        password: 'TestPassword123!',
        confirm_password: 'TestPassword123!'
    };
}

export async function registerTestUser(authService: AuthService) {
    const credentials = generateCredentials();

    const response = await firstValueFrom(authService.register(credentials.username, credentials.email, credentials.password, credentials.confirm_password));

    expect(response.status).toBe('SUCCESS');

    return credentials;
}

export function mockAutomaticSessionRefresh() {
    const service = TestBed.inject(SessionRefreshService);

    return vi.spyOn(service, 'refreshIfNeeded')
        .mockReturnValue(EMPTY);
}
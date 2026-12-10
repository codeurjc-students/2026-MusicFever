import { ComponentFixture, TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

import { Login } from '../../app/auth/login/login';
import { Home } from '../../app/pages/home/home';
import { AuthService } from '../../app/services/auth.services';

import { createAuthTestEnvironment, mockSpotifyPlayback, registerTestUser } from './support/auth-support.spec'

describe('Login integration test', () => {
    let fixture: ComponentFixture<Login>;
    let component: Login;
    let authService: AuthService;

    let environment: ReturnType<typeof createAuthTestEnvironment>;
    let spotify: ReturnType<typeof mockSpotifyPlayback>;
    let credentials: Awaited<ReturnType<typeof registerTestUser>>;

    beforeEach(async () => {
        environment = createAuthTestEnvironment();

        await TestBed.configureTestingModule({
            imports: [Login, Home],
            providers: environment.providers
        }).compileComponents();

        authService = TestBed.inject(AuthService);
        spotify = mockSpotifyPlayback();

        credentials = await registerTestUser(authService);

        environment.session.clear();

        fixture = TestBed.createComponent(Login);
        component = fixture.componentInstance;

        fixture.detectChanges();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    function fillInput(selector: string, value: string): void {
        const input: HTMLInputElement = fixture.nativeElement.querySelector(selector);

        input.value = value;
        input.dispatchEvent(new Event('input', { bubbles: true }));
    }

    function submitForm(): void {
        fixture.detectChanges();

        const form: HTMLFormElement = fixture.nativeElement.querySelector('#login-form');

        form.dispatchEvent(new Event('submit', {
            bubbles: true,
            cancelable: true
        }));
    }

    async function waitForLogin(): Promise<void> {
        await vi.waitFor(() => {
            fixture.detectChanges();

            expect(authService.currentUser()?.username).toBe(credentials.username);
            expect(component.loading()).toBe(false);
            expect(environment.routerMock.navigateByUrl).toHaveBeenCalledWith('/');
            expect(spotify.playback.simulationMode()).toBe(true);
        }, { timeout: 5000 });

        fixture.detectChanges();
    }

    /* Login with email */

    it('should login with email using the real API', async () => {
        fillInput('input[type="email"]', credentials.email);
        fillInput('input[type="password"]', credentials.password);

        submitForm();

        await waitForLogin();

        expect(component.errorMessage()).toBe('');
        expect(fixture.nativeElement.querySelector('.login-error')).toBeNull();
        expect(environment.session.cookies.has('AuthToken')).toBe(true);
    });

    /* Login with username */

    it('should login with username using the real API', async () => {
        fixture.nativeElement.querySelector('.toggle').click();

        fixture.detectChanges();

        fillInput('input[autocomplete="username"]', credentials.username);
        fillInput('input[type="password"]', credentials.password);

        submitForm();

        await waitForLogin();

        expect(component.errorMessage()).toBe('');
        expect(environment.session.cookies.has('AuthToken')).toBe(true);
    });

    /* Authentication and Home */

    it('should display the authenticated user in Home after login', async () => {
        const response = await firstValueFrom(authService.login(null, credentials.email, credentials.password));

        expect(response.status).toBe('SUCCESS');
        expect(environment.session.cookies.has('AuthToken')).toBe(true);

        const user = await firstValueFrom(authService.getCurrentUser());

        expect(user).not.toBeNull();
        expect(user?.username).toBe(credentials.username);

        const homeFixture = TestBed.createComponent(Home);

        try {
            homeFixture.detectChanges();

            await vi.waitFor(() => {
                homeFixture.detectChanges();

                expect(authService.currentUser()?.username).toBe(credentials.username);
                expect(spotify.playback.simulationMode()).toBe(true);

                const title = homeFixture.nativeElement.querySelector('#title');

                expect(title).not.toBeNull();
                expect(title.textContent).toContain('Welcome back,');
                expect(title.textContent).toContain(credentials.username);
            }, { timeout: 5000 });
        } finally {
            homeFixture.destroy();
        }
    });

    /* CSRF protection */

    it('should include the CSRF token when submitting the login form', async () => {
        fillInput('input[type="email"]', credentials.email);
        fillInput('input[type="password"]', credentials.password);

        submitForm();

        await waitForLogin();

        const requests = environment.session.requests;
        const csrfRequest = requests.find(request => request.url.endsWith('/auth/csrf'));
        const loginRequest = requests.find(request => request.url.endsWith('/auth/login'));

        expect(csrfRequest).toBeDefined();
        expect(csrfRequest?.method).toBe('GET');
        expect(loginRequest).toBeDefined();
        expect(loginRequest?.headers.get('X-XSRF-TOKEN')).toBeTruthy();
        expect(loginRequest?.withCredentials).toBe(true);
        expect(requests.indexOf(csrfRequest!)).toBeLessThan(requests.indexOf(loginRequest!));
    });

    /* Spotify initialization */

    it('should enable simulation mode after login when Spotify is not connected', async () => {
        fillInput('input[type="email"]', credentials.email);
        fillInput('input[type="password"]', credentials.password);

        submitForm();

        await waitForLogin();

        expect(spotify.playback.simulationMode()).toBe(true);
        expect(spotify.initialize).not.toHaveBeenCalled();
        expect(spotify.disconnect).toHaveBeenCalled();
        expect(spotify.reset).toHaveBeenCalled();
    });
});
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

import { Register } from '../../app/auth/register/register';
import { Home } from '../../app/pages/home/home';
import { AuthService } from '../../app/services/auth.services';

import { createAuthTestEnvironment, mockSpotifyPlayback, generateCredentials } from './support/auth-support.spec';

describe('Register integration test', () => {
    let fixture: ComponentFixture<Register>;
    let component: Register;
    let authService: AuthService;

    let environment: ReturnType<typeof createAuthTestEnvironment>;
    let spotify: ReturnType<typeof mockSpotifyPlayback>;

    beforeEach(async () => {
        environment = createAuthTestEnvironment();

        await TestBed.configureTestingModule({
            imports: [Register, Home],
            providers: environment.providers
        }).compileComponents();

        authService = TestBed.inject(AuthService);
        spotify = mockSpotifyPlayback();

        fixture = TestBed.createComponent(Register);
        component = fixture.componentInstance;

        fixture.detectChanges();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    function fillInput(input: HTMLInputElement, value: string): void {
        input.value = value;
        input.dispatchEvent(new Event('input', { bubbles: true }));
    }

    function fillForm(user: ReturnType<typeof generateCredentials>): void {
        const username: HTMLInputElement = fixture.nativeElement.querySelector('input[autocomplete="username"]');
        const email: HTMLInputElement = fixture.nativeElement.querySelector('input[type="email"]');
        const passwords: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll('input[type="password"]');

        fillInput(username, user.username);
        fillInput(email, user.email);
        fillInput(passwords[0], user.password);
        fillInput(passwords[1], user.confirm_password);

        fixture.detectChanges();
    }

    function submitForm(): void {
        const form: HTMLFormElement = fixture.nativeElement.querySelector('#register-form');

        form.dispatchEvent(new Event('submit', {
            bubbles: true,
            cancelable: true
        }));
    }

    async function waitForRegistration(username: string): Promise<void> {
        await vi.waitFor(() => {
            fixture.detectChanges();

            expect(authService.currentUser()?.username).toBe(username);
            expect(component.loading()).toBe(false);
            expect(environment.routerMock.navigateByUrl).toHaveBeenCalledWith('/');
            expect(spotify.playback.simulationMode()).toBe(true);
        }, { timeout: 5000 });

        fixture.detectChanges();
    }

    /* Registration */

    it('should register a new user and display it in Home using the real API', async () => {
        const newUser = generateCredentials();

        fillForm(newUser);

        expect(component.registerForm.valid).toBe(true);

        submitForm();

        await waitForRegistration(newUser.username);

        expect(component.loading()).toBe(false);
        expect(component.errorMessage()).toBe('');
        expect(fixture.nativeElement.querySelector('.login-error')).toBeNull();
        expect(environment.session.cookies.has('AuthToken')).toBe(true);
        expect(authService.currentUser()?.username).toBe(newUser.username);

        const homeFixture = TestBed.createComponent(Home);

        try {
            homeFixture.detectChanges();

            await vi.waitFor(() => {
                homeFixture.detectChanges();

                const title = homeFixture.nativeElement.querySelector('#title');

                expect(title).not.toBeNull();
                expect(title.textContent).toContain('Welcome back,');
                expect(title.textContent).toContain(newUser.username);
            }, { timeout: 5000 });
        } finally {
            homeFixture.destroy();
        }
    });

    it('should reject registration when passwords do not match', async () => {
        await expect(firstValueFrom(authService.register('TestUser', 'test@example.com', 'TestPassword123!', 'DifferentPassword123!'))).rejects.toThrow('Passwords do not match');

        expect(environment.session.requests.length).toBe(0);
        expect(authService.currentUser()).toBeNull();
    });

    /* CSRF protection */

    it('should include the CSRF token when submitting the registration form', async () => {
        const newUser = generateCredentials();

        fillForm(newUser);
        submitForm();

        await waitForRegistration(newUser.username);

        const requests = environment.session.requests;
        const csrfRequest = requests.find(request => request.url.endsWith('/auth/csrf'));
        const registerRequest = requests.find(request => request.url.endsWith('/auth/register'));

        expect(csrfRequest).toBeDefined();
        expect(registerRequest).toBeDefined();
        expect(registerRequest?.method).toBe('POST');
        expect(registerRequest?.headers.get('X-XSRF-TOKEN')).toBeTruthy();
        expect(registerRequest?.withCredentials).toBe(true);
        expect(requests.indexOf(csrfRequest!)).toBeLessThan(requests.indexOf(registerRequest!));
    });

    /* Spotify initialization */

    it('should enable simulation mode for a newly registered user', async () => {
        const newUser = generateCredentials();

        fillForm(newUser);
        submitForm();

        await waitForRegistration(newUser.username);

        expect(spotify.playback.simulationMode()).toBe(true);
        expect(spotify.initialize).not.toHaveBeenCalled();
        expect(spotify.disconnect).toHaveBeenCalled();
        expect(spotify.reset).toHaveBeenCalled();
    });
});
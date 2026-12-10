import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpRequest } from '@angular/common/http';
import { firstValueFrom, Observable } from 'rxjs';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

import { Profile } from '../../app/pages/profile/profile';

import { AuthService } from '../../app/services/auth.services';
import { UserService } from '../../app/services/user.services';

import { createAuthTestEnvironment, mockSpotifyPlayback, registerTestUser, generateCredentials } from './support/auth-support.spec';

describe('UserService Integration', () => {
    let authService: AuthService;
    let userService: UserService;

    let environment: ReturnType<typeof createAuthTestEnvironment>;
    let spotify: ReturnType<typeof mockSpotifyPlayback>;
    let credentials: Awaited<ReturnType<typeof registerTestUser>>;

    const apiUrl = 'https://127.0.0.1:8443/api/v1/me';
    const csrfUrl = 'https://127.0.0.1:8443/api/v1/auth/csrf';

    const newProfilePicture = 'https://example.com/profile-picture.jpg';

    beforeEach(async () => {
        environment = createAuthTestEnvironment();

        await TestBed.configureTestingModule({
            imports: [Profile],
            providers: environment.providers
        }).compileComponents();

        authService = TestBed.inject(AuthService);
        userService = TestBed.inject(UserService);

        spotify = mockSpotifyPlayback();

        credentials = await registerTestUser(authService);

        expect(environment.session.cookies.has('AuthToken')).toBe(true);

        environment.session.requests.length = 0;
    });

    afterEach(() => {
        authService.setCurrentUser(null);

        environment.session.clear();

        vi.restoreAllMocks();
    });

    // Test helpers

    function getRequest(method: string, url: string): HttpRequest<unknown> {
        const request = environment.session.requests.find((request: HttpRequest<unknown>) => request.method === method && request.url === url);

        expect(request).toBeDefined();

        return request!;
    }

    function expectCsrfProtection(request: HttpRequest<unknown>): void {
        const csrfRequest = getRequest('GET', csrfUrl);

        expect(csrfRequest.withCredentials).toBe(true);
        expect(request.withCredentials).toBe(true);
        expect(request.headers.get('X-XSRF-TOKEN')).toBeTruthy();
        expect(environment.session.requests.indexOf(csrfRequest)).toBeLessThan(environment.session.requests.indexOf(request));
    }

    async function authenticateCurrentUser(): Promise<void> {
        const user = await firstValueFrom(authService.getCurrentUser());

        expect(user).not.toBeNull();

        authService.setCurrentUser(user);

        await vi.waitFor(() => {
            expect(spotify.playback.simulationMode()).toBe(true);
        }, { timeout: 5000 });
    }

    /* Profile retrieval */

    it('should retrieve the authenticated user profile using the real API', async () => {
        const profile = await firstValueFrom(userService.getProfile());

        expect(profile).not.toBeNull();
        expect(profile.username).toBe(credentials.username);
        expect(profile.email).toBe(credentials.email);
        expect(profile.accountCreatedDate).toBeTruthy();
    });

    it('should retrieve the profile using GET with credentials', async () => {
        await firstValueFrom(userService.getProfile());

        const request = getRequest('GET', `${apiUrl}/profile`);

        expect(request.withCredentials).toBe(true);
        expect(request.headers.has('X-XSRF-TOKEN')).toBe(false);
        expect(environment.session.requests.length).toBe(1);
    });

    /* Update email */

    it('should update the email address using the real API', async () => {
        const newEmail = generateCredentials().email;

        const profile = await firstValueFrom(userService.updateProfile({ email: newEmail }));

        expect(profile.username).toBe(credentials.username);
        expect(profile.email).toBe(newEmail);
    });

    it('should persist the updated email address in the backend', async () => {
        const newEmail = generateCredentials().email;

        await firstValueFrom(userService.updateProfile({ email: newEmail }));

        const profile = await firstValueFrom(userService.getProfile());

        expect(profile.email).toBe(newEmail);
    });

    it('should preserve the remaining profile information when updating the email', async () => {
        const initialProfile = await firstValueFrom(userService.getProfile());
        const newEmail = generateCredentials().email;

        const updatedProfile = await firstValueFrom(userService.updateProfile({ email: newEmail }));

        expect(updatedProfile.username).toBe(initialProfile.username);
        expect(updatedProfile.profilePicture).toBe(initialProfile.profilePicture);
        expect(updatedProfile.accountCreatedDate).toBe(initialProfile.accountCreatedDate);
        expect(updatedProfile.email).toBe(newEmail);
    });

    /* Update profile picture */

    it('should update the profile picture using the real API', async () => {
        const profile = await firstValueFrom(userService.updateProfile({ image: newProfilePicture }));

        expect(profile.username).toBe(credentials.username);
        expect(profile.profilePicture).toBe(newProfilePicture);
    });

    it('should persist the updated profile picture in the backend', async () => {
        await firstValueFrom(userService.updateProfile({ image: newProfilePicture }));

        const profile = await firstValueFrom(userService.getProfile());

        expect(profile.profilePicture).toBe(newProfilePicture);
    });

    it('should preserve the remaining profile information when updating the picture', async () => {
        const initialProfile = await firstValueFrom(userService.getProfile());

        const updatedProfile = await firstValueFrom(userService.updateProfile({ image: newProfilePicture }));

        expect(updatedProfile.username).toBe(initialProfile.username);
        expect(updatedProfile.email).toBe(initialProfile.email);
        expect(updatedProfile.accountCreatedDate).toBe(initialProfile.accountCreatedDate);
        expect(updatedProfile.profilePicture).toBe(newProfilePicture);
    });

    /* Update multiple profile fields */

    it('should update both the email and profile picture in the same request', async () => {
        const newEmail = generateCredentials().email;

        const updatedProfile = await firstValueFrom(userService.updateProfile({
            email: newEmail,
            image: newProfilePicture
        }));

        expect(updatedProfile.username).toBe(credentials.username);
        expect(updatedProfile.email).toBe(newEmail);
        expect(updatedProfile.profilePicture).toBe(newProfilePicture);

        const storedProfile = await firstValueFrom(userService.getProfile());

        expect(storedProfile).toEqual(updatedProfile);
    });

    /* Profile update request */

    it('should update the profile using PATCH with CSRF protection', async () => {
        const newEmail = generateCredentials().email;

        await firstValueFrom(userService.updateProfile({ email: newEmail }));

        const request = getRequest('PATCH', apiUrl);

        expectCsrfProtection(request);
    });

    it('should send the email address in the update request body', async () => {
        const newEmail = generateCredentials().email;

        await firstValueFrom(userService.updateProfile({ email: newEmail }));

        const request = getRequest('PATCH', apiUrl);

        expect(request.body).toEqual({
            email: newEmail,
            profilePicture: undefined
        });
    });

    it('should map the image property to profilePicture in the request body', async () => {
        await firstValueFrom(userService.updateProfile({ image: newProfilePicture }));

        const request = getRequest('PATCH', apiUrl);

        expect(request.body).toEqual({
            email: undefined,
            profilePicture: newProfilePicture
        });

        expect(request.body).not.toHaveProperty('image');
    });

    it('should send both updated fields in the request body', async () => {
        const newEmail = generateCredentials().email;

        await firstValueFrom(userService.updateProfile({
            email: newEmail,
            image: newProfilePicture
        }));

        const request = getRequest('PATCH', apiUrl);

        expect(request.body).toEqual({
            email: newEmail,
            profilePicture: newProfilePicture
        });

        expectCsrfProtection(request);
    });

    /* User rooms */

    it('should retrieve an empty room history for a newly registered user', async () => {
        const rooms = await firstValueFrom(userService.getUserRooms());

        expect(rooms).toEqual([]);
    });

    it('should retrieve user rooms using GET with credentials', async () => {
        await firstValueFrom(userService.getUserRooms());

        const request = getRequest('GET', `${apiUrl}/rooms`);

        expect(request.withCredentials).toBe(true);
        expect(request.headers.has('X-XSRF-TOKEN')).toBe(false);
        expect(environment.session.requests.length).toBe(1);
    });

    /* Authentication restrictions */

    const protectedOperations: [string, (service: UserService) => Observable<unknown>][] = [
        ['getProfile', service => service.getProfile()],
        ['updateProfile', service => service.updateProfile({ email: 'test@example.com' })],
        ['getUserRooms', service => service.getUserRooms()]
    ];

    it.each(protectedOperations)('should reject unauthenticated %s requests', async (_name, operation) => {
        environment.session.clear();

        await expect(firstValueFrom(operation(userService))).rejects.toMatchObject({
            status: 401
        });
    });

    /* User isolation */

    it('should retrieve different profiles for different authenticated users', async () => {
        const firstProfile = await firstValueFrom(userService.getProfile());

        const firstUserCookies = new Map<string, string>(environment.session.cookies);

        environment.session.clear();

        const secondCredentials = await registerTestUser(authService);
        const secondProfile = await firstValueFrom(userService.getProfile());

        expect(firstProfile.username).toBe(credentials.username);
        expect(secondProfile.username).toBe(secondCredentials.username);
        expect(secondProfile.email).toBe(secondCredentials.email);
        expect(secondProfile.username).not.toBe(firstProfile.username);

        environment.session.clear();

        for (const [name, value] of firstUserCookies) {
            environment.session.cookies.set(name, value);
        }

        const restoredProfile = await firstValueFrom(userService.getProfile());

        expect(restoredProfile).toEqual(firstProfile);
    });

    it('should not modify another user profile when updating the current user', async () => {
        const firstProfile = await firstValueFrom(userService.getProfile());

        const firstUserCookies = new Map<string, string>(environment.session.cookies);

        environment.session.clear();

        await registerTestUser(authService);

        const newEmail = generateCredentials().email;

        await firstValueFrom(userService.updateProfile({
            email: newEmail,
            image: newProfilePicture
        }));

        environment.session.clear();

        for (const [name, value] of firstUserCookies) {
            environment.session.cookies.set(name, value);
        }

        const restoredProfile = await firstValueFrom(userService.getProfile());

        expect(restoredProfile).toEqual(firstProfile);
    });

    /* Profile page integration */

    it('should load and display the user profile using the real API', async () => {
        await authenticateCurrentUser();

        const fixture: ComponentFixture<Profile> = TestBed.createComponent(Profile);

        try {
            fixture.detectChanges();

            await vi.waitFor(() => {
                fixture.detectChanges();

                expect(fixture.componentInstance.userProfile()).not.toBeNull();
                expect(fixture.componentInstance.userProfile()?.username).toBe(credentials.username);
            }, { timeout: 5000 });

            const profile = fixture.componentInstance.userProfile()!;

            expect(profile.email).toBe(credentials.email);
            expect(profile.accountCreatedDate).toBeTruthy();

            await fixture.whenStable();

            fixture.detectChanges();

            const element: HTMLElement = fixture.nativeElement;
            const fields = element.querySelectorAll('.profile-info dd');

            expect(fields.length).toBeGreaterThanOrEqual(3);
            expect(fields[0].textContent?.trim()).toBe(credentials.username);
            expect(fields[1].textContent?.trim()).toBe(credentials.email);
            expect(fields[2].textContent?.trim()).toBe(profile.accountCreatedDate);
            expect(element.querySelector('#profile-picture')?.getAttribute('src')).toBe(profile.profilePicture ?? '/image_not_found.png');
        } finally {
            fixture.destroy();
        }
    }, 15000);

    it('should display the updated email when loading the Profile page', async () => {
        const newEmail = generateCredentials().email;

        await firstValueFrom(userService.updateProfile({ email: newEmail }));

        await authenticateCurrentUser();

        const fixture: ComponentFixture<Profile> = TestBed.createComponent(Profile);

        try {
            fixture.detectChanges();

            await vi.waitFor(() => {
                fixture.detectChanges();

                expect(fixture.componentInstance.userProfile()?.email).toBe(newEmail);

                const fields = fixture.nativeElement.querySelectorAll('.profile-info dd');

                expect(fields[1]?.textContent?.trim()).toBe(newEmail);
            }, { timeout: 5000 });

            expect(fixture.componentInstance.userProfile()?.username).toBe(credentials.username);
        } finally {
            fixture.destroy();
        }
    }, 15000);

    it('should display the updated profile picture when loading the Profile page', async () => {
        await firstValueFrom(userService.updateProfile({ image: newProfilePicture }));

        await authenticateCurrentUser();

        const fixture: ComponentFixture<Profile> = TestBed.createComponent(Profile);

        try {
            fixture.detectChanges();

            await vi.waitFor(() => {
                fixture.detectChanges();

                expect(fixture.componentInstance.userProfile()?.profilePicture).toBe(newProfilePicture);
                expect(fixture.nativeElement.querySelector('#profile-picture')?.getAttribute('src')).toBe(newProfilePicture);
            }, { timeout: 5000 });
        } finally {
            fixture.destroy();
        }
    }, 15000);
});
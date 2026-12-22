import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatMenuHarness } from '@angular/material/menu/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { of } from 'rxjs';

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

import { TopHeader } from '../../../app/layout/top-header/top-header';
import { SearchService } from '../../../app/services/search.services';
import { AuthService } from '../../../app/services/auth.services';
import { QueueService } from '../../../app/services/queue.services';
import { ContactDialog } from '../../../app/components/dialogs/contact-dialog/contact-dialog';

describe('TopHeader', () => {
    let fixture: ComponentFixture<TopHeader>;
    let component: TopHeader;
    let router: Router;

    // Test user
    const user = {
        username: 'TestUser'
    };

    // AuthServiceMock
    const authServiceMock = {
        currentUser: signal<any>(null)
    };

    // MatDialogMock
    const dialogMock = {
        open: vi.fn()
    };

    // QueueServiceMock
    const queueServiceMock = {
        getTrackPlaying: vi.fn().mockReturnValue(of(null)),
        getUserQueue: vi.fn().mockReturnValue(of([])),
        hasPrevious: vi.fn().mockReturnValue(of(false))
    };

    beforeEach(async () => {
        vi.clearAllMocks();

        authServiceMock.currentUser.set(user);

        await TestBed.configureTestingModule({
            imports: [TopHeader],
            providers: [
                provideRouter([]),
                provideNoopAnimations(),
                {
                    provide: AuthService,
                    useValue: authServiceMock
                },
                {
                    provide: SearchService,
                    useValue: {
                        searchQuery: signal('')
                    }
                },
                {
                    provide: MatDialog,
                    useValue: dialogMock
                },
                {
                    provide: QueueService,
                    useValue: queueServiceMock
                }
            ]
        }).compileComponents();

        router = TestBed.inject(Router);
        vi.spyOn(router, 'navigate').mockResolvedValue(true);

        fixture = TestBed.createComponent(TopHeader);
        component = fixture.componentInstance;

        fixture.detectChanges();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    // Test helpers

    async function clickMenuItem(
        selector: string,
        text: RegExp
    ): Promise<void> {
        const loader = TestbedHarnessEnvironment.loader(fixture);

        const menu = await loader.getHarness(
            MatMenuHarness.with({ selector })
        );

        await menu.open();
        await menu.clickItem({ text });
    }

    /* General display */

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should display the mini player', () => {
        const miniPlayer =
            fixture.nativeElement.querySelector('app-mini-player');

        expect(miniPlayer).not.toBeNull();
    });

    it('should display the search bar', () => {
        const searchBar =
            fixture.nativeElement.querySelector('app-search-bar');

        expect(searchBar).not.toBeNull();
    });

    it('should display both components inside the container', () => {
        const container =
            fixture.nativeElement.querySelector('.container');

        expect(container).not.toBeNull();
        expect(container.querySelector('app-mini-player')).not.toBeNull();
        expect(container.querySelector('app-search-bar')).not.toBeNull();
    });

    it('should hide the mini player when unauthenticated', () => {
        authServiceMock.currentUser.set(null);
        fixture.detectChanges();

        expect(fixture.nativeElement.querySelector('app-mini-player'))
            .toBeNull();

        expect(fixture.nativeElement.querySelector('app-search-bar'))
            .not.toBeNull();
    });

    /* Profile */

    it('should display the profile button for an authenticated user', () => {
        const button = fixture.nativeElement.querySelector(
            'button[aria-label="Profile"]'
        );

        expect(button).not.toBeNull();

        expect(fixture.nativeElement.querySelector(
            'button[aria-label="Account"]'
        )).toBeNull();
    });

    it('should display the profile picture when available', () => {
        authServiceMock.currentUser.set({
            ...user,
            profilePicture: 'profile.jpg'
        });

        fixture.detectChanges();

        const image = fixture.nativeElement.querySelector(
            '.mobile-profile img'
        );

        expect(image).not.toBeNull();
        expect(image.getAttribute('src')).toBe('profile.jpg');
        expect(image.getAttribute('alt')).toBe('Profile picture');
    });

    it('should display the default profile icon when no picture is available', () => {
        const icon = fixture.nativeElement.querySelector(
            '.mobile-profile mat-icon'
        );

        expect(icon).not.toBeNull();
        expect(icon.textContent.trim()).toBe('person');

        expect(fixture.nativeElement.querySelector('.mobile-profile img'))
            .toBeNull();
    });

    it('should navigate to the profile when the profile button is clicked', () => {
        const button: HTMLButtonElement =
            fixture.nativeElement.querySelector('button[aria-label="Profile"]');

        button.click();

        expect(router.navigate).toHaveBeenCalledExactlyOnceWith(['/profile']);
    });

    /* Account menu */

    it('should display the account button when unauthenticated', () => {
        authServiceMock.currentUser.set(null);
        fixture.detectChanges();

        expect(fixture.nativeElement.querySelector(
            'button[aria-label="Account"]'
        )).not.toBeNull();

        expect(fixture.nativeElement.querySelector(
            'button[aria-label="Profile"]'
        )).toBeNull();
    });

    it('should navigate to login when the login menu item is clicked', async () => {
        authServiceMock.currentUser.set(null);
        fixture.detectChanges();

        await clickMenuItem(
            'button[aria-label="Account"]',
            /Log In/
        );

        expect(router.navigate).toHaveBeenCalledExactlyOnceWith(['/login']);
    });

    it('should navigate to register when the register menu item is clicked', async () => {
        authServiceMock.currentUser.set(null);
        fixture.detectChanges();

        await clickMenuItem(
            'button[aria-label="Account"]',
            /Register/
        );

        expect(router.navigate).toHaveBeenCalledExactlyOnceWith(['/register']);
    });

    /* More options menu */

    it('should display the more options button', () => {
        expect(fixture.nativeElement.querySelector(
            'button[aria-label="More options"]'
        )).not.toBeNull();
    });

    it('should navigate to the information page when How it works is clicked', async () => {
        await clickMenuItem(
            'button[aria-label="More options"]',
            /How it works/
        );

        expect(router.navigate).toHaveBeenCalledExactlyOnceWith(['/info']);
    });

    /* Contact dialog */

    it('should open the contact dialog with the authenticated user', async () => {
        await clickMenuItem(
            'button[aria-label="More options"]',
            /Contact us/
        );

        expect(dialogMock.open).toHaveBeenCalledExactlyOnceWith(
            ContactDialog,
            {
                width: '500px',
                maxWidth: '95vw',
                disableClose: true,
                data: user
            }
        );
    });

    it('should open the contact dialog for an anonymous user', async () => {
        authServiceMock.currentUser.set(null);
        fixture.detectChanges();

        await clickMenuItem(
            'button[aria-label="More options"]',
            /Contact us/
        );

        expect(dialogMock.open).toHaveBeenCalledExactlyOnceWith(
            ContactDialog,
            {
                width: '500px',
                maxWidth: '95vw',
                disableClose: true,
                data: null
            }
        );
    });
});
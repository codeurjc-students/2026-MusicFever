import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { firstValueFrom, from } from 'rxjs';
import { vi } from 'vitest';

import { PlayerComponent } from '../../app/components/player-component/player-component';
import { PlayerStateService } from '../../app/services/player-state.services';
import { QueueService } from '../../app/services/queue.services';
import { PlaylistService } from '../../app/services/playlist.services';
import { AuthService } from '../../app/services/auth.services';
import { SearchResponse } from '../../app/model/search.model';

describe('PlayerStateService integration test', () => {
  let fixture: ComponentFixture<PlayerComponent>;
  let playerState: PlayerStateService;
  let authService: AuthService;

  const apiUrl = 'https://localhost:8443/api/v1';

  // Cookie used only by the integration test
  let authCookie: string | null = null;

  // Forward authenticated queue requests to the real API
  const authInterceptor: HttpInterceptorFn = (req, next) => {
    if (req.url.startsWith(`${apiUrl}/queues`) && authCookie) {
      const cookie = authCookie;

      return from(
        (async () => {
          const headers: Record<string, string> = {
            Cookie: cookie
          };

          if (req.body !== null) {
            headers['Content-Type'] = 'application/json';
          }

          const response = await fetch(req.url, {
            method: req.method,
            headers,
            body: req.body === null
              ? undefined
              : JSON.stringify(req.body)
          });

          if (!response.ok) {
            throw new Error(
              `${req.method} ${req.url} failed: ${response.status}`
            );
          }

          const text = await response.text();

          return new HttpResponse({
            body: text ? JSON.parse(text) : null,
            status: response.status,
            url: req.url
          });
        })()
      );
    }

    return next(req);
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    authCookie = null;

    await TestBed.configureTestingModule({
      imports: [PlayerComponent],
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        {
          provide: PlaylistService,
          useValue: {}
        }
      ]
    }).compileComponents();

    authService = TestBed.inject(AuthService);
    playerState = TestBed.inject(PlayerStateService);
  });

  it('should play a track and update the player using the real API', async () => {
    // Generate unique credentials
    const uniqueId = crypto.randomUUID().replace(/-/g, '').slice(0, 20);

    const newUser = {
      username: `test_${uniqueId}`,
      email: `test_${uniqueId}@example.com`,
      password: 'TestPassword123!'
    };

    // Register the user using the real API
    const registration = await firstValueFrom(
      authService.register(
        newUser.username,
        newUser.email,
        newUser.password,
        newUser.password
      )
    );

    expect(registration.status).toBe('SUCCESS');

    // Login and capture the authentication cookie
    const loginResponse = await fetch(`${apiUrl}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        username: null,
        email: newUser.email,
        password: newUser.password
      })
    });

    expect(loginResponse.ok).toBe(true);
    expect((await loginResponse.json()).status).toBe('SUCCESS');

    const tokenCookie = loginResponse.headers.getSetCookie().find(
      cookie => cookie.startsWith('AuthToken=')
    );

    expect(tokenCookie).toBeDefined();
    authCookie = tokenCookie!.split(';')[0];

    // Import a track into the database
    const searchResponse = await fetch(
      `${apiUrl}/search/external-search?search=${encodeURIComponent('Blinding Lights')}`,
      {
        method: 'GET',
        headers: {
          Cookie: authCookie
        }
      }
    );

    if (!searchResponse.ok) {
        console.error(
            searchResponse.status,
            await searchResponse.clone().text()
        );
    }
    expect(
        searchResponse.ok,
        `${searchResponse.status}: ${await searchResponse.clone().text()}`
    ).toBe(true);

    const results: SearchResponse = await searchResponse.json();

    expect(results.tracks.length).toBeGreaterThan(0);

    const track = results.tracks[0];

    // Create the real player component
    fixture = TestBed.createComponent(PlayerComponent);

    try {
      fixture.detectChanges();

      // Verify initial state
      expect(playerState.currentTrack()).toBeNull();
      expect(playerState.isPlaying()).toBe(false);

      expect(fixture.nativeElement.querySelector('.info-frame .title').textContent)
        .toContain('---');

      // Play the track using the real QueueService
      playerState.playTrack(track.id);

      await vi.waitFor(() => {
        fixture.detectChanges();

        expect(playerState.currentTrack()).not.toBeNull();
        expect(playerState.isPlaying()).toBe(true);
      }, {
        timeout: 5000
      });

      // Verify that the player displays the track returned by the API
      const currentTrack = playerState.currentTrack();
      const element = fixture.nativeElement;

      expect(currentTrack).not.toBeNull();

      expect(element.querySelector('.info-frame .title').textContent)
        .toContain(currentTrack!.name);

      expect(element.querySelector('img').getAttribute('src'))
        .toBe(currentTrack!.album.bigImage.url);

      expect(element.querySelector('.info-frame .description').textContent)
        .toContain(currentTrack!.album.name);

      expect(element.querySelector('.duration-frame .description').textContent)
        .toContain(String(currentTrack!.duration));

      // Verify that the pause button is displayed
      const buttons = element.querySelectorAll('.player-button');

      expect(buttons[1].disabled).toBe(false);
      expect(buttons[1].textContent).toContain('pause');

      // Pause playback through the DOM
      buttons[1].click();
      fixture.detectChanges();

      expect(playerState.isPlaying()).toBe(false);
      expect(buttons[1].textContent).toContain('play_arrow');

      // Resume playback through the DOM
      buttons[1].click();
      fixture.detectChanges();

      expect(playerState.isPlaying()).toBe(true);
      expect(buttons[1].textContent).toContain('pause');
    } finally {
      fixture.destroy();
    }
  }, 30000);
});
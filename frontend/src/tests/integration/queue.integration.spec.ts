import { Component, input } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { firstValueFrom, from, of } from 'rxjs';
import { vi } from 'vitest';

import { Player } from '../../app/pages/player/player';
import { PlayerComponent } from '../../app/components/player-component/player-component';
import { PlaylistCard } from '../../app/components/cards/playlist-card/playlist-card';
import { TrackCard } from '../../app/components/cards/track-card/track-card';

import { Track } from '../../app/model/track.model';
import { Playlist } from '../../app/model/playlist.model';
import { SearchResponse } from '../../app/model/search.model';

import { AuthService } from '../../app/services/auth.services';
import { QueueService } from '../../app/services/queue.services';
import { PlaylistService } from '../../app/services/playlist.services';

// Child component stubs
@Component({
  selector: 'app-player-component',
  template: ''
})
class PlayerComponentStub {}

@Component({
  selector: 'app-playlist-card',
  template: '<p>{{ playlist().name }}</p>'
})
class PlaylistCardStub {
  playlist = input.required<Playlist>();
}

@Component({
  selector: 'app-track-card',
  template: '<p>{{ track().name }}</p>'
})
class TrackCardStub {
  track = input.required<Track>();
  mode = input(1);
}

describe('QueueService integration test', () => {
  let fixture: ComponentFixture<Player>;
  let authService: AuthService;
  let queueService: QueueService;

  const apiUrl = 'https://localhost:8443/api/v1';
  const routerMock = {
    url: '/player',
    navigate: vi.fn().mockResolvedValue(true)
  };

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

  // Other services are mocked to isolate queue integration
  const playlistServiceMock = {
    getUserPlaylists: vi.fn().mockReturnValue(of({
      content: [],
      totalElements: 0,
      totalPages: 0,
      number: 0,
      size: 10
    }))
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    authCookie = null;

    await TestBed.configureTestingModule({
      imports: [Player],
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        { provide: Router, useValue: routerMock },
        { provide: PlaylistService, useValue: playlistServiceMock }
      ]
    })
    .overrideComponent(Player, {
      remove: {
        imports: [PlayerComponent, PlaylistCard, TrackCard]
      },
      add: {
        imports: [
          PlayerComponentStub,
          PlaylistCardStub,
          TrackCardStub
        ]
      }
    })
    .compileComponents();

    authService = TestBed.inject(AuthService);
    queueService = TestBed.inject(QueueService);
  });

  it('should add a track to the queue and display it in Player using the real API', async () => {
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

    // Import tracks into the database using the real search API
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

    expect(track.id).toBeDefined();

    // Set the currently playing track
    await firstValueFrom(queueService.playTrack(track.id));

    // Add a track to the pending queue
    await firstValueFrom(queueService.addTrackToQueue(track.id));

    // Verify that the real API returns the queued track
    const queue = await firstValueFrom(queueService.getUserQueue());

    expect(queue.some(item => item.id === track.id))
      .toBe(true);

    // Enable the authenticated view
    authService.setCurrentUser({
      username: newUser.username,
      profilePicture: {
        width: 0,
        height: 0,
        url: ''
      }
    });

    // Create Player after authentication
    fixture = TestBed.createComponent(Player);

    try {
      // Initialize Player and load the queue from the real API
      fixture.detectChanges();

      await vi.waitFor(() => {
        fixture.detectChanges();

        expect(fixture.componentInstance.queue().some(
          item => item.id === track.id
        )).toBe(true);
      }, {
        timeout: 5000
      });

      // Verify that the queued track is displayed in the DOM
      const element = fixture.nativeElement;
      const displayedTracks = element.querySelectorAll('app-track-card');

      expect(displayedTracks.length)
        .toBeGreaterThan(0);

      const tracks: NodeListOf<HTMLElement> =
      element.querySelectorAll('app-track-card');

      expect(
        Array.from(tracks).some(
           item => item.textContent?.includes(track.name)
        )
      ).toBe(true);

      expect(element.querySelector('.empty-queue'))
        .toBeNull();

      expect(element.querySelector('.clear-queue-button'))
        .not.toBeNull();
    } finally {
      fixture.destroy();
      authService.setCurrentUser(null);
    }
  }, 30000);
});
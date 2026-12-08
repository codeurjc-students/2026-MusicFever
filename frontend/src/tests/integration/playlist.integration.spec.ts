import { Component, Input, input, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { firstValueFrom, from } from 'rxjs';
import { vi } from 'vitest';
import { By } from '@angular/platform-browser';

import { PlaylistSelector } from '../../app/components/playlist-selector/playlist-selector';
import { Player } from '../../app/pages/player/player';
import { PlayerComponent } from '../../app/components/player-component/player-component';
import { PlaylistCard } from '../../app/components/cards/playlist-card/playlist-card';
import { TrackCard } from '../../app/components/cards/track-card/track-card';

import { Playlist } from '../../app/model/playlist.model';
import { Track } from '../../app/model/track.model';

import { AuthService } from '../../app/services/auth.services';
import { PlaylistService } from '../../app/services/playlist.services';
import { PlayerStateService } from '../../app/services/player-state.services';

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
  @Input() selected = false;
  @Input() mode = 0;
}

@Component({
  selector: 'app-track-card',
  template: '<p>{{ track().name }}</p>'
})
class TrackCardStub {
  track = input.required<Track>();
  mode = input(1);
}

describe('PlaylistService integration test', () => {
  let fixture: ComponentFixture<Player>;
  let authService: AuthService;
  let playlistService: PlaylistService;

  const apiUrl = 'https://localhost:8443/api/v1';

  const routerMock = {
    url: '/player',
    navigate: vi.fn().mockResolvedValue(true)
  };

  // Cookie used only by the integration test
  let authCookie: string | null = null;

  // Forward authenticated playlist requests to the real API
  const authInterceptor: HttpInterceptorFn = (req, next) => {
    if (req.url.startsWith(`${apiUrl}/playlists`) && authCookie) {
      const cookie = authCookie;

      return from(
        (async () => {
          const headers: Record<string, string> = {
            Cookie: cookie
          };

          if (req.body !== null) {
            headers['Content-Type'] = 'application/json';
          }

          const url = new URL(req.url);

          req.params.keys().forEach(key => {
            req.params.getAll(key)?.forEach(value => {
              url.searchParams.append(key, value);
            });
          });

          const response = await fetch(url.toString(), {
            method: req.method,
            headers,
            body: req.body === null
              ? undefined
              : JSON.stringify(req.body)
          });

          if (!response.ok) {
            throw new Error(
              `${req.method} ${url} failed: ${response.status}`
            );
          }

          const text = await response.text();

          return new HttpResponse({
            body: text ? JSON.parse(text) : null,
            status: response.status,
            url: url.toString()
          });
        })()
      );
    }

    return next(req);
  };

  // PlayerStateServiceMock
  const playerStateMock = {
    queue: signal<Track[]>([]),
    loadPlayer: vi.fn(),
    clearQueue: vi.fn()
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    authCookie = null;
    playerStateMock.queue.set([]);

    await TestBed.configureTestingModule({
      imports: [Player],
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        {
          provide: Router,
          useValue: routerMock
        },
        {
          provide: PlayerStateService,
          useValue: playerStateMock
        }
      ]
    })
    .overrideComponent(Player, {
      remove: {
        imports: [PlayerComponent, TrackCard]
      },
      add: {
        imports: [
          PlayerComponentStub,
          TrackCardStub
        ]
      }
    })
    .overrideComponent(PlaylistSelector, {
      remove: {
        imports: [PlaylistCard]
      },
      add: {
        imports: [PlaylistCardStub]
      }
    })
    .compileComponents();

    authService = TestBed.inject(AuthService);
    playlistService = TestBed.inject(PlaylistService);
  });

  it('should create, display and delete a playlist using the real API', async () => {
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

    // Create a test playlist using the real PlaylistService
    const playlist: Playlist = {
      id: 0,
      name: `Test playlist ${uniqueId}`,
      description: 'Integration test playlist',
      creationDate: new Date().toISOString(),
      size: 0,
      image: {
        width: 0,
        height: 0,
        url: ''
      },
      tracks: []
    };

    await firstValueFrom(
      playlistService.addPlaylist(playlist)
    );

    // Verify that the playlist was stored in the real database
    const page = await firstValueFrom(
      playlistService.getUserPlaylists(0, 100)
    );

    const createdPlaylist = page.content.find(
      item => item.name === playlist.name
    );

    expect(createdPlaylist).toBeDefined();
    expect(createdPlaylist?.description).toBe(playlist.description);

    // Retrieve the saved playlist from the real API
    const savedPlaylist = await firstValueFrom(
      playlistService.getPlaylist(createdPlaylist!.id)
    );

    expect(savedPlaylist.id).toBe(createdPlaylist!.id);
    expect(savedPlaylist.name).toBe(playlist.name);
    expect(savedPlaylist.description).toBe(playlist.description);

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
      // Initialize Player and PlaylistSelector
      fixture.detectChanges();

      // Retrieve the PlaylistSelector child component
      const playlistSelectorElement = fixture.debugElement.query(
        By.directive(PlaylistSelector)
      );

      expect(playlistSelectorElement).not.toBeNull();

      const playlistSelector: PlaylistSelector =
        playlistSelectorElement.componentInstance;

      // Verify that personal playlists are loaded from the real API
      await vi.waitFor(() => {
        fixture.detectChanges();

        expect(
          playlistSelector.personalPlaylists().some(
            item => item.id === savedPlaylist.id
          )
        ).toBe(true);
      }, {
        timeout: 5000
      });

      // Verify that the playlist is displayed in the DOM
      const element: HTMLElement = fixture.nativeElement;

      const displayedPlaylists: NodeListOf<HTMLElement> =
        element.querySelectorAll('app-playlist-card');

      expect(displayedPlaylists.length)
        .toBeGreaterThan(0);

      expect(
        Array.from(displayedPlaylists).some(
          item => item.textContent?.includes(playlist.name)
        )
      ).toBe(true);

      expect(element.querySelector('mat-paginator'))
        .not.toBeNull();

      // Delete the playlist using the real API
      await firstValueFrom(
        playlistService.deletePlaylist(savedPlaylist.id)
      );

      // Verify that it no longer exists in the user's playlists
      const updatedPage = await firstValueFrom(
        playlistService.getUserPlaylists(0, 100)
      );

      expect(
        updatedPage.content.some(
          item => item.id === savedPlaylist.id
        )
      ).toBe(false);

      // Reload playlists in PlaylistSelector
      playlistSelector.getPersonalPlaylists();

      await vi.waitFor(() => {
        fixture.detectChanges();

        expect(
          playlistSelector.personalPlaylists().some(
            item => item.id === savedPlaylist.id
          )
        ).toBe(false);
      }, {
        timeout: 5000
      });

      // Verify that the deleted playlist disappears from the DOM
      const updatedPlaylists: NodeListOf<HTMLElement> =
        element.querySelectorAll('app-playlist-card');

      expect(
        Array.from(updatedPlaylists).some(
          item => item.textContent?.includes(playlist.name)
        )
      ).toBe(false);
    } finally {
      fixture.destroy();
      authService.setCurrentUser(null);
    }
  }, 30000);
});
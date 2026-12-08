
import { Component, input, output } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  provideHttpClient,
  withInterceptors,
  HttpInterceptorFn,
  HttpResponse
} from '@angular/common/http';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { SafeUrl } from '@angular/platform-browser';
import { firstValueFrom, from } from 'rxjs';
import { vi } from 'vitest';

import { Overview } from '../../app/pages/rooms/room-overview/overview';
import { PlayerComponent } from '../../app/components/player-component/player-component';
import { SearchComponent } from '../../app/components/search-component/search-component';
import { TrackCard } from '../../app/components/cards/track-card/track-card';
import { QRCodeComponent } from 'angularx-qrcode';

import { Room } from '../../app/model/room.model';
import { Playlist } from '../../app/model/playlist.model';
import { Track } from '../../app/model/track.model';
import { SearchResponse } from '../../app/model/search.model';

import { AuthService } from '../../app/services/auth.services';
import { RoomService } from '../../app/services/room.services';
import { PlaylistService } from '../../app/services/playlist.services';

// Child component stubs
@Component({
  selector: 'app-player-component',
  standalone: true,
  template: ''
})
class PlayerComponentStub {
  mode = input<number>(1);
  roomId = input<number>();
  showControls = input<boolean>(true);
  queueChanged = output<void>();

  refreshRoomControls = vi.fn();
  loadRoomCurrentTrack = vi.fn();
}

@Component({
  selector: 'app-search-component',
  standalone: true,
  template: ''
})
class SearchComponentStub {
  trackSelected = output<Track>();
}

@Component({
  selector: 'app-track-card',
  standalone: true,
  template: '<p>{{ track().name }}</p>'
})
class TrackCardStub {
  track = input.required<Track>();
  mode = input<number>(1);
}

@Component({
  selector: 'qrcode',
  standalone: true,
  template: ''
})
class QRCodeStub {
  qrdata = input<string>('');
  width = input<number>(0);
  colorDark = input<string>('');
  errorCorrectionLevel = input<string>('M');
  qrCodeURL = output<SafeUrl>();
}

describe('RoomService integration test', () => {
  let fixture: ComponentFixture<Overview>;
  let authService: AuthService;
  let roomService: RoomService;
  let playlistService: PlaylistService;

  const apiUrl = 'https://localhost:8443/api/v1';

  const routerMock = {
    navigate: vi.fn().mockResolvedValue(true)
  };

  const routeMock = {
    snapshot: {
      paramMap: convertToParamMap({})
    }
  };

  const snackBarMock = {
    open: vi.fn()
  };

  // Cookie used only by the integration test
  let authCookie: string | null = null;

  // Forward authenticated requests to the real API
  const authInterceptor: HttpInterceptorFn = (req, next) => {
    const authenticatedEndpoint =
      req.url.startsWith(`${apiUrl}/rooms`) ||
      req.url.startsWith(`${apiUrl}/playlists`);

    if (authenticatedEndpoint && authCookie) {
      const cookie = authCookie;

      return from(
        (async () => {
          const headers: Record<string, string> = {
            Cookie: cookie
          };

          if (req.body !== null) {
            headers['Content-Type'] = 'application/json';
          }

          const response = await fetch(req.urlWithParams, {
            method: req.method,
            headers,
            body: req.body === null
              ? undefined
              : JSON.stringify(req.body)
          });

          if (!response.ok) {
            throw new Error(
              `${req.method} ${req.urlWithParams} failed: ${response.status}`
            );
          }

          const text = await response.text();

          return new HttpResponse({
            body: text ? JSON.parse(text) : null,
            status: response.status,
            url: req.urlWithParams
          });
        })()
      );
    }

    return next(req);
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    authCookie = null;

    routeMock.snapshot.paramMap = convertToParamMap({});

    await TestBed.configureTestingModule({
      imports: [Overview],
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideNoopAnimations(),
        {
          provide: Router,
          useValue: routerMock
        },
        {
          provide: ActivatedRoute,
          useValue: routeMock
        },
        {
          provide: MatSnackBar,
          useValue: snackBarMock
        }
      ]
    })
    .overrideComponent(Overview, {
      remove: {
        imports: [
          QRCodeComponent,
          PlayerComponent,
          SearchComponent,
          TrackCard
        ]
      },
      add: {
        imports: [
          QRCodeStub,
          PlayerComponentStub,
          SearchComponentStub,
          TrackCardStub
        ]
      }
    })
    .compileComponents();

    authService = TestBed.inject(AuthService);
    roomService = TestBed.inject(RoomService);
    playlistService = TestBed.inject(PlaylistService);
  });

  it('should create a room, add a track and display its queue using the real API', async () => {
    // Generate unique credentials
    const uniqueId = crypto.randomUUID()
      .replace(/-/g, '')
      .slice(0, 20);

    const newUser = {
      username: `test_${uniqueId}`,
      email: `test_${uniqueId}@example.com`,
      password: 'TestPassword123!'
    };

    let createdRoom: Room | null = null;

    try {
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
      expect((await loginResponse.json()).status)
        .toBe('SUCCESS');

      const tokenCookie = loginResponse.headers.getSetCookie().find(
        cookie => cookie.startsWith('AuthToken=')
      );

      expect(tokenCookie).toBeDefined();

      authCookie = tokenCookie!.split(';')[0];

      // Import a track into the real database
      const searchResponse = await fetch(
        `${apiUrl}/search/external-search?search=${encodeURIComponent('Blinding Lights')}`,
        {
          method: 'GET',
          headers: {
            Cookie: authCookie
          }
        }
      );

      expect(searchResponse.ok).toBe(true);

      const searchResults: SearchResponse =
        await searchResponse.json();

      expect(searchResults.tracks.length)
        .toBeGreaterThan(0);

      const track = searchResults.tracks[0];

      expect(track.id).toBeDefined();

      // Create a playlist for the room
      const playlist: Playlist = {
        id: 0,
        name: `Test playlist ${uniqueId}`,
        description: 'Room integration test playlist',
        creationDate: new Date().toISOString(),
        size: 1,
        image: {
          width: 0,
          height: 0,
          url: ''
        },
        tracks: [track]
      };

      await firstValueFrom(
        playlistService.addPlaylist(playlist)
      );

      // Retrieve the playlist saved in the real database
      const playlists = await firstValueFrom(
        playlistService.getUserPlaylists(0, 100)
      );

      const savedPlaylist = playlists.content.find(
        item => item.name === playlist.name
      );

      expect(savedPlaylist).toBeDefined();

      // Create a room through the real RoomService
      createdRoom = await firstValueFrom(
        roomService.createRoom(savedPlaylist!)
      );

      expect(createdRoom).not.toBeNull();
      expect(createdRoom.code).toBeTruthy();
      expect(createdRoom.role).toBe('HOST');

      // Retrieve the room from the real API
      const room = await firstValueFrom(
        roomService.getRoom(createdRoom.code)
      );

      expect(room.id).toBe(createdRoom.id);
      expect(room.code).toBe(createdRoom.code);
      expect(room.role).toBe('HOST');
      expect(room.defaultPlaylist.id)
        .toBe(savedPlaylist!.id);

      // Verify that the room can be retrieved as active
      const activeRoom = await firstValueFrom(
        roomService.getActiveRoomCode()
      );

      expect(activeRoom?.code)
        .toBe(room.code);

      // Add the imported track to the room queue
      await firstValueFrom(
        roomService.addTrackAsHost(room.id, track)
      );

      // Verify the queue using the real API
      const queue = await firstValueFrom(
        roomService.getRoomQueue(room.id)
      );

      expect(queue.some(item => item.id === track.id))
        .toBe(true);

      // Initialize Overview with the real room code
      routeMock.snapshot.paramMap = convertToParamMap({
        code: room.code
      });

      fixture = TestBed.createComponent(Overview);

      fixture.detectChanges();

      // Wait until Overview loads the real room and queue
      await vi.waitFor(() => {
        fixture.detectChanges();

        expect(fixture.componentInstance.room()?.code)
          .toBe(room.code);

        expect(
          fixture.componentInstance.queue().some(
            item => item.id === track.id
          )
        ).toBe(true);
      }, {
        timeout: 5000
      });

      // Verify the room information in the DOM
      const element: HTMLElement = fixture.nativeElement;

      expect(element.querySelector('.room-header h2')?.textContent)
        .toContain(`Room ${room.code}`);

      expect(element.querySelector('.room-code')?.textContent)
        .toContain(room.code);

      expect(element.querySelector('.default-playlist')?.textContent)
        .toContain(savedPlaylist!.name);

      // Verify the list of tracks retrieved from the real API
      const displayedTracks: NodeListOf<HTMLElement> =
        element.querySelectorAll('app-track-card');

      expect(displayedTracks.length)
        .toBeGreaterThan(0);

      expect(
        Array.from(displayedTracks).some(
          item => item.textContent?.includes(track.name)
        )
      ).toBe(true);

      expect(element.querySelector('.empty-queue'))
        .toBeNull();

      expect(element.querySelector('#tab-name')?.textContent)
        .toContain(`${queue.length} songs`);

      // Verify that refreshing keeps the queue synchronized
      const refreshButton: HTMLButtonElement =
        element.querySelector('.queue-header button')!;

      refreshButton.click();

      await vi.waitFor(() => {
        fixture.detectChanges();

        expect(
          fixture.componentInstance.queue().some(
            item => item.id === track.id
          )
        ).toBe(true);
      }, {
        timeout: 5000
      });

      // Verify the participants endpoint
      const participants = await firstValueFrom(
        roomService.getParticipants(room.id, 0, 5)
      );

      expect(participants.content)
        .toBeDefined();

      expect(Array.isArray(participants.content))
        .toBe(true);
    } finally {
      // Destroy the component
      fixture?.destroy();

      // Close the test room when possible
      if (createdRoom) {
        try {
          await firstValueFrom(
            roomService.closeRoom(createdRoom.code)
          );
        } catch {
          // Preserve the original test result
        }
      }
    }
  }, 30000);
});
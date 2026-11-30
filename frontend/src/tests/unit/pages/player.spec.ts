import { Component, input, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { Player } from '../../../app/pages/player/player';
import { PlayerComponent } from '../../../app/components/player-component/player-component';
import { PlaylistCard } from '../../../app/components/cards/playlist-card/playlist-card';
import { TrackCard } from '../../../app/components/cards/track-card/track-card';

import { Playlist } from '../../../app/model/playlist.model';
import { Track } from '../../../app/model/track.model';

import { AuthService } from '../../../app/services/auth.services';
import { PlayerStateService } from '../../../app/services/player-state.services';
import { PlaylistService } from '../../../app/services/playlist.services';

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

describe('Player', () => {
  let fixture: ComponentFixture<Player>;
  let component: Player;

  // Test playlist
  const playlist: Playlist = {
    id: 1,
    name: 'Test playlist',
    description: 'Test description',
    creationDate: '2026-01-01',
    size: 12,
    image: {
      width: 200,
      height: 200,
      url: 'test-playlist.jpg'
    },
    tracks: []
  };

  // Test track
  const track: Track = {
    id: 1,
    name: 'Test track',
    number: 1,
    explicit: false,
    album: {
      id: 1,
      name: 'Test album',
      artists: [
        {
          id: 1,
          name: 'Test artist',
          smallImage: {
            width: 100,
            height: 100,
            url: 'test-artist.jpg'
          }
        }
      ],
      totalTracks: 12,
      releaseDate: '2026-01-01',
      smallImage: {
        width: 200,
        height: 200,
        url: 'test-album.jpg'
      }
    }
  };

  // RouterMock
  const routerMock = {
    url: '/player',
    navigate: vi.fn()
  };

  // AuthServiceMock
  const authServiceMock = {
    currentUser: signal({
      username: 'Test user',
      profilePicture: {
        width: 100,
        height: 100,
        url: 'test-user.jpg'
      }
    } as {
      username: string;
      profilePicture: {
        width: number;
        height: number;
        url: string;
      };
    } | null)
  };

  // PlayerStateServiceMock
  const playerStateMock = {
    queue: signal<Track[]>([]),
    loadPlayer: vi.fn(),
    clearQueue: vi.fn()
  };

  // PlaylistServiceMock
  const playlistServiceMock = {
    getUserPlaylists: vi.fn(),
    getGlobalPlaylists: vi.fn()
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    authServiceMock.currentUser.set({
      username: 'Test user',
      profilePicture: {
        width: 100,
        height: 100,
        url: 'test-user.jpg'
      }
    });

    playerStateMock.queue.set([]);

    playlistServiceMock.getUserPlaylists.mockReturnValue(of({
      content: [playlist],
      totalElements: 1,
      totalPages: 1,
      number: 0,
      size: 10
    }));

    playlistServiceMock.getGlobalPlaylists.mockReturnValue(of({
      content: [playlist],
      totalElements: 1,
      totalPages: 1,
      number: 0,
      size: 10
    }));

    await TestBed.configureTestingModule({
      imports: [Player],
      providers: [
        {
          provide: Router,
          useValue: routerMock
        },
        {
          provide: AuthService,
          useValue: authServiceMock
        },
        {
          provide: PlayerStateService,
          useValue: playerStateMock
        },
        {
          provide: PlaylistService,
          useValue: playlistServiceMock
        }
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

    fixture = TestBed.createComponent(Player);
    component = fixture.componentInstance;

    fixture.detectChanges();
  });

  it('should initialize the player and load personal playlists', () => {
    expect(playerStateMock.loadPlayer)
      .toHaveBeenCalledTimes(1);

    expect(playlistServiceMock.getUserPlaylists)
      .toHaveBeenCalledWith(0, 10);

    expect(playlistServiceMock.getUserPlaylists)
      .toHaveBeenCalledTimes(1);

    expect(component.selectedTab)
      .toBe('personal');
  });

  it('should display the personal playlists when authenticated', () => {
    const element = fixture.nativeElement;

    expect(element.querySelector('app-player-component'))
      .not.toBeNull();

    expect(element.querySelector('app-playlist-card').textContent)
      .toContain('Test playlist');

    expect(element.querySelector('mat-paginator'))
      .not.toBeNull();

    expect(component.personalTotalElements)
      .toBe(1);
  });

  it('should display the empty message when no personal playlists exist', () => {
    component.personalPlaylists.set([]);
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(element.textContent)
      .toContain("You haven't created any playlists yet");

    expect(element.querySelector('app-playlist-card'))
      .toBeNull();

    expect(element.querySelector('mat-paginator'))
      .toBeNull();
  });

  it('should load global playlists when the global tab is selected', () => {
    const tabs = fixture.nativeElement.querySelectorAll('a[mat-tab-link]');

    tabs[0].click();
    fixture.detectChanges();

    expect(component.selectedTab)
      .toBe('global');

    expect(playlistServiceMock.getGlobalPlaylists)
      .toHaveBeenCalledWith(0, 10);

    expect(playlistServiceMock.getGlobalPlaylists)
      .toHaveBeenCalledTimes(1);

    expect(component.globalPlaylists())
      .toEqual([playlist]);

    expect(fixture.nativeElement.querySelector('app-playlist-card').textContent)
      .toContain('Test playlist');
  });

  it('should display the empty message when no global playlists exist', () => {
    component.onTabChange('global');
    component.globalPlaylists.set([]);
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(element.textContent)
      .toContain('No playlists available');

    expect(element.querySelector('app-playlist-card'))
      .toBeNull();
  });

  it('should load personal playlists when returning to the personal tab', () => {
    component.onTabChange('global');

    component.onTabChange('personal');
    fixture.detectChanges();

    expect(component.selectedTab)
      .toBe('personal');

    expect(playlistServiceMock.getUserPlaylists)
      .toHaveBeenCalledTimes(2);

    expect(playlistServiceMock.getUserPlaylists)
      .toHaveBeenLastCalledWith(0, 10);
  });

  it('should not reload playlists when selecting the current tab', () => {
    component.onTabChange('personal');

    expect(playlistServiceMock.getUserPlaylists)
      .toHaveBeenCalledTimes(1);

    expect(playlistServiceMock.getGlobalPlaylists)
      .not.toHaveBeenCalled();
  });

  it('should update pagination when browsing personal playlists', () => {
    playlistServiceMock.getUserPlaylists.mockReturnValue(of({
      content: [playlist],
      totalElements: 25,
      totalPages: 3,
      number: 1,
      size: 10
    }));

    component.onPersonalPageChange({
      pageIndex: 1,
      pageSize: 10,
      length: 25
    });
    fixture.detectChanges();

    expect(playlistServiceMock.getUserPlaylists)
      .toHaveBeenCalledWith(1, 10);

    expect(component.personalPageIndex)
      .toBe(1);

    expect(component.personalTotalElements)
      .toBe(25);

    expect(component.personalPlaylists())
      .toEqual([playlist]);
  });

  it('should update pagination when browsing global playlists', () => {
    component.onTabChange('global');

    playlistServiceMock.getGlobalPlaylists.mockReturnValue(of({
      content: [playlist],
      totalElements: 25,
      totalPages: 3,
      number: 1,
      size: 10
    }));

    component.onGlobalPageChange({
      pageIndex: 1,
      pageSize: 10,
      length: 25
    });
    fixture.detectChanges();

    expect(playlistServiceMock.getGlobalPlaylists)
      .toHaveBeenCalledWith(1, 10);

    expect(component.globalPageIndex)
      .toBe(1);

    expect(component.globalTotalElements)
      .toBe(25);

    expect(component.globalPlaylists())
      .toEqual([playlist]);
  });

  it('should update the page size when pagination changes', () => {
    component.onPersonalPageChange({
      pageIndex: 0,
      pageSize: 20,
      length: 25
    });

    expect(component.personalPageSize)
      .toBe(20);

    expect(playlistServiceMock.getUserPlaylists)
      .toHaveBeenCalledWith(0, 20);
  });

  it('should display the empty queue message when no tracks exist', () => {
    const element = fixture.nativeElement;

    expect(element.querySelector('.empty-queue').textContent)
      .toContain('Empty queue!');

    expect(element.querySelector('app-track-card'))
      .toBeNull();

    expect(element.querySelector('.clear-queue-button'))
      .toBeNull();
  });

  it('should display queued tracks', () => {
    playerStateMock.queue.set([track]);
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(element.querySelector('app-track-card').textContent)
      .toContain('Test track');

    expect(element.querySelector('app-track-card').getAttribute('ng-reflect-mode'))
      .toBeNull();

    expect(element.querySelector('.empty-queue'))
      .toBeNull();

    expect(element.querySelector('.clear-queue-button'))
      .not.toBeNull();
  });

  it('should clear the queue when confirmed', () => {
    playerStateMock.queue.set([track]);
    fixture.detectChanges();

    const confirmMock = vi.fn().mockReturnValue(true);
    vi.stubGlobal('confirm', confirmMock);

    try {
      const button = fixture.nativeElement.querySelector('.clear-queue-button');

      button.click();

      expect(confirmMock)
        .toHaveBeenCalledWith('Are you sure you want to clear the queue?');

      expect(playerStateMock.clearQueue)
        .toHaveBeenCalledTimes(1);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('should not clear the queue when cancelled', () => {
    playerStateMock.queue.set([track]);
    fixture.detectChanges();

    const confirmMock = vi.fn().mockReturnValue(false);
    vi.stubGlobal('confirm', confirmMock);

    try {
      const button = fixture.nativeElement.querySelector('.clear-queue-button');

      button.click();

      expect(confirmMock)
        .toHaveBeenCalledTimes(1);

      expect(playerStateMock.clearQueue)
        .not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('should navigate to the playlist creation page when clicked', () => {
    const button = fixture.nativeElement.querySelector('.purple-btn');

    button.click();

    expect(routerMock.navigate)
      .toHaveBeenCalledWith(['/create-playlist']);

    expect(routerMock.navigate)
      .toHaveBeenCalledTimes(1);
  });

  it('should display restricted access when unauthenticated', () => {
    authServiceMock.currentUser.set(null);
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(element.querySelector('.restricted-access').textContent)
      .toContain('Unlock this feature');

    expect(element.querySelector('app-player-component'))
      .toBeNull();

    expect(element.querySelector('app-playlist-card'))
      .toBeNull();

    expect(element.querySelector('app-track-card'))
      .toBeNull();
  });

  it('should navigate to login when clicked', () => {
    authServiceMock.currentUser.set(null);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelectorAll(
      '.restricted-access button'
    )[0];

    button.click();

    expect(routerMock.navigate)
      .toHaveBeenCalledWith(['/login'], {
        queryParams: {
          returnUrl: '/player'
        }
      });

    expect(routerMock.navigate)
      .toHaveBeenCalledTimes(1);
  });

  it('should navigate to registration when clicked', () => {
    authServiceMock.currentUser.set(null);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelectorAll(
      '.restricted-access button'
    )[1];

    button.click();

    expect(routerMock.navigate)
      .toHaveBeenCalledWith(['/register'], {
        queryParams: {
          returnUrl: '/player'
        }
      });

    expect(routerMock.navigate)
      .toHaveBeenCalledTimes(1);
  });

  it('should handle an error when loading personal playlists', () => {
    const error = new Error('Playlist error');
    const consoleErrorMock = vi.spyOn(console, 'error')
      .mockImplementation(() => {});

    try {
      playlistServiceMock.getUserPlaylists.mockReturnValue(
        throwError(() => error)
      );

      component.getPersonalPlaylists();

      expect(consoleErrorMock)
        .toHaveBeenCalledWith(error);

      expect(component.personalPlaylists())
        .toEqual([playlist]);
    } finally {
      consoleErrorMock.mockRestore();
    }
  });
});
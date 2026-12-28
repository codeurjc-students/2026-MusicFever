import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { OverlayContainer } from '@angular/cdk/overlay';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';

import { TrackCard } from '../../../app/components/cards/track-card/track-card';
import { Track } from '../../../app/model/track.model';
import { Playlist } from '../../../app/model/playlist.model';
import { RoomTrack } from '../../../app/model/room.model';
import { ActiveUser } from '../../../app/model/user.model';

import { QueueService } from '../../../app/services/queue.services';
import { PlayerStateService } from '../../../app/services/player-state.services';
import { PlaylistService } from '../../../app/services/playlist.services';
import { AuthService } from '../../../app/services/auth.services';
import { SearchService } from '../../../app/services/search.services';

describe('TrackCard', () => {
  let fixture: ComponentFixture<TrackCard>;
  let component: TrackCard;
  let overlayContainer: OverlayContainer;

  // Test track to display
  const track: Track = {
    id: 1,
    name: 'Test track',
    number: 3,
    explicit: false,
    album: {
      id: 1,
      name: 'Test album',
      artists: [
        {
          id: 1,
          name: 'Test artist 1',
          smallImage: 'test-artist-1.jpg'
        },
        {
          id: 2,
          name: 'Test artist 2',
          smallImage:'test-artist-2.jpg'
        }
      ],
      totalTracks: 12,
      releaseDate: '2026-01-01',
      smallImage: 'test-album.jpg'
    }
  };

  // Test playlist
  const playlist: Playlist = {
    id: 1,
    name: 'Test playlist',
    description: 'Test description',
    creationDate: '2026-01-01',
    size: 12,
    image: 'test-playlist.jpg',
    tracks: []
  };

  // Test room track
  const roomTrack: RoomTrack = {
    id: 1,
    track,
    user: null,
    addedAt: '2026-01-01T10:30:00',
    playedAt: '2026-01-01T10:45:00',
    state: 'PLAYED'
  };

  // Test authenticated user
  const activeUser: ActiveUser = {
    username: 'Test user',
    email: 'Test email',
    profilePicture: 'test-user.jpg',
    isAdmin: false
  };

  // RouterMock
  const routerMock = {
    url: '/search',
    navigate: vi.fn()
  };

  // AuthServiceMock
  const authServiceMock = {
    currentUser: signal<ActiveUser | null>(activeUser)
  };

  // PlayerStateServiceMock
  const playerStateMock = {
    playTrack: vi.fn()
  };

  // QueueServiceMock
  const queueServiceMock = {
    addNextTrackToQueue: vi.fn(),
    addTrackToQueue: vi.fn()
  };

  // PlaylistServiceMock
  const playlistServiceMock = {
    getUserPlaylists: vi.fn(),
    addSongToPlaylist: vi.fn()
  };

  // SearchServiceMock
  const searchServiceMock = {
    searchQuery: signal('')
  };

  // MatSnackBarMock
  const snackBarMock = {
    open: vi.fn()
  };

  beforeEach(async () => {
    TestBed.resetTestingModule();
    vi.clearAllMocks();

    authServiceMock.currentUser.set(activeUser);
    searchServiceMock.searchQuery.set('');
    routerMock.url = '/search';

    queueServiceMock.addNextTrackToQueue.mockReturnValue(of({}));
    queueServiceMock.addTrackToQueue.mockReturnValue(of({}));

    playlistServiceMock.getUserPlaylists.mockReturnValue(of({
      content: [playlist],
      totalElements: 1,
      totalPages: 1,
      number: 0,
      size: 100
    }));

    playlistServiceMock.addSongToPlaylist.mockReturnValue(of({}));

    await TestBed.configureTestingModule({
      imports: [TrackCard],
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
          provide: QueueService,
          useValue: queueServiceMock
        },
        {
          provide: PlaylistService,
          useValue: playlistServiceMock
        },
        {
          provide: SearchService,
          useValue: searchServiceMock
        },
        {
          provide: MatSnackBar,
          useValue: snackBarMock
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(TrackCard);
    component = fixture.componentInstance;
    overlayContainer = TestBed.inject(OverlayContainer);

    fixture.componentRef.setInput('track', track);
    fixture.detectChanges();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  // General display

  it('should display the track information', () => {
    const element = fixture.nativeElement;

    expect(element.querySelector('#main-name').textContent
      .replace(/\s+/g, ' ').trim())
      .toBe('3. Test track');

    expect(element.querySelector('img').getAttribute('src'))
      .toBe('test-album.jpg');

    expect(element.querySelector('.info-container').textContent)
      .toContain('Test album');

    expect(element.querySelector('.info-container').textContent.replace(/\s+/g, ' '))
      .toContain('Test artist 1, Test artist 2');

    expect(element.querySelector('.tab-name').textContent)
      .toContain('Track');
  });

  // Mode 1: Search display

  it('should display the playback options in mode 1 when authenticated', () => {
    const element = fixture.nativeElement;

    expect(element.querySelectorAll('button.bubble').length)
      .toBe(4);

    expect(element.querySelector('#main-button').textContent)
      .toContain('play_arrow');

    expect(element.textContent)
      .toContain('playlist_play');

    expect(element.textContent)
      .toContain('queue_music');

    expect(element.textContent)
      .toContain('playlist_add');

    expect(element.querySelector('.login-button'))
      .toBeNull();
  });

  it('should display the login button in mode 1 when unauthenticated', () => {
    authServiceMock.currentUser.set(null);
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(element.querySelector('.login-button').textContent)
      .toContain('Log in to play');

    expect(element.querySelectorAll('button.bubble').length)
      .toBe(0);
  });

  it('should navigate to login when clicked', () => {
    authServiceMock.currentUser.set(null);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('.login-button');

    button.click();

    expect(routerMock.navigate)
      .toHaveBeenCalledWith(['/login'], {
        queryParams: {
          returnUrl: '/search'
        }
      });

    expect(routerMock.navigate)
      .toHaveBeenCalledTimes(1);
  });

  it('should play the track when clicked', () => {
    const button = fixture.nativeElement.querySelector('#main-button');

    button.click();

    expect(playerStateMock.playTrack)
      .toHaveBeenCalledWith(1);

    expect(playerStateMock.playTrack)
      .toHaveBeenCalledTimes(1);

    expect(snackBarMock.open)
      .toHaveBeenCalledWith('Playing Test track', 'OK', {
        duration: 3000
      });
  });

  it('should add the track next in the queue when clicked', () => {
    const button = fixture.nativeElement.querySelectorAll('button.bubble')[1];

    button.click();

    expect(queueServiceMock.addNextTrackToQueue)
      .toHaveBeenCalledWith(1);

    expect(queueServiceMock.addNextTrackToQueue)
      .toHaveBeenCalledTimes(1);

    expect(snackBarMock.open)
      .toHaveBeenCalledWith('Test track added next!', 'OK', {
        duration: 3000
      });
  });

  it('should add the track to the queue when clicked', () => {
    const button = fixture.nativeElement.querySelectorAll('button.bubble')[2];

    button.click();

    expect(queueServiceMock.addTrackToQueue)
      .toHaveBeenCalledWith(1);

    expect(queueServiceMock.addTrackToQueue)
      .toHaveBeenCalledTimes(1);

    expect(snackBarMock.open)
      .toHaveBeenCalledWith('Test track added to queue!', 'OK', {
        duration: 3000
      });
  });

  it('should handle an error when adding the track next in the queue', () => {
    const error = new Error('Queue error');
    const consoleErrorMock = vi.spyOn(console, 'error')
      .mockImplementation(() => {});

    try {
      queueServiceMock.addNextTrackToQueue.mockReturnValue(
        throwError(() => error)
      );

      fixture.nativeElement.querySelectorAll('button.bubble')[1].click();

      expect(consoleErrorMock)
        .toHaveBeenCalledWith('Error adding next track:', error);

      expect(snackBarMock.open)
        .not.toHaveBeenCalled();
    } finally {
      consoleErrorMock.mockRestore();
    }
  });

  it('should handle an error when adding the track to the queue', () => {
    const error = new Error('Queue error');
    const consoleErrorMock = vi.spyOn(console, 'error')
      .mockImplementation(() => {});

    try {
      queueServiceMock.addTrackToQueue.mockReturnValue(
        throwError(() => error)
      );

      fixture.nativeElement.querySelectorAll('button.bubble')[2].click();

      expect(consoleErrorMock)
        .toHaveBeenCalledWith('Error adding track to queue:', error);

      expect(snackBarMock.open)
        .not.toHaveBeenCalled();
    } finally {
      consoleErrorMock.mockRestore();
    }
  });

  it('should load the user playlists when the menu is opened', async () => {
    const button = fixture.nativeElement.querySelectorAll('button.bubble')[3];

    button.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(playlistServiceMock.getUserPlaylists)
      .toHaveBeenCalledWith(0, 100);

    expect(playlistServiceMock.getUserPlaylists)
      .toHaveBeenCalledTimes(1);

    expect(component.playlists())
      .toEqual([playlist]);

    expect(component.loadingPlaylists())
      .toBe(false);

    expect(overlayContainer.getContainerElement().textContent)
      .toContain('Test playlist');
  });

  it('should display the loading message while fetching playlists', async () => {
    const response = new Subject<any>();

    playlistServiceMock.getUserPlaylists.mockReturnValue(
      response.asObservable()
    );

    const button = fixture.nativeElement.querySelectorAll('button.bubble')[3];

    button.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(component.loadingPlaylists())
      .toBe(true);

    expect(overlayContainer.getContainerElement().textContent)
      .toContain('Loading...');

    response.next({
      content: [playlist],
      totalElements: 1,
      totalPages: 1,
      number: 0,
      size: 100
    });
    response.complete();

    fixture.detectChanges();

    expect(component.loadingPlaylists())
      .toBe(false);

    expect(overlayContainer.getContainerElement().textContent)
      .toContain('Test playlist');
  });

  it('should display a message when the user has no playlists', async () => {
    playlistServiceMock.getUserPlaylists.mockReturnValue(of({
      content: [],
      totalElements: 0,
      totalPages: 0,
      number: 0,
      size: 100
    }));

    const button = fixture.nativeElement.querySelectorAll('button.bubble')[3];

    button.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(component.playlists())
      .toEqual([]);

    expect(overlayContainer.getContainerElement().textContent)
      .toContain('No playlists yet');
  });

  it('should add the track to the selected playlist', () => {
    component.addToPlaylist(playlist);

    expect(playlistServiceMock.addSongToPlaylist)
      .toHaveBeenCalledWith(1, 1);

    expect(playlistServiceMock.addSongToPlaylist)
      .toHaveBeenCalledTimes(1);

    expect(snackBarMock.open)
      .toHaveBeenCalledWith('Test track added to Test playlist!', 'OK', {
        duration: 3000
      });
  });

  it('should handle an error when loading playlists', () => {
    const error = new Error('Playlist error');
    const consoleErrorMock = vi.spyOn(console, 'error')
      .mockImplementation(() => {});

    try {
      playlistServiceMock.getUserPlaylists.mockReturnValue(
        throwError(() => error)
      );

      component.loadPlaylists();

      expect(consoleErrorMock)
        .toHaveBeenCalledWith('Error loading playlists:', error);

      expect(component.loadingPlaylists())
        .toBe(false);

      expect(component.playlists())
        .toEqual([]);
    } finally {
      consoleErrorMock.mockRestore();
    }
  });

  it('should handle an error when adding the track to a playlist', () => {
    const error = new Error('Playlist error');
    const consoleErrorMock = vi.spyOn(console, 'error')
      .mockImplementation(() => {});

    try {
      playlistServiceMock.addSongToPlaylist.mockReturnValue(
        throwError(() => error)
      );

      component.addToPlaylist(playlist);

      expect(consoleErrorMock)
        .toHaveBeenCalledWith('Error adding track to playlist:', error);

      expect(snackBarMock.open)
        .not.toHaveBeenCalled();
    } finally {
      consoleErrorMock.mockRestore();
    }
  });

  // Mode 2: Queue display

  it('should hide all action buttons in mode 2', () => {
    fixture.componentRef.setInput('mode', 2);
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(element.querySelectorAll('button').length)
      .toBe(0);

    expect(element.querySelector('.tab-name'))
      .toBeNull();

    expect(element.querySelector('#main-name').textContent
      .replace(/\s+/g, ' ').trim())
      .toBe('Test track');
  });

  // Mode 3: Add to playlist

  it('should display the add button in mode 3', () => {
    fixture.componentRef.setInput('mode', 3);
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(element.querySelectorAll('button').length)
      .toBe(1);

    expect(element.querySelector('#main-button').textContent)
      .toContain('library_add');

    expect(element.querySelector('.tab-name'))
      .toBeNull();
  });

  it('should emit the track when the add button is clicked in mode 3', () => {
    fixture.componentRef.setInput('mode', 3);
    fixture.detectChanges();

    const addTrackMock = vi.fn();
    component.addTrack.subscribe(addTrackMock);

    const button = fixture.nativeElement.querySelector('#main-button');

    button.click();

    expect(addTrackMock)
      .toHaveBeenCalledWith(track);

    expect(addTrackMock)
      .toHaveBeenCalledTimes(1);
  });

  // Mode 4: Delete from playlist

  it('should display the delete button in mode 4', () => {
    fixture.componentRef.setInput('mode', 4);
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(element.querySelectorAll('button').length)
      .toBe(1);

    expect(element.querySelector('#main-button').textContent)
      .toContain('delete');

    expect(element.querySelector('.tab-name'))
      .toBeNull();
  });

  it('should emit the track when the delete button is clicked in mode 4', () => {
    fixture.componentRef.setInput('mode', 4);
    fixture.detectChanges();

    const deleteTrackMock = vi.fn();
    component.deleteTrack.subscribe(deleteTrackMock);

    const button = fixture.nativeElement.querySelector('#main-button');

    button.click();

    expect(deleteTrackMock)
      .toHaveBeenCalledWith(track);

    expect(deleteTrackMock)
      .toHaveBeenCalledTimes(1);
  });

  // Mode 5: Add to room queue
  it('should display the add button in mode 5', () => {
      fixture.componentRef.setInput('mode', 5);
      fixture.detectChanges();

      const element = fixture.nativeElement;

      expect(element.querySelectorAll('button').length).toBe(1);
      expect(element.querySelector('#main-button').textContent).toContain('library_add');
      expect(element.querySelector('.tab-name')).toBeNull();
  });

  it('should emit the track when the add button is clicked in mode 5', () => {
      fixture.componentRef.setInput('mode', 5);
      fixture.detectChanges();

      const addTrackMock = vi.fn();
      component.addTrack.subscribe(addTrackMock);

      const button = fixture.nativeElement.querySelector('#main-button');

      button.click();

      expect(addTrackMock).toHaveBeenCalledWith(track);
      expect(addTrackMock).toHaveBeenCalledTimes(1);
      expect(playerStateMock.playTrack).not.toHaveBeenCalled();
      expect(queueServiceMock.addTrackToQueue).not.toHaveBeenCalled();
  });

  // Mode 6: Room history display

  it('should display room track information without the track number', () => {
    fixture.componentRef.setInput('mode', 6);
    fixture.componentRef.setInput('roomTrack', roomTrack);
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(element.querySelector('#main-name').textContent.trim())
      .toBe('Test track');

    expect(element.querySelector('#main-name').textContent)
      .not.toContain('3.');

    expect(element.querySelector('img').getAttribute('src'))
      .toBe('test-album.jpg');

    expect(element.querySelector('.info-container').textContent)
      .toContain('Test album');

    expect(element.querySelector('.info-container').textContent.replace(/\s+/g, ' '))
      .toContain('Test artist 1, Test artist 2');
  });

  it('should display the added and played dates in mode 6', () => {
    fixture.componentRef.setInput('mode', 6);
    fixture.componentRef.setInput('roomTrack', roomTrack);
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(element.querySelector('.track-dates').textContent)
      .toContain('Added at 10:30');

    expect(element.querySelector('.track-dates').textContent)
      .toContain('Played at 10:45');

    expect(element.querySelector('.tab-name').textContent)
      .toContain('Played');
  });

  it('should display Not Played when the room track has not been played', () => {
    fixture.componentRef.setInput('mode', 6);
    fixture.componentRef.setInput('roomTrack', {
      ...roomTrack,
      playedAt: null,
      state: 'PENDING'
    });
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(element.querySelector('.tab-name').textContent)
      .toContain('Not Played');

    expect(element.querySelector('.track-dates').textContent)
      .toContain('Added at 10:30');

    expect(element.querySelector('.track-dates').textContent)
      .not.toContain('Played at');
  });

  it('should display the search button in mode 6', () => {
    fixture.componentRef.setInput('mode', 6);
    fixture.componentRef.setInput('roomTrack', roomTrack);
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(element.querySelectorAll('button.bubble').length)
      .toBe(1);

    expect(element.querySelector('button.bubble').textContent)
      .toContain('search');

    expect(element.querySelector('#main-button'))
      .toBeNull();
  });

  it('should navigate to search when clicked in mode 6', () => {
    fixture.componentRef.setInput('mode', 6);
    fixture.componentRef.setInput('roomTrack', roomTrack);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('button.bubble');

    button.click();

    expect(searchServiceMock.searchQuery())
      .toBe('Test track');

    expect(routerMock.navigate)
      .toHaveBeenCalledWith(['/search'], {
        queryParams: {
          search: 'Test track'
        }
      });

    expect(routerMock.navigate)
      .toHaveBeenCalledTimes(1);
  });

  it('should update the search query when selecting a different track', () => {
    fixture.componentRef.setInput('mode', 6);
    fixture.componentRef.setInput('roomTrack', roomTrack);
    fixture.componentRef.setInput('track', {
      ...track,
      id: 2,
      name: 'Second test track'
    });
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('button.bubble');

    button.click();

    expect(searchServiceMock.searchQuery())
      .toBe('Second test track');

    expect(routerMock.navigate)
      .toHaveBeenCalledWith(['/search'], {
        queryParams: {
          search: 'Second test track'
        }
      });
  });

  it('should hide room history details when roomTrack is null', () => {
    fixture.componentRef.setInput('mode', 6);
    fixture.componentRef.setInput('roomTrack', null);
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(element.querySelector('.room-track-details'))
      .toBeNull();

    expect(element.querySelector('.track-dates'))
      .toBeNull();

    expect(element.querySelector('.tab-name'))
      .toBeNull();

    expect(element.querySelectorAll('button').length)
      .toBe(0);

    expect(element.querySelector('#main-name').textContent.trim())
      .toBe('Test track');
  });

  it('should not display playback actions in mode 6', () => {
    fixture.componentRef.setInput('mode', 6);
    fixture.componentRef.setInput('roomTrack', roomTrack);
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(element.querySelector('#main-button'))
      .toBeNull();

    expect(element.textContent)
      .not.toContain('playlist_play');

    expect(element.textContent)
      .not.toContain('queue_music');

    expect(element.textContent)
      .not.toContain('playlist_add');

    expect(element.querySelector('.login-button'))
      .toBeNull();
  });


  // Mode 7: Track moderation

  it('should display an available track in mode 7', () => {
    fixture.componentRef.setInput('mode', 7);
    fixture.componentRef.setInput('blocked', false);
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;
    const status = element.querySelector('.track-status');
    const button = element.querySelector<HTMLButtonElement>('.moderation-button');

    expect(status?.textContent).toContain('Available');
    expect(status?.classList.contains('available')).toBe(true);
    expect(status?.classList.contains('blocked')).toBe(false);

    expect(button?.textContent).toContain('Block');
    expect(button?.textContent).toContain('block');
    expect(button?.classList.contains('block-button')).toBe(true);
    expect(button?.disabled).toBe(false);
  });

  it('should display a blocked track in mode 7', () => {
    fixture.componentRef.setInput('mode', 7);
    fixture.componentRef.setInput('blocked', true);
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;
    const status = element.querySelector('.track-status');
    const button = element.querySelector<HTMLButtonElement>('.moderation-button');

    expect(status?.textContent).toContain('Blocked');
    expect(status?.classList.contains('blocked')).toBe(true);
    expect(status?.classList.contains('available')).toBe(false);

    expect(button?.textContent).toContain('Unblock');
    expect(button?.textContent).toContain('lock_open');
    expect(button?.classList.contains('unblock-button')).toBe(true);
    expect(button?.disabled).toBe(false);
  });

  it('should emit the track when blocking it', () => {
    fixture.componentRef.setInput('mode', 7);
    fixture.componentRef.setInput('blocked', false);
    fixture.detectChanges();

    const addTrackMock = vi.fn();
    component.addTrack.subscribe(addTrackMock);

    const button: HTMLButtonElement =
      fixture.nativeElement.querySelector('.moderation-button');

    button.click();

    expect(addTrackMock).toHaveBeenCalledExactlyOnceWith(track);
  });

  it('should emit the track when unblocking it', () => {
    fixture.componentRef.setInput('mode', 7);
    fixture.componentRef.setInput('blocked', true);
    fixture.detectChanges();

    const addTrackMock = vi.fn();
    component.addTrack.subscribe(addTrackMock);

    const button: HTMLButtonElement = fixture.nativeElement.querySelector('.moderation-button');

    button.click();

    expect(addTrackMock).toHaveBeenCalledExactlyOnceWith(track);
  });

  it('should disable moderation while updating', () => {
    fixture.componentRef.setInput('mode', 7);
    fixture.componentRef.setInput('updating', true);
    fixture.detectChanges();

    const addTrackMock = vi.fn();
    component.addTrack.subscribe(addTrackMock);

    const button: HTMLButtonElement =
      fixture.nativeElement.querySelector('.moderation-button');

    expect(button.disabled).toBe(true);

    button.click();

    expect(addTrackMock).not.toHaveBeenCalled();
  });

  it('should enable moderation after updating finishes', () => {
    fixture.componentRef.setInput('mode', 7);
    fixture.componentRef.setInput('updating', true);
    fixture.detectChanges();

    const button: HTMLButtonElement = fixture.nativeElement.querySelector('.moderation-button');

    expect(button.disabled).toBe(true);

    fixture.componentRef.setInput('updating', false);
    fixture.detectChanges();

    expect(button.disabled).toBe(false);
  });

  it('should update the moderation status when blocked changes', () => {
    fixture.componentRef.setInput('mode', 7);
    fixture.componentRef.setInput('blocked', false);
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelector('.track-status')?.textContent).toContain('Available');

    fixture.componentRef.setInput('blocked', true);
    fixture.detectChanges();

    expect(element.querySelector('.track-status')?.textContent).toContain('Blocked');

    expect(element.querySelector('.moderation-button')?.textContent).toContain('Unblock');
  });

  it('should not display playback or playlist actions in mode 7', () => {
    fixture.componentRef.setInput('mode', 7);
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelectorAll('.moderation-button').length).toBe(1);
    expect(element.querySelectorAll('button.bubble').length).toBe(0);
    expect(element.querySelector('.login-button')).toBeNull();
    expect(element.querySelector('.tab-name')).toBeNull();
  });
});
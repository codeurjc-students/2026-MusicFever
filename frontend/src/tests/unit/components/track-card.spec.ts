import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { signal } from '@angular/core';

import { TrackCard } from '../../../app/components/cards/track-card/track-card';
import { Track } from '../../../app/model/track.model';
import { Playlist } from '../../../app/model/playlist.model';
import { QueueService } from '../../../app/services/queue.services';
import { PlayerStateService } from '../../../app/services/player-state.services';
import { PlaylistService } from '../../../app/services/playlist.services';
import { AuthService } from '../../../app/services/auth.services';

describe('TrackCard', () => {
  let fixture: ComponentFixture<TrackCard>;
  let component: TrackCard;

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
          smallImage: {
            width: 100,
            height: 100,
            url: 'test-artist-1.jpg'
          }
        },
        {
          id: 2,
          name: 'Test artist 2',
          smallImage: {
            width: 100,
            height: 100,
            url: 'test-artist-2.jpg'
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

  // RouterMock
  const routerMock = {
    url: '/search',
    navigate: vi.fn()
  };

  // AuthServiceMock
  const authServiceMock = {
    currentUser: signal<any>(null)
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

  // MatSnackBarMock
  const snackBarMock = {
    open: vi.fn()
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
          provide: MatSnackBar,
          useValue: snackBarMock
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(TrackCard);
    component = fixture.componentInstance;

    fixture.componentRef.setInput('track', track);
    fixture.detectChanges();
  });

  it('should display the track information', () => {
    const element = fixture.nativeElement;

    expect(element.querySelector('#main-name').textContent)
      .toContain('3. Test track');

    expect(element.querySelector('img').getAttribute('src'))
      .toBe('test-album.jpg');

    expect(element.querySelector('.info-container').textContent)
      .toContain('Test album');

    expect(element.querySelector('.info-container').textContent.replace(/\s+/g, ' '))
      .toContain('Test artist 1, Test artist 2');

    expect(element.querySelector('#tab-name').textContent)
      .toContain('Track');
  });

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

    const menu = document.querySelector('.playlist-menu');

    expect(menu?.textContent)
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

    expect(document.querySelector('.playlist-menu')?.textContent)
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

  it('should hide all action buttons in mode 2', () => {
    fixture.componentRef.setInput('mode', 2);
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(element.querySelectorAll('button').length)
      .toBe(0);

    expect(element.querySelector('#tab-name'))
      .toBeNull();

    expect(element.querySelector('#main-name').textContent)
      .toContain('Test track');
  });

  it('should display the add button in mode 3', () => {
    fixture.componentRef.setInput('mode', 3);
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(element.querySelectorAll('button').length)
      .toBe(1);

    expect(element.querySelector('#main-button').textContent)
      .toContain('library_add');

    expect(element.querySelector('#tab-name'))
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

  it('should display the delete button in mode 4', () => {
    fixture.componentRef.setInput('mode', 4);
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(element.querySelectorAll('button').length)
      .toBe(1);

    expect(element.querySelector('#main-button').textContent)
      .toContain('delete');

    expect(element.querySelector('#tab-name'))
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
});
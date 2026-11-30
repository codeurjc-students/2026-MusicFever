import { Component, input, output, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';

import { PlaylistEditor } from '../../../app/pages/playlist/playlist';
import { TrackCard } from '../../../app/components/cards/track-card/track-card';
import { SearchComponent } from '../../../app/components/search-component/search-component';

import { Playlist } from '../../../app/model/playlist.model';
import { Track } from '../../../app/model/track.model';
import { ActiveUser } from '../../../app/model/user.model';

import { PlaylistService } from '../../../app/services/playlist.services';
import { AuthService } from '../../../app/services/auth.services';

// Child component stubs
@Component({
  selector: 'app-track-card',
  template: `
    <p>{{ track().name }}</p>
    <button (click)="deleteTrack.emit(track())">Delete track</button>
  `
})
class TrackCardStub {
  track = input.required<Track>();
  mode = input(1);
  deleteTrack = output<Track>();
}

@Component({
  selector: 'app-search-component',
  template: ''
})
class SearchComponentStub {
  trackSelected = output<Track>();
}

describe('PlaylistEditor', () => {
  let fixture: ComponentFixture<PlaylistEditor>;
  let component: PlaylistEditor;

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

  // Test playlist
  const playlist: Playlist = {
    id: 1,
    name: 'Test playlist',
    description: 'Test description',
    creationDate: '2026-01-01',
    size: 1,
    image: {
      width: 200,
      height: 200,
      url: 'test-playlist.jpg'
    },
    tracks: [track]
  };

  // Test authenticated user
  const activeUser: ActiveUser = {
    username: 'Test user',
    profilePicture: {
      width: 100,
      height: 100,
      url: 'test-user.jpg'
    }
  };

  // RouterMock
  const routerMock = {
    url: '/create-playlist',
    navigate: vi.fn()
  };

  // ActivatedRouteMock
  const routeMock = {
    snapshot: {
      paramMap: convertToParamMap({})
    }
  };

  // AuthServiceMock
  const authServiceMock = {
    currentUser: signal<ActiveUser | null>(activeUser)
  };

  // PlaylistServiceMock
  const playlistServiceMock = {
    getPlaylist: vi.fn(),
    addPlaylist: vi.fn(),
    modifyPlaylist: vi.fn(),
    deletePlaylist: vi.fn()
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    routeMock.snapshot.paramMap = convertToParamMap({});
    authServiceMock.currentUser.set(activeUser);

    playlistServiceMock.getPlaylist.mockReturnValue(of(playlist));
    playlistServiceMock.addPlaylist.mockReturnValue(of({}));
    playlistServiceMock.modifyPlaylist.mockReturnValue(of({}));
    playlistServiceMock.deletePlaylist.mockReturnValue(of({}));

    await TestBed.configureTestingModule({
      imports: [PlaylistEditor],
      providers: [
        {
          provide: Router,
          useValue: routerMock
        },
        {
          provide: ActivatedRoute,
          useValue: routeMock
        },
        {
          provide: PlaylistService,
          useValue: playlistServiceMock
        },
        {
          provide: AuthService,
          useValue: authServiceMock
        }
      ]
    })
    .overrideComponent(PlaylistEditor, {
      remove: {
        imports: [TrackCard, SearchComponent]
      },
      add: {
        imports: [TrackCardStub, SearchComponentStub]
      }
    })
    .compileComponents();

    fixture = TestBed.createComponent(PlaylistEditor);
    component = fixture.componentInstance;

    fixture.detectChanges();
  });

  it('should display the playlist creation form when authenticated', () => {
    const element = fixture.nativeElement;

    expect(element.querySelector('h4').textContent)
      .toContain('Playlist Editor');

    expect(element.querySelector('img').getAttribute('src'))
      .toBe('/image_not_found.png');

    expect(element.querySelector('.purple-btn').textContent)
      .toContain('Create Playlist');

    expect(element.querySelector('.red-btn'))
      .toBeNull();

    expect(element.querySelector('.restricted-access'))
      .toBeNull();

    expect(component.playlist())
      .toBeNull();
  });

  it('should display restricted access when unauthenticated', () => {
    authServiceMock.currentUser.set(null);
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(element.querySelector('.restricted-access').textContent)
      .toContain('Unlock this feature');

    expect(element.querySelector('.restricted-access').textContent)
      .toContain('Log in or create an account');

    expect(element.querySelector('.lock-icon').textContent)
      .toContain('lock_outline');

    expect(element.querySelector('.restricted-access button').textContent)
      .toContain('Log in');

    expect(element.querySelectorAll('.restricted-access button')[1].textContent)
      .toContain('Create account');

    expect(element.querySelector('input[matInput]'))
      .toBeNull();

    expect(element.querySelector('app-search-component'))
      .toBeNull();

    expect(element.querySelector('.purple-btn'))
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
          returnUrl: '/create-playlist'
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
          returnUrl: '/create-playlist'
        }
      });

    expect(routerMock.navigate)
      .toHaveBeenCalledTimes(1);
  });

  it('should load an existing playlist when an ID is provided', () => {
    routeMock.snapshot.paramMap = convertToParamMap({ id: '1' });

    component.ngOnInit();
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(playlistServiceMock.getPlaylist)
      .toHaveBeenCalledWith(1);

    expect(playlistServiceMock.getPlaylist)
      .toHaveBeenCalledTimes(1);

    expect(component.playlist())
      .toEqual(playlist);

    expect(component.name)
      .toBe('Test playlist');

    expect(component.description)
      .toBe('Test description');

    expect(component.tracks())
      .toEqual([track]);

    expect(element.querySelector('img').getAttribute('src'))
      .toBe('test-playlist.jpg');

    expect(element.querySelector('.purple-btn').textContent)
      .toContain('Update Playlist');

    expect(element.querySelector('.red-btn'))
      .not.toBeNull();
  });

  it('should display the empty tracklist message', async () => {
    const panel = fixture.nativeElement.querySelector(
      'mat-expansion-panel-header'
    );

    panel.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent)
      .toContain('No tracks added yet.');

    expect(fixture.nativeElement.querySelector('app-track-card'))
      .toBeNull();

    expect(fixture.nativeElement.querySelector('mat-panel-description').textContent)
      .toContain('0 tracks');
  });

  it('should add a track to the playlist', async () => {
    const search = fixture.debugElement.query(
      By.directive(SearchComponentStub)
    ).componentInstance as SearchComponentStub;

    search.trackSelected.emit(track);
    fixture.detectChanges();

    expect(component.tracks())
      .toEqual([track]);

    expect(fixture.nativeElement.querySelector('mat-panel-description').textContent)
      .toContain('1 tracks');

    fixture.nativeElement.querySelector('mat-expansion-panel-header').click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('app-track-card').textContent)
      .toContain('Test track');
  });

  it('should delete a track from the playlist', async () => {
    component.tracks.set([track]);
    fixture.detectChanges();

    fixture.nativeElement.querySelector('mat-expansion-panel-header').click();
    fixture.detectChanges();
    await fixture.whenStable();

    const button = fixture.nativeElement.querySelector(
      'app-track-card button'
    );

    button.click();
    fixture.detectChanges();

    expect(component.tracks())
      .toEqual([]);

    expect(fixture.nativeElement.querySelector('app-track-card'))
      .toBeNull();

    expect(fixture.nativeElement.querySelector('mat-panel-description').textContent)
      .toContain('0 tracks');
  });

  it('should update the name and description when edited', async () => {
    const element = fixture.nativeElement;

    const nameInput = element.querySelector('input[matInput]');
    const descriptionInput = element.querySelector('textarea');

    nameInput.value = 'New playlist';
    nameInput.dispatchEvent(new Event('input', { bubbles: true }));

    descriptionInput.value = 'New description';
    descriptionInput.dispatchEvent(new Event('input', { bubbles: true }));

    fixture.detectChanges();
    await fixture.whenStable();

    expect(component.name)
      .toBe('New playlist');

    expect(component.description)
      .toBe('New description');

    expect(element.querySelector('mat-hint').textContent)
      .toContain('15/200');
  });

  it('should preview the selected photo', async () => {
    const element = fixture.nativeElement;
    const file = new File(['test'], 'test-photo.png', {
      type: 'image/png'
    });

    const photoInput: HTMLInputElement = element.querySelector(
      'input[type="file"]'
    );

    Object.defineProperty(photoInput, 'files', {
      value: [file]
    });

    photoInput.dispatchEvent(new Event('change'));

    await vi.waitFor(() => {
      fixture.detectChanges();

      expect(element.querySelector('img').getAttribute('src'))
        .toBe('data:image/png;base64,dGVzdA==');
    });

    expect(component.draftImage())
      .toBe('data:image/png;base64,dGVzdA==');
  });

  it('should ignore photo selection when no file is provided', () => {
    const photoInput = fixture.nativeElement.querySelector(
      'input[type="file"]'
    );

    photoInput.dispatchEvent(new Event('change'));

    expect(component.draftImage())
      .toBeNull();
  });

  it('should create a new playlist when clicked', () => {
    component.name = 'New playlist';
    component.description = 'New description';
    component.tracks.set([track]);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('.purple-btn');

    button.click();

    expect(playlistServiceMock.addPlaylist)
      .toHaveBeenCalledTimes(1);

    const createdPlaylist = playlistServiceMock.addPlaylist.mock.calls[0][0];

    expect(createdPlaylist).toMatchObject({
      id: 0,
      name: 'New playlist',
      description: 'New description',
      size: 1,
      image: {
        width: 0,
        height: 0,
        url: ''
      },
      tracks: [track]
    });

    expect(createdPlaylist.creationDate)
      .toBeTruthy();

    expect(routerMock.navigate)
      .toHaveBeenCalledWith(['/player']);
  });

  it('should not create a playlist when the name is empty', () => {
    component.name = '   ';

    component.createPlaylist();

    expect(playlistServiceMock.addPlaylist)
      .not.toHaveBeenCalled();

    expect(routerMock.navigate)
      .not.toHaveBeenCalled();
  });

  it('should trim the playlist name and description before saving', () => {
    component.name = '  New playlist  ';
    component.description = '  New description  ';

    component.createPlaylist();

    const createdPlaylist = playlistServiceMock.addPlaylist.mock.calls[0][0];

    expect(createdPlaylist.name)
      .toBe('New playlist');

    expect(createdPlaylist.description)
      .toBe('New description');
  });

  it('should handle an error when creating a playlist', () => {
    const error = new Error('Creation error');
    const consoleErrorMock = vi.spyOn(console, 'error')
      .mockImplementation(() => {});

    try {
      playlistServiceMock.addPlaylist.mockReturnValue(
        throwError(() => error)
      );

      component.name = 'New playlist';
      component.createPlaylist();

      expect(consoleErrorMock)
        .toHaveBeenCalledWith(error);

      expect(routerMock.navigate)
        .not.toHaveBeenCalled();
    } finally {
      consoleErrorMock.mockRestore();
    }
  });

  it('should update an existing playlist when clicked', () => {
    component.playlist.set(playlist);
    component.name = 'Updated playlist';
    component.description = 'Updated description';
    component.tracks.set([track]);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('.purple-btn');

    button.click();

    expect(playlistServiceMock.modifyPlaylist)
      .toHaveBeenCalledWith(1, {
        ...playlist,
        name: 'Updated playlist',
        description: 'Updated description',
        size: 1,
        tracks: [track]
      });

    expect(playlistServiceMock.modifyPlaylist)
      .toHaveBeenCalledTimes(1);

    expect(routerMock.navigate)
      .toHaveBeenCalledWith(['/player']);
  });

  it('should preserve the original playlist image when updating without a new photo', () => {
    component.playlist.set(playlist);
    component.name = playlist.name;

    component.updatePlaylist();

    const updatedPlaylist = playlistServiceMock.modifyPlaylist.mock.calls[0][1];

    expect(updatedPlaylist.image)
      .toEqual(playlist.image);

    expect(updatedPlaylist.creationDate)
      .toBe('2026-01-01');
  });

  it('should use the selected photo when updating a playlist', () => {
    component.playlist.set(playlist);
    component.name = playlist.name;
    component.draftImage.set('data:image/png;base64,dGVzdA==');

    component.updatePlaylist();

    const updatedPlaylist = playlistServiceMock.modifyPlaylist.mock.calls[0][1];

    expect(updatedPlaylist.image)
      .toEqual({
        width: 200,
        height: 200,
        url: 'data:image/png;base64,dGVzdA=='
      });
  });

  it('should not update a playlist when the name is empty', () => {
    component.playlist.set(playlist);
    component.name = '   ';

    component.updatePlaylist();

    expect(playlistServiceMock.modifyPlaylist)
      .not.toHaveBeenCalled();

    expect(routerMock.navigate)
      .not.toHaveBeenCalled();
  });

  it('should not update a playlist when no playlist is selected', () => {
    component.name = 'New playlist';

    component.updatePlaylist();

    expect(playlistServiceMock.modifyPlaylist)
      .not.toHaveBeenCalled();
  });

  it('should handle an error when updating a playlist', () => {
    const error = new Error('Update error');
    const consoleErrorMock = vi.spyOn(console, 'error')
      .mockImplementation(() => {});

    try {
      playlistServiceMock.modifyPlaylist.mockReturnValue(
        throwError(() => error)
      );

      component.playlist.set(playlist);
      component.name = playlist.name;
      component.updatePlaylist();

      expect(consoleErrorMock)
        .toHaveBeenCalledWith(error);

      expect(routerMock.navigate)
        .not.toHaveBeenCalled();
    } finally {
      consoleErrorMock.mockRestore();
    }
  });

  it('should discard changes when confirmed', () => {
    const confirmMock = vi.fn().mockReturnValue(true);
    vi.stubGlobal('confirm', confirmMock);

    try {
      const button = fixture.nativeElement.querySelector('.gray-btn');

      button.click();

      expect(confirmMock)
        .toHaveBeenCalledWith(
          'Are you sure you want to discard your changes?'
        );

      expect(routerMock.navigate)
        .toHaveBeenCalledWith(['/player']);

      expect(routerMock.navigate)
        .toHaveBeenCalledTimes(1);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('should not discard changes when cancelled', () => {
    const confirmMock = vi.fn().mockReturnValue(false);
    vi.stubGlobal('confirm', confirmMock);

    try {
      fixture.nativeElement.querySelector('.gray-btn').click();

      expect(confirmMock)
        .toHaveBeenCalledTimes(1);

      expect(routerMock.navigate)
        .not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('should delete an existing playlist when confirmed', () => {
    component.playlist.set(playlist);
    fixture.detectChanges();

    const confirmMock = vi.fn().mockReturnValue(true);
    vi.stubGlobal('confirm', confirmMock);

    try {
      const button = fixture.nativeElement.querySelector('.red-btn');

      button.click();

      expect(confirmMock)
        .toHaveBeenCalledWith(
          'Are you sure you want to delete "Test playlist"?'
        );

      expect(playlistServiceMock.deletePlaylist)
        .toHaveBeenCalledWith(1);

      expect(playlistServiceMock.deletePlaylist)
        .toHaveBeenCalledTimes(1);

      expect(routerMock.navigate)
        .toHaveBeenCalledWith(['/player']);

      expect(component.deleting())
        .toBe(false);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('should not delete a playlist when cancelled', () => {
    component.playlist.set(playlist);
    fixture.detectChanges();

    const confirmMock = vi.fn().mockReturnValue(false);
    vi.stubGlobal('confirm', confirmMock);

    try {
      fixture.nativeElement.querySelector('.red-btn').click();

      expect(confirmMock)
        .toHaveBeenCalledTimes(1);

      expect(playlistServiceMock.deletePlaylist)
        .not.toHaveBeenCalled();

      expect(routerMock.navigate)
        .not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('should disable deletion while the request is pending', () => {
    component.playlist.set(playlist);
    fixture.detectChanges();

    const response = new Subject<void>();
    playlistServiceMock.deletePlaylist.mockReturnValue(
      response.asObservable()
    );

    vi.stubGlobal('confirm', vi.fn().mockReturnValue(true));

    try {
      const button = fixture.nativeElement.querySelector('.red-btn');

      button.click();
      fixture.detectChanges();

      expect(component.deleting())
        .toBe(true);

      expect(button.disabled)
        .toBe(true);

      component.deletePlaylist();

      expect(playlistServiceMock.deletePlaylist)
        .toHaveBeenCalledTimes(1);

      response.next();
      response.complete();
      fixture.detectChanges();

      expect(component.deleting())
        .toBe(false);

      expect(routerMock.navigate)
        .toHaveBeenCalledWith(['/player']);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('should handle an error when deleting a playlist', () => {
    const error = new Error('Deletion error');
    const consoleErrorMock = vi.spyOn(console, 'error')
      .mockImplementation(() => {});

    vi.stubGlobal('confirm', vi.fn().mockReturnValue(true));

    try {
      playlistServiceMock.deletePlaylist.mockReturnValue(
        throwError(() => error)
      );

      component.playlist.set(playlist);
      component.deletePlaylist();

      expect(consoleErrorMock)
        .toHaveBeenCalledWith(error);

      expect(component.deleting())
        .toBe(false);

      expect(routerMock.navigate)
        .not.toHaveBeenCalled();
    } finally {
      consoleErrorMock.mockRestore();
      vi.unstubAllGlobals();
    }
  });
});
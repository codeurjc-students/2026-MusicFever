import { Component, output, input, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';

import { PlaylistEditor } from '../../../app/pages/playlist/playlist';
import { TrackCard } from '../../../app/components/cards/track-card/track-card';
import { SearchComponent } from '../../../app/components/search-component/search-component';
import { PlaylistService } from '../../../app/services/playlist.services';
import { AuthService } from '../../../app/services/auth.services';
import { Playlist } from '../../../app/model/playlist.model';
import { Track } from '../../../app/model/track.model';

@Component({
  selector: 'app-track-card',
  standalone: true,
  template: '<button class="remove-track" (click)="deleteTrack.emit(track())">{{ track().name }}</button>'
})
class TrackCardStub {
  track = input.required<Track>();
  mode = input<number>(1);
  deleteTrack = output<Track>();
}

@Component({
  selector: 'app-search-component',
  standalone: true,
  template: '<button class="select-track" (click)="trackSelected.emit(testTrack)">Select track</button>'
})
class SearchComponentStub {
  trackSelected = output<Track>();
  testTrack!: Track;
}

describe('PlaylistEditor', () => {
  let fixture: ComponentFixture<PlaylistEditor>;
  let component: PlaylistEditor;

  const track: Track = {
    id: 1,
    name: 'Test track',
    number: 1,
    explicit: false,
    album: {
      id: 1,
      name: 'Test album',
      artists: [{
        id: 1,
        name: 'Test artist',
        smallImage: { width: 100, height: 100, url: 'artist.jpg' }
      }],
      totalTracks: 12,
      releaseDate: '2026-01-01',
      smallImage: { width: 200, height: 200, url: 'album.jpg' }
    }
  };

  const secondTrack: Track = { ...track, id: 2, name: 'Second test track' };

  const playlist: Playlist = {
    id: 5,
    name: 'Test playlist',
    description: 'Test description',
    creationDate: '2026-01-01',
    size: 1,
    image: { width: 200, height: 200, url: 'playlist.jpg' },
    tracks: [track]
  };

  const activeUser = {
    username: 'Test user',
    profilePicture: { width: 100, height: 100, url: 'user.jpg' }
  };

  const authServiceMock = {
    currentUser: signal<typeof activeUser | null>(activeUser)
  };

  const routeMock = {
    snapshot: { paramMap: convertToParamMap({}) }
  };

  const routerMock = {
    url: '/create-playlist',
    navigate: vi.fn()
  };

  const playlistServiceMock = {
    getPlaylist: vi.fn(),
    addPlaylist: vi.fn(),
    modifyPlaylist: vi.fn(),
    deletePlaylist: vi.fn()
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    authServiceMock.currentUser.set(activeUser);
    routeMock.snapshot.paramMap = convertToParamMap({});
    routerMock.url = '/create-playlist';
    playlistServiceMock.getPlaylist.mockReturnValue(of(playlist));
    playlistServiceMock.addPlaylist.mockReturnValue(of(playlist));
    playlistServiceMock.modifyPlaylist.mockReturnValue(of(playlist));
    playlistServiceMock.deletePlaylist.mockReturnValue(of(undefined));

    await TestBed.configureTestingModule({
      imports: [PlaylistEditor],
      providers: [
        provideNoopAnimations(),
        { provide: ActivatedRoute, useValue: routeMock },
        { provide: Router, useValue: routerMock },
        { provide: AuthService, useValue: authServiceMock },
        { provide: PlaylistService, useValue: playlistServiceMock }
      ]
    })
      .overrideComponent(PlaylistEditor, {
        remove: { imports: [TrackCard, SearchComponent] },
        add: { imports: [TrackCardStub, SearchComponentStub] }
      })
      .compileComponents();

    fixture = TestBed.createComponent(PlaylistEditor);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  // Initial state and template

  it('should display an empty playlist editor when creating a playlist', () => {
    const element: HTMLElement = fixture.nativeElement;
    expect(component.playlist()).toBeNull();
    expect(component.name).toBe('');
    expect(component.description).toBe('');
    expect(component.tracks()).toEqual([]);
    expect(element.querySelector('h4')?.textContent).toContain('Playlist Editor');
    expect(element.querySelector('img')?.getAttribute('src')).toBe('/image_not_found.png');
    expect(element.querySelector('.purple-btn')?.textContent).toContain('Create Playlist');
    expect(element.querySelector('.gray-btn')?.textContent).toContain('Discard Changes');
    expect(element.querySelector('.red-btn')).toBeNull();
    expect(element.querySelector('app-search-component')).not.toBeNull();
  });

  it('should display playlist details when editing an existing playlist', () => {
    routeMock.snapshot.paramMap = convertToParamMap({ id: '5' });
    component.ngOnInit();
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;
    expect(playlistServiceMock.getPlaylist).toHaveBeenCalledWith(5);
    expect(component.playlist()).toEqual(playlist);
    expect(component.name).toBe('Test playlist');
    expect(component.description).toBe('Test description');
    expect(component.tracks()).toEqual([track]);
    expect(element.querySelector('img')?.getAttribute('src')).toBe('playlist.jpg');
    expect(element.querySelector('.purple-btn')?.textContent).toContain('Update Playlist');
    expect(element.querySelector('.red-btn')?.textContent).toContain('Delete Playlist');
  });

  it('should not fetch a playlist when there is no route ID', () => {
    expect(playlistServiceMock.getPlaylist).not.toHaveBeenCalled();
  });

  it('should update the name and description through the form fields', async () => {
    const nameInput: HTMLInputElement = fixture.nativeElement.querySelector('input[matInput]');
    const descriptionInput: HTMLTextAreaElement = fixture.nativeElement.querySelector('textarea[matInput]');

    nameInput.value = 'New playlist';
    nameInput.dispatchEvent(new Event('input'));
    descriptionInput.value = 'New description';
    descriptionInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(component.name).toBe('New playlist');
    expect(component.description).toBe('New description');
    expect(fixture.nativeElement.querySelector('mat-hint')?.textContent)
      .toContain(`${component.description.length}/200`);
  });

  it('should display the description length and maximum length', () => {
    component.description = 'Hello';
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('mat-hint')?.textContent)
      .toContain('5/200');
    expect(fixture.nativeElement.querySelector('textarea')?.getAttribute('maxlength'))
      .toBe('200');
  });

  it('should display the number of tracks and an empty tracklist message', async () => {
    const header: HTMLElement = fixture.nativeElement.querySelector('mat-expansion-panel-header');
    expect(header.textContent).toContain('Tracklist');
    expect(header.textContent).toContain('0 tracks');

    header.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('No tracks added yet');
    expect(fixture.nativeElement.querySelector('app-track-card')).toBeNull();
  });

  // Tracks

  it('should add a track emitted by SearchComponent', async () => {
    const search = fixture.debugElement.query(By.directive(SearchComponentStub))
      .componentInstance as SearchComponentStub;
    search.testTrack = track;
    fixture.nativeElement.querySelector('.select-track').click();
    fixture.detectChanges();

    expect(component.tracks()).toEqual([track]);
    expect(fixture.nativeElement.querySelector('mat-panel-description')?.textContent)
      .toContain('1 tracks');
  });

  it('should display track cards in mode 4', async () => {
    component.tracks.set([track, secondTrack]);
    fixture.detectChanges();
    fixture.nativeElement.querySelector('mat-expansion-panel-header').click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const cards = fixture.debugElement.queryAll(By.directive(TrackCardStub));
    expect(cards.length).toBe(2);
    expect(cards[0].componentInstance.track()).toEqual(track);
    expect(cards[1].componentInstance.track()).toEqual(secondTrack);
    expect(cards[0].componentInstance.mode()).toBe(4);
    expect(cards[1].componentInstance.mode()).toBe(4);
    expect(fixture.nativeElement.textContent).toContain('2 tracks');
  });

  it('should remove a track when TrackCard emits deleteTrack', async () => {
    component.tracks.set([track, secondTrack]);
    fixture.detectChanges();
    fixture.nativeElement.querySelector('mat-expansion-panel-header').click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const removeButtons: NodeListOf<HTMLButtonElement> =
      fixture.nativeElement.querySelectorAll('.remove-track');
    removeButtons[0].click();
    fixture.detectChanges();

    expect(component.tracks()).toEqual([secondTrack]);
    expect(fixture.nativeElement.querySelectorAll('app-track-card').length).toBe(1);
    expect(fixture.nativeElement.textContent).toContain('1 tracks');
  });

  it('should remove all tracks with the same ID', () => {
    component.tracks.set([track, secondTrack, { ...track }]);
    component.deleteFromPlaylist(track);
    expect(component.tracks()).toEqual([secondTrack]);
  });

  // Image

  it('should open the file input when Change photo is clicked', () => {
    const inputElement: HTMLInputElement = fixture.nativeElement.querySelector('input[type="file"]');
    const clickSpy = vi.spyOn(inputElement, 'click').mockImplementation(() => {});
    fixture.nativeElement.querySelector('.photo-btn').click();
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(inputElement.getAttribute('accept')).toBe('image/*');
  });

  it('should keep the image unchanged when no file is selected', () => {
    component.onPhotoSelected({ target: { files: null } } as unknown as Event);
    expect(component.draftImage()).toBeNull();
  });

  it('should display the newly selected photo', () => {
    const imageData = 'data:image/png;base64,dGVzdA==';
    const file = new File(['test'], 'cover.png', { type: 'image/png' });
    const readers: Array<{ onload: (() => void) | null; result: string | null }> = [];

    class FileReaderStub {
      onload: (() => void) | null = null;
      result: string | null = null;
      readAsDataURL(_file: Blob): void {
        this.result = imageData;
        readers.push(this);
        this.onload?.();
      }
    }

    vi.stubGlobal('FileReader', FileReaderStub);
    component.onPhotoSelected({ target: { files: [file] } } as unknown as Event);
    fixture.detectChanges();

    expect(readers.length).toBe(1);
    expect(component.draftImage()).toBe(imageData);
    expect(fixture.nativeElement.querySelector('img')?.getAttribute('src')).toBe(imageData);
  });

  it('should prefer the draft image over the saved playlist image', () => {
    component.playlist.set(playlist);
    component.draftImage.set('data:image/png;base64,abc');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('img')?.getAttribute('src'))
      .toBe('data:image/png;base64,abc');
  });

  // Create and update

  it('should create a playlist with trimmed fields and the current tracks', () => {
    component.name = '  New playlist  ';
    component.description = '  Description  ';
    component.tracks.set([track, secondTrack]);
    component.createPlaylist();

    expect(playlistServiceMock.addPlaylist).toHaveBeenCalledTimes(1);
    const created = playlistServiceMock.addPlaylist.mock.calls[0][0] as Playlist;
    expect(created).toMatchObject({
      id: 0,
      name: 'New playlist',
      description: 'Description',
      size: 2,
      image: { width: 0, height: 0, url: '' },
      tracks: [track, secondTrack]
    });
    expect(new Date(created.creationDate).toString()).not.toBe('Invalid Date');
    expect(routerMock.navigate).toHaveBeenCalledWith(['/player']);
  });

  it('should not create a playlist with a blank name', () => {
    component.name = '   ';
    component.createPlaylist();
    expect(playlistServiceMock.addPlaylist).not.toHaveBeenCalled();
    expect(routerMock.navigate).not.toHaveBeenCalled();
  });

  it('should create a playlist when the Create Playlist button is clicked', () => {
    component.name = 'Created from button';
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.purple-btn').click();
    expect(playlistServiceMock.addPlaylist).toHaveBeenCalledTimes(1);
  });

  it('should update an existing playlist preserving its ID and creation date', () => {
    component.playlist.set(playlist);
    component.name = '  Updated playlist  ';
    component.description = '  Updated description  ';
    component.tracks.set([track, secondTrack]);
    component.draftImage.set('new-cover.png');
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.purple-btn').click();

    expect(playlistServiceMock.modifyPlaylist).toHaveBeenCalledWith(5, {
      ...playlist,
      name: 'Updated playlist',
      description: 'Updated description',
      size: 2,
      image: { width: 200, height: 200, url: 'new-cover.png' },
      tracks: [track, secondTrack]
    });
    expect(routerMock.navigate).toHaveBeenCalledWith(['/player']);
  });

  it('should not update a playlist when its ID is unavailable', () => {
    component.name = 'Test';
    component.updatePlaylist();
    expect(playlistServiceMock.modifyPlaylist).not.toHaveBeenCalled();
  });

  it('should not update a playlist with a blank name', () => {
    component.playlist.set(playlist);
    component.name = '  ';
    component.updatePlaylist();
    expect(playlistServiceMock.modifyPlaylist).not.toHaveBeenCalled();
  });

  it('should not navigate when creation fails', () => {
    const error = new Error('Create failed');
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    playlistServiceMock.addPlaylist.mockReturnValue(throwError(() => error));
    component.name = 'Test playlist';
    component.createPlaylist();
    expect(consoleSpy).toHaveBeenCalledWith(error);
    expect(routerMock.navigate).not.toHaveBeenCalled();
  });

  it('should not navigate when updating fails', () => {
    const error = new Error('Update failed');
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    playlistServiceMock.modifyPlaylist.mockReturnValue(throwError(() => error));
    component.playlist.set(playlist);
    component.name = 'Updated';
    component.updatePlaylist();
    expect(consoleSpy).toHaveBeenCalledWith(error);
    expect(routerMock.navigate).not.toHaveBeenCalled();
  });

  // Discard and delete

  it('should navigate away when discarding changes is confirmed', () => {
    const confirmMock = vi.fn().mockReturnValue(true);
    vi.stubGlobal('confirm', confirmMock);
    fixture.nativeElement.querySelector('.gray-btn').click();
    expect(confirmMock).toHaveBeenCalledWith('Are you sure you want to discard your changes?');
    expect(routerMock.navigate).toHaveBeenCalledWith(['/player']);
  });

  it('should keep editing when discarding changes is cancelled', () => {
    vi.stubGlobal('confirm', vi.fn().mockReturnValue(false));
    fixture.nativeElement.querySelector('.gray-btn').click();
    expect(routerMock.navigate).not.toHaveBeenCalled();
  });

  it('should delete the playlist after confirmation', () => {
    component.playlist.set(playlist);
    fixture.detectChanges();
    const confirmMock = vi.fn().mockReturnValue(true);
    vi.stubGlobal('confirm', confirmMock);

    fixture.nativeElement.querySelector('.red-btn').click();
    expect(confirmMock).toHaveBeenCalledWith('Are you sure you want to delete "Test playlist"?');
    expect(playlistServiceMock.deletePlaylist).toHaveBeenCalledWith(5);
    expect(routerMock.navigate).toHaveBeenCalledWith(['/player']);
    expect(component.deleting()).toBe(false);
  });

  it('should not delete a playlist if confirmation is cancelled', () => {
    component.playlist.set(playlist);
    fixture.detectChanges();
    vi.stubGlobal('confirm', vi.fn().mockReturnValue(false));
    fixture.nativeElement.querySelector('.red-btn').click();
    expect(playlistServiceMock.deletePlaylist).not.toHaveBeenCalled();
    expect(routerMock.navigate).not.toHaveBeenCalled();
  });

  it('should not delete a playlist without a selected playlist', () => {
    component.deletePlaylist();
    expect(playlistServiceMock.deletePlaylist).not.toHaveBeenCalled();
  });

  it('should disable deletion while the request is pending', () => {
    const pending = new Subject<void>();
    playlistServiceMock.deletePlaylist.mockReturnValue(pending.asObservable());
    component.playlist.set(playlist);
    fixture.detectChanges();
    vi.stubGlobal('confirm', vi.fn().mockReturnValue(true));

    fixture.nativeElement.querySelector('.red-btn').click();
    fixture.detectChanges();
    expect(component.deleting()).toBe(true);
    expect(fixture.nativeElement.querySelector('.red-btn').disabled).toBe(true);

    component.deletePlaylist();
    expect(playlistServiceMock.deletePlaylist).toHaveBeenCalledTimes(1);

    pending.next();
    pending.complete();
    fixture.detectChanges();
    expect(component.deleting()).toBe(false);
  });

  it('should reset deleting when the deletion request fails', () => {
    const error = new Error('Delete failed');
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    playlistServiceMock.deletePlaylist.mockReturnValue(throwError(() => error));
    component.playlist.set(playlist);
    vi.stubGlobal('confirm', vi.fn().mockReturnValue(true));
    component.deletePlaylist();

    expect(consoleSpy).toHaveBeenCalledWith(error);
    expect(component.deleting()).toBe(false);
    expect(routerMock.navigate).not.toHaveBeenCalled();
  });

  // Authentication

  it('should display restricted access when unauthenticated', () => {
    authServiceMock.currentUser.set(null);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelector('.restricted-access')?.textContent)
      .toContain('Unlock this feature');
    expect(element.querySelector('.restricted-access')?.textContent)
      .toContain('Log in');
    expect(element.querySelector('.restricted-access')?.textContent)
      .toContain('Create account');
    expect(element.querySelector('app-search-component')).toBeNull();
    expect(element.querySelector('.purple-btn')).toBeNull();
  });

  it('should navigate to login preserving the return URL', () => {
    authServiceMock.currentUser.set(null);
    routerMock.url = '/create-playlist';
    fixture.detectChanges();
    const buttons: NodeListOf<HTMLButtonElement> =
      fixture.nativeElement.querySelectorAll('.restricted-access button');
    buttons[0].click();
    expect(routerMock.navigate).toHaveBeenCalledWith(['/login'], {
      queryParams: { returnUrl: '/create-playlist' }
    });
  });

  it('should navigate to registration preserving the return URL', () => {
    authServiceMock.currentUser.set(null);
    routerMock.url = '/edit-playlist/5';
    fixture.detectChanges();
    const buttons: NodeListOf<HTMLButtonElement> =
      fixture.nativeElement.querySelectorAll('.restricted-access button');
    buttons[1].click();
    expect(routerMock.navigate).toHaveBeenCalledWith(['/register'], {
      queryParams: { returnUrl: '/edit-playlist/5' }
    });
  });

  it('should restore the editor when the user becomes authenticated', () => {
    authServiceMock.currentUser.set(null);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.restricted-access')).not.toBeNull();

    authServiceMock.currentUser.set(activeUser);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.restricted-access')).toBeNull();
    expect(fixture.nativeElement.querySelector('app-search-component')).not.toBeNull();
  });
});
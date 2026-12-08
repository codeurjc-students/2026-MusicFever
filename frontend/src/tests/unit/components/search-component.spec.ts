
import { Component, input, output } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';

import { SearchComponent } from '../../../app/components/search-component/search-component';
import { SearchBar } from '../../../app/components/search-bar/search-bar';
import { ArtistCard } from '../../../app/components/cards/artist-card/artist-card';
import { AlbumCard } from '../../../app/components/cards/album-card/album-card';
import { TrackCard } from '../../../app/components/cards/track-card/track-card';

import { Artist } from '../../../app/model/artist.model';
import { Album } from '../../../app/model/album.model';
import { Track } from '../../../app/model/track.model';
import { SearchResponse } from '../../../app/model/search.model';

import { SearchService } from '../../../app/services/search.services';
import { ArtistService } from '../../../app/services/artist.services';
import { AlbumService } from '../../../app/services/album.services';

// Child component stubs

@Component({
  selector: 'app-search-bar',
  standalone: true,
  template: `
    <button (click)="searchQuery.emit('Test query')">
      Search
    </button>
  `
})
class SearchBarStub {
  navigateOnSearch = input<boolean>(true);
  searchQuery = output<string>();
}

@Component({
  selector: 'app-artist-card',
  standalone: true,
  template: '<p>{{ artist().name }}</p>'
})
class ArtistCardStub {
  artist = input.required<Artist>();
  navigateOnSearch = input<boolean>(true);
}

@Component({
  selector: 'app-album-card',
  standalone: true,
  template: '<p>{{ album().name }}</p>'
})
class AlbumCardStub {
  album = input.required<Album>();
  navigateOnSearch = input<boolean>(true);
}

@Component({
  selector: 'app-track-card',
  standalone: true,
  template: `
    <button (click)="addTrack.emit(track())">
      {{ track().name }}
    </button>
  `
})
class TrackCardStub {
  track = input.required<Track>();
  mode = input<number>(1);
  addTrack = output<Track>();
}

describe('SearchComponent', () => {
  let fixture: ComponentFixture<SearchComponent>;
  let component: SearchComponent;

  // Test artist
  const artist: Artist = {
    id: 1,
    name: 'Test artist',
    smallImage: {
      width: 100,
      height: 100,
      url: 'test-artist.jpg'
    }
  };

  // Test album
  const album: Album = {
    id: 1,
    name: 'Test album',
    artists: [artist],
    totalTracks: 12,
    releaseDate: '2026-01-01',
    smallImage: {
      width: 200,
      height: 200,
      url: 'test-album.jpg'
    }
  };

  // Test track
  const track: Track = {
    id: 1,
    name: 'Test track',
    number: 1,
    explicit: false,
    album
  };

  // Search response
  const searchResults: SearchResponse = {
    size: 3,
    artists: [artist],
    albums: [album],
    tracks: [track]
  };

  // SearchServiceMock
  const searchServiceMock = {
    search: vi.fn()
  };

  // ArtistServiceMock
  const artistServiceMock = {
    getArtist: vi.fn(),
    getArtistAlbums: vi.fn()
  };

  // AlbumServiceMock
  const albumServiceMock = {
    getAlbum: vi.fn(),
    getAlbumTracks: vi.fn()
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    searchServiceMock.search.mockReturnValue(of(searchResults));

    artistServiceMock.getArtist.mockReturnValue(of(artist));

    artistServiceMock.getArtistAlbums.mockReturnValue(of({
      content: [album],
      totalElements: 1,
      totalPages: 1,
      number: 0,
      size: 10
    }));

    albumServiceMock.getAlbum.mockReturnValue(of(album));

    albumServiceMock.getAlbumTracks.mockReturnValue(of({
      content: [track],
      totalElements: 1,
      totalPages: 1,
      number: 0,
      size: 10
    }));

    await TestBed.configureTestingModule({
      imports: [SearchComponent],
      providers: [
        provideNoopAnimations(),
        {
          provide: SearchService,
          useValue: searchServiceMock
        },
        {
          provide: ArtistService,
          useValue: artistServiceMock
        },
        {
          provide: AlbumService,
          useValue: albumServiceMock
        }
      ]
    })
    .overrideComponent(SearchComponent, {
      remove: {
        imports: [
          SearchBar,
          ArtistCard,
          AlbumCard,
          TrackCard
        ]
      },
      add: {
        imports: [
          SearchBarStub,
          ArtistCardStub,
          AlbumCardStub,
          TrackCardStub
        ]
      }
    })
    .compileComponents();

    fixture = TestBed.createComponent(SearchComponent);
    component = fixture.componentInstance;

    fixture.detectChanges();
  });

  // Initial display

  it('should initialize in the search view', () => {
    expect(component.view()).toBe('SEARCH');
    expect(component.loading()).toBe(false);
    expect(component.searchResults()).toBeNull();
    expect(component.selectedArtist()).toBeNull();
    expect(component.selectedAlbum()).toBeNull();
    expect(component.pageIndex()).toBe(0);
    expect(component.pageSize()).toBe(10);
    expect(component.totalElements()).toBe(0);
  });

  it('should display the search bar without navigation', () => {
    const searchBar = fixture.debugElement.query(
      By.directive(SearchBarStub)
    ).componentInstance as SearchBarStub;

    expect(searchBar.navigateOnSearch()).toBe(false);

    expect(fixture.nativeElement.querySelector('app-search-bar'))
      .not.toBeNull();
  });

  it('should hide the back button and paginator in the search view', () => {
    const element = fixture.nativeElement;

    expect(element.querySelector('.back-btn')).toBeNull();
    expect(element.querySelector('mat-paginator')).toBeNull();
    expect(element.querySelector('.loading-container')).toBeNull();
  });

  // Search results

  it('should search when the search bar emits a query', () => {
    fixture.nativeElement
      .querySelector('app-search-bar button')
      .click();

    fixture.detectChanges();

    expect(searchServiceMock.search)
      .toHaveBeenCalledWith('Test query');

    expect(component.searchResults())
      .toEqual(searchResults);

    expect(component.loading()).toBe(false);
  });

  it('should display artists, albums and tracks from search results', () => {
    component.search('Test query');
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(element.querySelector('app-artist-card').textContent)
      .toContain('Test artist');

    expect(element.querySelector('app-album-card').textContent)
      .toContain('Test album');

    expect(element.querySelector('app-track-card').textContent)
      .toContain('Test track');

    expect(element.querySelector('.back-btn')).toBeNull();
    expect(element.querySelector('mat-paginator')).toBeNull();
  });

  it('should configure result cards correctly', () => {
    component.search('Test query');
    fixture.detectChanges();

    const artistCard = fixture.debugElement.query(
      By.directive(ArtistCardStub)
    ).componentInstance as ArtistCardStub;

    const albumCard = fixture.debugElement.query(
      By.directive(AlbumCardStub)
    ).componentInstance as AlbumCardStub;

    const trackCard = fixture.debugElement.query(
      By.directive(TrackCardStub)
    ).componentInstance as TrackCardStub;

    expect(artistCard.artist()).toEqual(artist);
    expect(artistCard.navigateOnSearch()).toBe(false);

    expect(albumCard.album()).toEqual(album);
    expect(albumCard.navigateOnSearch()).toBe(false);

    expect(trackCard.track()).toEqual(track);
    expect(trackCard.mode()).toBe(3);
  });

  it('should display no result cards when search returns empty arrays', () => {
    searchServiceMock.search.mockReturnValue(of({
      size: 0,
      artists: [],
      albums: [],
      tracks: []
    }));

    component.search('Unknown');
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(element.querySelector('app-artist-card')).toBeNull();
    expect(element.querySelector('app-album-card')).toBeNull();
    expect(element.querySelector('app-track-card')).toBeNull();
  });

  it('should display the loading message while searching', () => {
    const response = new Subject<SearchResponse>();

    searchServiceMock.search.mockReturnValue(response.asObservable());

    component.search('Test query');
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(component.loading()).toBe(true);

    expect(element.querySelector('mat-spinner')).not.toBeNull();

    expect(element.querySelector('.loading-container').textContent)
      .toContain('Fetching external data');

    expect(element.querySelector('app-artist-card')).toBeNull();
    expect(element.querySelector('app-album-card')).toBeNull();
    expect(element.querySelector('app-track-card')).toBeNull();

    response.next(searchResults);
    response.complete();

    fixture.detectChanges();

    expect(component.loading()).toBe(false);

    expect(element.querySelector('.loading-container')).toBeNull();

    expect(element.querySelector('app-track-card')).not.toBeNull();
  });

  it('should reset the selected view and pagination when searching again', () => {
    component.selectedArtist.set(artist);
    component.selectedAlbum.set(album);
    component.view.set('ALBUM');
    component.pageIndex.set(2);
    component.totalElements.set(30);

    component.search('New query');
    fixture.detectChanges();

    expect(component.view()).toBe('SEARCH');
    expect(component.pageIndex()).toBe(0);
    expect(component.totalElements()).toBe(0);
    expect(component.selectedArtist()).toBeNull();
    expect(component.selectedAlbum()).toBeNull();

    expect(searchServiceMock.search)
      .toHaveBeenCalledWith('New query');

    expect(fixture.nativeElement.querySelector('.back-btn')).toBeNull();
  });

  it('should handle an error when searching', () => {
    const error = new Error('Search error');
    const consoleErrorMock = vi.spyOn(console, 'error')
      .mockImplementation(() => {});

    try {
      searchServiceMock.search.mockReturnValue(
        throwError(() => error)
      );

      component.search('Test query');

      expect(consoleErrorMock).toHaveBeenCalledWith(error);
      expect(component.loading()).toBe(false);
      expect(component.searchResults()).toBeNull();
    } finally {
      consoleErrorMock.mockRestore();
    }
  });

  // Artist view

  it('should select an artist when its card is clicked', () => {
    component.search('Test query');
    fixture.detectChanges();

    fixture.nativeElement
      .querySelector('app-artist-card')
      .click();

    fixture.detectChanges();

    expect(component.view()).toBe('ARTIST');
    expect(component.selectedArtist()).toEqual(artist);

    expect(artistServiceMock.getArtist)
      .toHaveBeenCalledWith('1');

    expect(artistServiceMock.getArtistAlbums)
      .toHaveBeenCalledWith('1', 0, 10);

    expect(component.artistAlbums()).toEqual([album]);
    expect(component.totalElements()).toBe(1);
  });

  it('should display artist albums and navigation controls', () => {
    component.selectArtist(artist);
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(element.querySelector('.back-btn').textContent)
      .toContain('Back');

    expect(element.querySelector('app-album-card').textContent)
      .toContain('Test album');

    expect(element.querySelector('mat-paginator')).not.toBeNull();

    expect(element.querySelector('app-artist-card')).toBeNull();
    expect(element.querySelector('app-track-card')).toBeNull();
  });

  it('should display no album cards when the artist has no albums', () => {
    artistServiceMock.getArtistAlbums.mockReturnValue(of({
      content: [],
      totalElements: 0,
      totalPages: 0,
      number: 0,
      size: 10
    }));

    component.selectArtist(artist);
    fixture.detectChanges();

    expect(component.artistAlbums()).toEqual([]);

    expect(fixture.nativeElement.querySelector('app-album-card'))
      .toBeNull();

    expect(fixture.nativeElement.querySelector('mat-paginator'))
      .not.toBeNull();
  });

  it('should update the artist pagination when the paginator emits a page', () => {
    component.selectArtist(artist);
    fixture.detectChanges();

    const secondAlbum: Album = {
      ...album,
      id: 2,
      name: 'Second test album'
    };

    artistServiceMock.getArtistAlbums.mockReturnValue(of({
      content: [secondAlbum],
      totalElements: 25,
      totalPages: 3,
      number: 1,
      size: 5
    }));

    const paginator = fixture.debugElement.query(
      By.css('mat-paginator')
    );

    paginator.componentInstance.page.emit({
      pageIndex: 1,
      pageSize: 5,
      length: 25
    });

    fixture.detectChanges();

    expect(artistServiceMock.getArtistAlbums)
      .toHaveBeenCalledWith('1', 1, 5);

    expect(component.pageIndex()).toBe(1);
    expect(component.pageSize()).toBe(5);
    expect(component.totalElements()).toBe(25);

    expect(fixture.nativeElement.querySelector('app-album-card').textContent)
      .toContain('Second test album');
  });

  it('should not load artist albums without a selected artist', () => {
    component.selectedArtist.set(null);

    component.loadArtistAlbums();

    expect(artistServiceMock.getArtistAlbums)
      .not.toHaveBeenCalled();
  });

  it('should handle an error when loading the artist', () => {
    const error = new Error('Artist error');
    const consoleErrorMock = vi.spyOn(console, 'error')
      .mockImplementation(() => {});

    try {
      artistServiceMock.getArtist.mockReturnValue(
        throwError(() => error)
      );

      component.selectArtist(artist);
      fixture.detectChanges();

      expect(consoleErrorMock).toHaveBeenCalledWith(error);
      expect(component.loading()).toBe(false);

      expect(artistServiceMock.getArtistAlbums)
        .not.toHaveBeenCalled();
    } finally {
      consoleErrorMock.mockRestore();
    }
  });

  it('should handle an error when loading artist albums', () => {
    const error = new Error('Albums error');
    const consoleErrorMock = vi.spyOn(console, 'error')
      .mockImplementation(() => {});

    try {
      artistServiceMock.getArtistAlbums.mockReturnValue(
        throwError(() => error)
      );

      component.selectArtist(artist);

      expect(consoleErrorMock).toHaveBeenCalledWith(error);
      expect(component.loading()).toBe(false);
    } finally {
      consoleErrorMock.mockRestore();
    }
  });

  // Album view

  it('should select an album when its card is clicked', () => {
    component.search('Test query');
    fixture.detectChanges();

    fixture.nativeElement
      .querySelector('app-album-card')
      .click();

    fixture.detectChanges();

    expect(component.view()).toBe('ALBUM');
    expect(component.selectedAlbum()).toEqual(album);

    expect(albumServiceMock.getAlbum)
      .toHaveBeenCalledWith(1);

    expect(albumServiceMock.getAlbumTracks)
      .toHaveBeenCalledWith(1, 0, 10);

    expect(component.albumTracks()).toEqual([track]);
    expect(component.totalElements()).toBe(1);
  });

  it('should select an album from the artist view', () => {
    component.selectArtist(artist);
    fixture.detectChanges();

    fixture.nativeElement
      .querySelector('app-album-card')
      .click();

    fixture.detectChanges();

    expect(component.view()).toBe('ALBUM');
    expect(component.selectedArtist()).toEqual(artist);
    expect(component.selectedAlbum()).toEqual(album);

    expect(fixture.nativeElement.querySelector('app-track-card'))
      .not.toBeNull();
  });

  it('should display album tracks in mode 3', () => {
    component.selectAlbum(album);
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(element.querySelector('.back-btn')).not.toBeNull();
    expect(element.querySelector('mat-paginator')).not.toBeNull();

    expect(element.querySelector('app-track-card').textContent)
      .toContain('Test track');

    const card = fixture.debugElement.query(
      By.directive(TrackCardStub)
    ).componentInstance as TrackCardStub;

    expect(card.track()).toEqual(track);
    expect(card.mode()).toBe(3);

    expect(element.querySelector('app-artist-card')).toBeNull();
    expect(element.querySelector('app-album-card')).toBeNull();
  });

  it('should display no tracks when the album is empty', () => {
    albumServiceMock.getAlbumTracks.mockReturnValue(of({
      content: [],
      totalElements: 0,
      totalPages: 0,
      number: 0,
      size: 10
    }));

    component.selectAlbum(album);
    fixture.detectChanges();

    expect(component.albumTracks()).toEqual([]);

    expect(fixture.nativeElement.querySelector('app-track-card'))
      .toBeNull();
  });

  it('should update the album pagination when the paginator emits a page', () => {
    component.selectAlbum(album);
    fixture.detectChanges();

    const secondTrack: Track = {
      ...track,
      id: 2,
      name: 'Second test track'
    };

    albumServiceMock.getAlbumTracks.mockReturnValue(of({
      content: [secondTrack],
      totalElements: 25,
      totalPages: 3,
      number: 1,
      size: 5
    }));

    const paginator = fixture.debugElement.query(
      By.css('mat-paginator')
    );

    paginator.componentInstance.page.emit({
      pageIndex: 1,
      pageSize: 5,
      length: 25
    });

    fixture.detectChanges();

    expect(albumServiceMock.getAlbumTracks)
      .toHaveBeenCalledWith(1, 1, 5);

    expect(component.pageIndex()).toBe(1);
    expect(component.pageSize()).toBe(5);
    expect(component.totalElements()).toBe(25);

    expect(fixture.nativeElement.querySelector('app-track-card').textContent)
      .toContain('Second test track');
  });

  it('should not load album tracks without a selected album', () => {
    component.selectedAlbum.set(null);

    component.loadAlbumTracks();

    expect(albumServiceMock.getAlbumTracks)
      .not.toHaveBeenCalled();
  });

  it('should handle an error when loading the album', () => {
    const error = new Error('Album error');
    const consoleErrorMock = vi.spyOn(console, 'error')
      .mockImplementation(() => {});

    try {
      albumServiceMock.getAlbum.mockReturnValue(
        throwError(() => error)
      );

      component.selectAlbum(album);

      expect(consoleErrorMock).toHaveBeenCalledWith(error);
      expect(component.loading()).toBe(false);

      expect(albumServiceMock.getAlbumTracks)
        .not.toHaveBeenCalled();
    } finally {
      consoleErrorMock.mockRestore();
    }
  });

  it('should handle an error when loading album tracks', () => {
    const error = new Error('Tracks error');
    const consoleErrorMock = vi.spyOn(console, 'error')
      .mockImplementation(() => {});

    try {
      albumServiceMock.getAlbumTracks.mockReturnValue(
        throwError(() => error)
      );

      component.selectAlbum(album);

      expect(consoleErrorMock).toHaveBeenCalledWith(error);
      expect(component.loading()).toBe(false);
    } finally {
      consoleErrorMock.mockRestore();
    }
  });

  // Track selection

  it('should emit the selected track from search results', () => {
    component.search('Test query');
    fixture.detectChanges();

    const trackSelectedMock = vi.fn();
    component.trackSelected.subscribe(trackSelectedMock);

    fixture.nativeElement
      .querySelector('app-track-card button')
      .click();

    expect(trackSelectedMock).toHaveBeenCalledWith(track);
    expect(trackSelectedMock).toHaveBeenCalledTimes(1);
  });

  it('should emit the selected track from the album view', () => {
    component.selectAlbum(album);
    fixture.detectChanges();

    const trackSelectedMock = vi.fn();
    component.trackSelected.subscribe(trackSelectedMock);

    fixture.nativeElement
      .querySelector('app-track-card button')
      .click();

    expect(trackSelectedMock).toHaveBeenCalledWith(track);
    expect(trackSelectedMock).toHaveBeenCalledTimes(1);
  });

  // Back navigation

  it('should return to search when clicking Back from the artist view', () => {
    component.selectArtist(artist);
    fixture.detectChanges();

    fixture.nativeElement.querySelector('.back-btn').click();
    fixture.detectChanges();

    expect(component.view()).toBe('SEARCH');
    expect(component.selectedArtist()).toBeNull();
    expect(component.selectedAlbum()).toBeNull();
    expect(component.pageIndex()).toBe(0);
    expect(component.totalElements()).toBe(0);

    expect(fixture.nativeElement.querySelector('.back-btn')).toBeNull();
    expect(fixture.nativeElement.querySelector('mat-paginator')).toBeNull();
  });

  it('should return to search when clicking Back from an album opened directly', () => {
    component.selectAlbum(album);
    fixture.detectChanges();

    fixture.nativeElement.querySelector('.back-btn').click();
    fixture.detectChanges();

    expect(component.view()).toBe('SEARCH');
    expect(component.selectedAlbum()).toBeNull();
    expect(component.selectedArtist()).toBeNull();
  });

  it('should return to the artist when clicking Back from an artist album', () => {
    component.selectArtist(artist);
    component.selectAlbum(album);
    fixture.detectChanges();

    fixture.nativeElement.querySelector('.back-btn').click();
    fixture.detectChanges();

    expect(component.view()).toBe('ARTIST');
    expect(component.selectedArtist()).toEqual(artist);
    expect(component.selectedAlbum()).toBeNull();

    expect(artistServiceMock.getArtistAlbums)
      .toHaveBeenCalledTimes(2);

    expect(fixture.nativeElement.querySelector('app-album-card'))
      .not.toBeNull();

    expect(fixture.nativeElement.querySelector('app-track-card'))
      .toBeNull();
  });

  it('should reset pagination when returning to the artist view', () => {
    component.selectArtist(artist);
    component.selectAlbum(album);

    component.pageIndex.set(2);

    component.goBack();

    expect(component.view()).toBe('ARTIST');
    expect(component.pageIndex()).toBe(0);

    expect(artistServiceMock.getArtistAlbums)
      .toHaveBeenLastCalledWith('1', 0, 10);
  });

  // Page changes

  it('should not request pagination in the search view', () => {
    component.onPageChange({
      pageIndex: 1,
      pageSize: 20,
      length: 30
    });

    expect(component.pageSize()).toBe(20);

    expect(artistServiceMock.getArtistAlbums)
      .not.toHaveBeenCalled();

    expect(albumServiceMock.getAlbumTracks)
      .not.toHaveBeenCalled();
  });
});
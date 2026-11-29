import { Component, input, output } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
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
  template: '<button (click)="searchQuery.emit(\'test\')">Search</button>'
})
class SearchBarStub {
  navigateOnSearch = input(true);
  searchQuery = output<string>();
}

@Component({
  selector: 'app-artist-card',
  template: '<p>{{ artist().name }}</p>'
})
class ArtistCardStub {
  artist = input.required<Artist>();
  navigateOnSearch = input(true);
}

@Component({
  selector: 'app-album-card',
  template: '<p>{{ album().name }}</p>'
})
class AlbumCardStub {
  album = input.required<Album>();
  navigateOnSearch = input(true);
}

@Component({
  selector: 'app-track-card',
  template: `
    <p>{{ track().name }}</p>
    <button (click)="addTrack.emit(track())">Add track</button>
  `
})
class TrackCardStub {
  track = input.required<Track>();
  mode = input(1);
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

  // Test search results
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

    artistServiceMock.getArtist.mockReturnValue(of({}));
    artistServiceMock.getArtistAlbums.mockReturnValue(of({
      content: [album],
      totalElements: 1,
      totalPages: 1,
      number: 0,
      size: 10
    }));

    albumServiceMock.getAlbum.mockReturnValue(of({}));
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
        imports: [SearchBar, ArtistCard, AlbumCard, TrackCard]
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

  it('should display the search results', () => {
    component.search('test');
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(searchServiceMock.search)
      .toHaveBeenCalledWith('test');

    expect(element.querySelector('app-artist-card').textContent)
      .toContain('Test artist');

    expect(element.querySelector('app-album-card').textContent)
      .toContain('Test album');

    expect(element.querySelector('app-track-card').textContent)
      .toContain('Test track');
  });

  it('should search when the search bar emits a query', () => {
    const button = fixture.nativeElement.querySelector('app-search-bar button');

    button.click();
    fixture.detectChanges();

    expect(searchServiceMock.search)
      .toHaveBeenCalledWith('test');

    expect(searchServiceMock.search)
      .toHaveBeenCalledTimes(1);
  });

  it('should display the loading message while searching', () => {
    const response = new Subject<SearchResponse>();
    searchServiceMock.search.mockReturnValue(response.asObservable());

    component.search('test');
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(component.loading())
      .toBe(true);

    expect(element.querySelector('mat-spinner'))
      .not.toBeNull();

    expect(element.querySelector('.loading-container').textContent)
      .toContain('Fetching external data');

    expect(element.querySelector('app-artist-card'))
      .toBeNull();

    response.next(searchResults);
    response.complete();
    fixture.detectChanges();

    expect(component.loading())
      .toBe(false);

    expect(element.querySelector('mat-spinner'))
      .toBeNull();
  });

  it('should reset the search state when starting a new search', () => {
    component.selectedArtist.set(artist);
    component.selectedAlbum.set(album);
    component.view.set('ALBUM');
    component.pageIndex.set(2);
    component.totalElements.set(30);

    component.search('new search');

    expect(component.view())
      .toBe('SEARCH');

    expect(component.selectedArtist())
      .toBeNull();

    expect(component.selectedAlbum())
      .toBeNull();

    expect(component.pageIndex())
      .toBe(0);

    expect(component.totalElements())
      .toBe(0);

    expect(component.searchResults())
      .toEqual(searchResults);
  });

  it('should handle an error when searching', () => {
    const error = new Error('Search error');
    const consoleErrorMock = vi.spyOn(console, 'error')
      .mockImplementation(() => {});

    try {
      searchServiceMock.search.mockReturnValue(
        throwError(() => error)
      );

      component.search('test');
      fixture.detectChanges();

      expect(consoleErrorMock)
        .toHaveBeenCalledWith(error);

      expect(component.loading())
        .toBe(false);

      expect(component.searchResults())
        .toBeNull();
    } finally {
      consoleErrorMock.mockRestore();
    }
  });

  it('should display artist albums when an artist is selected', () => {
    component.selectArtist(artist);
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(artistServiceMock.getArtist)
      .toHaveBeenCalledWith('1');

    expect(artistServiceMock.getArtistAlbums)
      .toHaveBeenCalledWith('1', 0, 10);

    expect(component.view())
      .toBe('ARTIST');

    expect(component.selectedArtist())
      .toEqual(artist);

    expect(element.querySelector('app-album-card').textContent)
      .toContain('Test album');

    expect(element.querySelector('mat-paginator'))
      .not.toBeNull();

    expect(element.querySelector('.back-btn'))
      .not.toBeNull();
  });

  it('should handle an error when loading an artist', () => {
    const error = new Error('Artist error');
    const consoleErrorMock = vi.spyOn(console, 'error')
      .mockImplementation(() => {});

    try {
      artistServiceMock.getArtist.mockReturnValue(
        throwError(() => error)
      );

      component.selectArtist(artist);

      expect(consoleErrorMock)
        .toHaveBeenCalledWith(error);

      expect(component.loading())
        .toBe(false);

      expect(artistServiceMock.getArtistAlbums)
        .not.toHaveBeenCalled();
    } finally {
      consoleErrorMock.mockRestore();
    }
  });

  it('should display album tracks when an album is selected', () => {
    component.selectAlbum(album);
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(albumServiceMock.getAlbum)
      .toHaveBeenCalledWith(1);

    expect(albumServiceMock.getAlbumTracks)
      .toHaveBeenCalledWith(1, 0, 10);

    expect(component.view())
      .toBe('ALBUM');

    expect(component.selectedAlbum())
      .toEqual(album);

    expect(element.querySelector('app-track-card').textContent)
      .toContain('Test track');

    expect(element.querySelector('mat-paginator'))
      .not.toBeNull();

    expect(element.querySelector('.back-btn'))
      .not.toBeNull();
  });

  it('should handle an error when loading an album', () => {
    const error = new Error('Album error');
    const consoleErrorMock = vi.spyOn(console, 'error')
      .mockImplementation(() => {});

    try {
      albumServiceMock.getAlbum.mockReturnValue(
        throwError(() => error)
      );

      component.selectAlbum(album);

      expect(consoleErrorMock)
        .toHaveBeenCalledWith(error);

      expect(component.loading())
        .toBe(false);

      expect(albumServiceMock.getAlbumTracks)
        .not.toHaveBeenCalled();
    } finally {
      consoleErrorMock.mockRestore();
    }
  });

  it('should update pagination when browsing artist albums', () => {
    component.selectArtist(artist);

    artistServiceMock.getArtistAlbums.mockReturnValue(of({
      content: [album],
      totalElements: 25,
      totalPages: 3,
      number: 1,
      size: 10
    }));

    component.onPageChange({
      pageIndex: 1,
      pageSize: 10,
      length: 25
    });
    fixture.detectChanges();

    expect(artistServiceMock.getArtistAlbums)
      .toHaveBeenCalledWith('1', 1, 10);

    expect(component.pageIndex())
      .toBe(1);

    expect(component.totalElements())
      .toBe(25);

    expect(component.artistAlbums())
      .toEqual([album]);
  });

  it('should update pagination when browsing album tracks', () => {
    component.selectAlbum(album);

    albumServiceMock.getAlbumTracks.mockReturnValue(of({
      content: [track],
      totalElements: 25,
      totalPages: 3,
      number: 1,
      size: 10
    }));

    component.onPageChange({
      pageIndex: 1,
      pageSize: 10,
      length: 25
    });
    fixture.detectChanges();

    expect(albumServiceMock.getAlbumTracks)
      .toHaveBeenCalledWith(1, 1, 10);

    expect(component.pageIndex())
      .toBe(1);

    expect(component.totalElements())
      .toBe(25);

    expect(component.albumTracks())
      .toEqual([track]);
  });

  it('should update the page size when pagination changes', () => {
    component.selectArtist(artist);

    component.onPageChange({
      pageIndex: 0,
      pageSize: 20,
      length: 25
    });

    expect(component.pageSize())
      .toBe(20);

    expect(artistServiceMock.getArtistAlbums)
      .toHaveBeenCalledWith('1', 0, 20);
  });

  it('should emit the selected track', () => {
    component.search('test');
    fixture.detectChanges();

    const trackSelectedMock = vi.fn();
    component.trackSelected.subscribe(trackSelectedMock);

    const button = fixture.nativeElement.querySelector('app-track-card button');

    button.click();

    expect(trackSelectedMock)
      .toHaveBeenCalledWith(track);

    expect(trackSelectedMock)
      .toHaveBeenCalledTimes(1);
  });

  it('should return to the artist view when going back from an album', () => {
    component.selectArtist(artist);
    component.selectAlbum(album);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('.back-btn');

    button.click();
    fixture.detectChanges();

    expect(component.view())
      .toBe('ARTIST');

    expect(component.selectedArtist())
      .toEqual(artist);

    expect(component.selectedAlbum())
      .toBeNull();

    expect(artistServiceMock.getArtistAlbums)
      .toHaveBeenLastCalledWith('1', 0, 10);

    expect(fixture.nativeElement.querySelector('app-album-card'))
      .not.toBeNull();
  });

  it('should return to the search view when going back from an artist', () => {
    component.selectArtist(artist);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('.back-btn');

    button.click();
    fixture.detectChanges();

    expect(component.view())
      .toBe('SEARCH');

    expect(component.selectedArtist())
      .toBeNull();

    expect(component.selectedAlbum())
      .toBeNull();

    expect(component.pageIndex())
      .toBe(0);

    expect(component.totalElements())
      .toBe(0);

    expect(fixture.nativeElement.querySelector('.back-btn'))
      .toBeNull();

    expect(fixture.nativeElement.querySelector('mat-paginator'))
      .toBeNull();
  });

  it('should return directly to search from an album without a selected artist', () => {
    component.selectAlbum(album);
    fixture.detectChanges();

    fixture.nativeElement.querySelector('.back-btn').click();
    fixture.detectChanges();

    expect(component.view())
      .toBe('SEARCH');

    expect(component.selectedAlbum())
      .toBeNull();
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

      expect(consoleErrorMock)
        .toHaveBeenCalledWith(error);

      expect(component.loading())
        .toBe(false);

      expect(component.artistAlbums())
        .toEqual([]);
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

      expect(consoleErrorMock)
        .toHaveBeenCalledWith(error);

      expect(component.loading())
        .toBe(false);

      expect(component.albumTracks())
        .toEqual([]);
    } finally {
      consoleErrorMock.mockRestore();
    }
  });
});
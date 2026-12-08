import { Component, inject, signal, output, input } from '@angular/core';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { finalize } from 'rxjs';

import { Track } from '../../model/track.model';
import { Album } from '../../model/album.model';
import { Artist } from '../../model/artist.model';
import { SearchResponse } from '../../model/search.model';

import { AlbumService } from '../../services/album.services';
import { ArtistService } from '../../services/artist.services';
import { SearchService } from '../../services/search.services';

import { SearchBar } from '../search-bar/search-bar';
import { ArtistCard } from '../cards/artist-card/artist-card';
import { AlbumCard } from '../cards/album-card/album-card';
import { TrackCard } from '../cards/track-card/track-card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';

@Component({
  imports: [
    MatPaginatorModule,
    MatProgressSpinnerModule,
    MatIconModule,
    MatButtonModule,
    SearchBar,
    ArtistCard,
    AlbumCard,
    TrackCard
  ],
  selector: 'app-search-component',
  styleUrl: './search-component.css',
  templateUrl: './search-component.html',
})
export class SearchComponent {
  private readonly artistService = inject(ArtistService);
  private readonly albumService = inject(AlbumService);
  private readonly searchService = inject(SearchService);

  trackSelected = output<Track>();
  trackMode = input<number>(3);

  loading = signal(false);
  view = signal<'SEARCH' | 'ARTIST' | 'ALBUM'>('SEARCH');

  searchResults = signal<SearchResponse | null>(null);
  artistAlbums = signal<Album[]>([]);
  albumTracks = signal<Track[]>([]);

  selectedArtist = signal<Artist | null>(null);
  selectedAlbum = signal<Album | null>(null);

  pageIndex = signal(0);
  pageSize = signal(10);
  totalElements = signal(0);

  search(query: string): void {
    this.loading.set(true);
    this.pageIndex.set(0);
    this.totalElements.set(0);
    this.selectedArtist.set(null);
    this.selectedAlbum.set(null);
    this.view.set('SEARCH');
    this.searchResults.set(null);

    this.searchService.search(query)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (results) => this.searchResults.set(results),
        error: (error) => console.error(error)
      });
  }

  selectArtist(artist: Artist): void {
    this.loading.set(true);
    this.selectedArtist.set(artist);
    this.pageIndex.set(0);
    this.view.set('ARTIST');

    this.artistService.getArtist(artist.id.toString()).subscribe({
      next: () => this.loadArtistAlbums(),
      error: (error) => {
        console.error(error);
        this.loading.set(false);
      }
    });
  }

  loadArtistAlbums(page: number = 0): void {
    const id = this.selectedArtist()?.id.toString();
    if (!id) return;

    this.artistService.getArtistAlbums(id, page, this.pageSize())
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (response) => {
          this.artistAlbums.set(response.content);
          this.totalElements.set(response.totalElements);
          this.pageIndex.set(page);
        },
        error: (error) => console.error(error)
      });
  }

  selectAlbum(album: Album): void {
    this.loading.set(true);
    this.selectedAlbum.set(album);
    this.pageIndex.set(0);
    this.view.set('ALBUM');

    this.albumService.getAlbum(album.id).subscribe({
      next: () => this.loadAlbumTracks(),
      error: (error) => {
        console.error(error);
        this.loading.set(false);
      }
    });
  }

  loadAlbumTracks(page: number = 0): void {
    const id = this.selectedAlbum()?.id;
    if (id == null) return;

    this.albumService.getAlbumTracks(id, page, this.pageSize())
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (response) => {
          this.albumTracks.set(response.content);
          this.totalElements.set(response.totalElements);
          this.pageIndex.set(page);
        },
        error: (error) => console.error(error)
      });
  }

  onPageChange(event: PageEvent): void {
    this.pageSize.set(event.pageSize);

    if (this.view() === 'ARTIST') {
      this.loadArtistAlbums(event.pageIndex);
    } else if (this.view() === 'ALBUM') {
      this.loadAlbumTracks(event.pageIndex);
    }
  }

  selectTrack(track: Track): void {
    this.trackSelected.emit(track);
  }

  goBack(): void {
    if (this.view() === 'ALBUM' && this.selectedArtist()) {
        this.selectedAlbum.set(null);
        this.view.set('ARTIST');
        this.loading.set(true);
        this.loadArtistAlbums();
    } else {
        this.selectedArtist.set(null);
        this.selectedAlbum.set(null);
        this.view.set('SEARCH');
        this.pageIndex.set(0);
        this.totalElements.set(0);
    }
    }
}
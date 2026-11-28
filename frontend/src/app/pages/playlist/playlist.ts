import { Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { finalize } from 'rxjs';

import { MatIconModule } from '@angular/material/icon';
import { Playlist } from '../../model/playlist.model';
import { ActivatedRoute, Router } from '@angular/router';
import { PlaylistService } from '../../services/playlist.services';
import { Track } from '../../model/track.model';
import { SearchBar } from '../../components/search-bar/search-bar';
import { SearchResponse } from '../../model/search.model';
import { Album } from '../../model/album.model';
import { ArtistCard } from '../../components/cards/artist-card/artist-card';
import { AlbumCard } from '../../components/cards/album-card/album-card';
import { TrackCard } from '../../components/cards/track-card/track-card';
import { AlbumService } from '../../services/album.services';
import { ArtistService } from '../../services/artist.services';
import { Artist } from '../../model/artist.model';
import { SearchService } from '../../services/search.services';

@Component({
  imports: [MatIconModule, FormsModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatExpansionModule, MatPaginatorModule,
    MatProgressSpinnerModule, SearchBar, ArtistCard, AlbumCard, TrackCard],
  selector: 'playlist',
  styleUrl: './playlist.css',
  templateUrl: './playlist.html',
})
export class PlaylistEditor {
  private readonly route = inject(ActivatedRoute);
  private readonly playlistService = inject(PlaylistService);
  private readonly artistService = inject(ArtistService);
  private readonly albumService = inject(AlbumService);
  private readonly searchService = inject(SearchService);
  private readonly router = inject(Router);
  
  playlist = signal<Playlist | null>(null);
  draftImage = signal<string | null>(null);

  name: string = '';
  description: string = '';
  tracks = signal<Track[]>([]);
  loading = signal(false);

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id');

    if (id !== null) {
      this.playlistService.getPlaylist(Number(id)).subscribe({
        next: (playlist) => {
          this.playlist.set(playlist);
          this.name = playlist.name;
          this.description = playlist.description ?? '';
          this.tracks.set(playlist.tracks ?? []);
        }
      });
    }
  }

  view = signal<'SEARCH' | 'ARTIST' | 'ALBUM'>('SEARCH');
  searchResults = signal<SearchResponse | null>(null);
  artistAlbums = signal<Album[]>([]);
  albumTracks = signal<Track[]>([]);

  selectedArtist = signal<Artist | null>(null);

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
      .subscribe(response => {
        this.artistAlbums.set(response.content);
        this.totalElements.set(response.totalElements);
        this.pageIndex.set(page);
      });
  }

  selectedAlbum = signal<Album | null>(null);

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

  addTrack(track: Track) {
    this.tracks.update(tracks => [...tracks, track]);
  }

  onPhotoSelected(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => this.draftImage.set(reader.result as string);
    reader.readAsDataURL(file);
  }

  deleteFromPlaylist(track: Track): void {
    this.tracks.update(tracks =>
      tracks.filter(t => t.id !== track.id)
    );
  }

  private buildPlaylist(): Playlist {
    const current = this.playlist();

    return {
      id: current?.id ?? 0,
      name: this.name.trim(),
      description: this.description.trim(),
      creationDate: current?.creationDate ?? new Date().toISOString(),
      size: this.tracks().length,
      image: {
        width: current?.image?.width ?? 0,
        height: current?.image?.height ?? 0,
        url: this.draftImage() ?? current?.image?.url ?? ''
      },
      tracks: this.tracks()
    };
  }

  createPlaylist(): void {
    if (!this.name.trim()) return;

    this.playlistService.addPlaylist(this.buildPlaylist()).subscribe({
      next: () => this.router.navigate(['/player']),
      error: (error) => console.error(error)
    });
  }

  updatePlaylist(): void {
    const id = this.playlist()?.id;
    if (id == null || !this.name.trim()) return;

    this.playlistService.modifyPlaylist(id, this.buildPlaylist()).subscribe({
      next: () => this.router.navigate(['/player']),
      error: (error) => console.error(error)
    });
  }

  discardChanges(): void {
    const confirmed = confirm(
      'Are you sure you want to discard your changes?'
    );

    if (!confirmed) return;

    this.router.navigate(['/player']);
  }

  deleting = signal(false);

  deletePlaylist(): void {
    const playlist = this.playlist();
    if (!playlist || this.deleting()) return;

    const confirmed = confirm(
      `Are you sure you want to delete "${playlist.name}"?`
    );

    if (!confirmed) return;

    this.deleting.set(true);

    this.playlistService.deletePlaylist(playlist.id)
      .pipe(finalize(() => this.deleting.set(false)))
      .subscribe({
        next: () => this.router.navigate(['/player']),
        error: (error) => console.error(error)
      });
  }
}
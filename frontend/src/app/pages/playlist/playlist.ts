import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';

import { Playlist } from '../../model/playlist.model';
import { Track } from '../../model/track.model';
import { PlaylistService } from '../../services/playlist.services';
import { TrackCard } from '../../components/cards/track-card/track-card';
import { SearchComponent } from '../../components/search-component/search-component';
import { AuthService } from '../../services/auth.services';
import { RestrictedAccess } from '../../components/restricted-access/restricted-access';

@Component({
  imports: [MatIconModule, FormsModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatExpansionModule, 
    TrackCard, SearchComponent, RestrictedAccess ],
  selector: 'playlist',
  styleUrl: './playlist.css',
  templateUrl: './playlist.html',
})
export class PlaylistEditor {
  private readonly route = inject(ActivatedRoute);
  private readonly playlistService = inject(PlaylistService);
  readonly authService = inject(AuthService);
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
      image: this.draftImage() ?? current?.image ?? '',
      tracks: this.tracks()
    };
  }

  createPlaylist(): void {
    if (!this.name.trim()) return;

    this.playlistService.addPlaylist(this.buildPlaylist()).subscribe({
      next: () => void this.router.navigate(['/player']),
      error: (error) => console.error(error)
    });
  }

  updatePlaylist(): void {
    const id = this.playlist()?.id;
    if (id == null || !this.name.trim()) return;

    this.playlistService.modifyPlaylist(id, this.buildPlaylist()).subscribe({
      next: () => void this.router.navigate(['/player']),
      error: (error) => console.error(error)
    });
  }

  discardChanges(): void {
    const confirmed = confirm(
      'Are you sure you want to discard your changes?'
    );

    if (!confirmed) return;

    void this.router.navigate(['/player']);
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
        next: () => void this.router.navigate(['/player']),
        error: (error) => console.error(error)
      });
  }

    login(): void {
    void this.router.navigate(['/login'], {
      queryParams: { returnUrl: this.router.url }
    });
  }

  register(): void {
    void this.router.navigate(['/register'], {
      queryParams: { returnUrl: this.router.url }
    });
  }
}
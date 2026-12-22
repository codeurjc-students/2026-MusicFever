import { Component, inject, input, output, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';

import { Track } from '../../../model/track.model';
import { QueueService } from '../../../services/queue.services';
import { PlayerStateService } from '../../../services/player-state.services';
import { Playlist } from '../../../model/playlist.model';
import { PlaylistService } from '../../../services/playlist.services';
import { AuthService } from '../../../services/auth.services';
import { RoomTrack } from '../../../model/room.model';
import { DatePipe } from '@angular/common';
import { SearchService } from '../../../services/search.services';

@Component({
  imports: [MatIconModule, MatMenuModule, MatTooltipModule, DatePipe],
  selector: 'app-track-card',
  styleUrls: ['../cards.css', './track-card.css'],
  templateUrl: './track-card.html',
})
export class TrackCard {
  private readonly snackBar = inject(MatSnackBar);
  private readonly playerState = inject(PlayerStateService);
  private readonly searchService = inject(SearchService);
  private readonly router = inject(Router);
  authService = inject(AuthService);

  track = input.required<Track>();
  roomTrack = input<RoomTrack | null>(null);
  addTrack = output<Track>();
  deleteTrack = output<Track>();
  blocked = input<boolean>(false);
  updating = input<boolean>(false);

  /*
    Mode 1: search display
    Mode 2: queue display
    Mode 3: add to playlist display
    Mode 4: delete from playlist
    Mode 5: add to room queue
    Mode 6: room history display
  */
  mode = input<number>(1);

  play(): void {
    this.playerState.playTrack(this.track().id);
    this.snackBar.open(`Playing ${this.track().name}`, 'OK', {
      duration: 3000,
    });
  }
  
  private readonly queueService = inject(QueueService);

  playNext() {
    this.queueService.addNextTrackToQueue(this.track().id).subscribe({
      next: () => {
        this.snackBar.open(`${this.track().name} added next!`, 'OK', {
          duration: 3000,
        });
      },
      error: (err) => {
        console.error('Error adding next track:', err);
      },
    });
  }

  onQueue() {
    this.queueService.addTrackToQueue(this.track().id).subscribe({
      next: () => {
        this.snackBar.open(`${this.track().name} added to queue!`, 'OK', {
          duration: 3000,
        });
      },
      error: (err) => {
        console.error('Error adding track to queue:', err);
      },
    });
  }

  private readonly playlistService = inject(PlaylistService);

  playlists = signal<Playlist[]>([]);
  loadingPlaylists = signal(false);

  loadPlaylists(): void {
    this.loadingPlaylists.set(true);

    this.playlistService.getUserPlaylists(0, 100).subscribe({
      next: (page) => {
        this.playlists.set(page.content);
        this.loadingPlaylists.set(false);
      },
      error: (err) => {
        console.error('Error loading playlists:', err);
        this.loadingPlaylists.set(false);
      }
    });
  }

  addToPlaylist(playlist: Playlist): void {
    this.playlistService.addSongToPlaylist(playlist.id, this.track().id).subscribe({
      next: () => {
        this.snackBar.open(`${this.track().name} added to ${playlist.name}!`, 'OK', {
          duration: 3000,
        });
      },
      error: (err) => {
        console.error('Error adding track to playlist:', err);
      },
    });
  }

  emitTrack(): void {
    this.addTrack.emit(this.track());
  }

  deleteFromPlaylist(){
    this.deleteTrack.emit(this.track());
  }

  goToLogin(): void {
    void this.router.navigate(['/login'], {
      queryParams: { returnUrl: this.router.url }
    });
  }

  goToSearch(): void {
    const query = this.track().name;

    this.searchService.searchQuery.set(query);

    void this.router.navigate(['/search'], {
        queryParams: { search: query }
    });
  }
}

import { Component, inject, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { Playlist } from '../../../model/playlist.model';
import { Router } from '@angular/router';
import { PlayerStateService } from '../../../services/player-state.services';

@Component({
  imports: [MatIconModule],
  selector: 'app-playlist-card',
  styleUrls: ['../cards.css', './playlist-card.css'],
  templateUrl: './playlist-card.html',
})
export class PlaylistCard {
  playlist = input.required<Playlist>();
  selected = input<boolean>(false);
  mode = input<number>(1);
  readonly adminPlaylist = input<boolean>(false);

  private readonly router = inject(Router);
  private readonly playerState = inject(PlayerStateService);

  play(): void {
    this.playerState.playPlaylist(this.playlist().id);
  }

  edit() {
    void this.router.navigate(['/modify', this.playlist().id]);
  }

  playlistSelected = output<Playlist>();

  selectPlaylist(): void {
    void this.playlistSelected.emit(this.playlist());
  }
}
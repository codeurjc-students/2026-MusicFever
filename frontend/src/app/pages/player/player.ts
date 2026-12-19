import { Component, effect, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';

import { PlayerStateService } from '../../services/player-state.services';
import { TrackCard } from '../../components/cards/track-card/track-card';
import { AuthService } from '../../services/auth.services';
import { PlayerComponent } from '../../components/player-component/player-component';
import { PlaylistSelector } from '../../components/playlist-selector/playlist-selector';
import { RestrictedAccess } from '../../components/restricted-access/restricted-access';

@Component({
  imports: [
    TrackCard,
    PlayerComponent,
    PlaylistSelector,
    MatButtonModule,
    MatIconModule,
    RestrictedAccess
  ],
  selector: 'app-player',
  styleUrls: [
    '../../components/player-component/player-shared.css',
    './player.css'
  ],
  templateUrl: './player.html',
})
export class Player {
  readonly playerState = inject(PlayerStateService);
  readonly authService = inject(AuthService);

  queue = this.playerState.queue;

  constructor() {
    effect(() => {
      if (this.authService.currentUser()) {
        this.playerState.loadPlayer();
      }
    });
  }

  clearQueue(): void {
    const confirmed = confirm(
      'Are you sure you want to clear the queue?'
    );

    if (!confirmed) return;

    this.playerState.clearQueue();
  }
}
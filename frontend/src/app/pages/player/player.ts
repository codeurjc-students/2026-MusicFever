import { Component, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { Router } from '@angular/router';

import { PlayerStateService } from '../../services/player-state.services';
import { TrackCard } from '../../components/cards/track-card/track-card';
import { AuthService } from '../../services/auth.services';
import { PlayerComponent } from '../../components/player-component/player-component';
import { PlaylistSelector } from '../../components/playlist-selector/playlist-selector';

@Component({
  imports: [
    TrackCard,
    PlayerComponent,
    PlaylistSelector,
    MatButtonModule,
    MatIconModule
  ],
  selector: 'app-player',
  styleUrl: './player.css',
  templateUrl: './player.html',
})
export class Player {
  readonly playerState = inject(PlayerStateService);
  private readonly router = inject(Router);
  readonly authService = inject(AuthService);

  queue = this.playerState.queue;

  ngOnInit(): void {
    this.playerState.loadPlayer();
  }

  clearQueue(): void {
    const confirmed = confirm(
      'Are you sure you want to clear the queue?'
    );

    if (!confirmed) return;

    this.playerState.clearQueue();
  }

  login(): void {
    this.router.navigate(['/login'], {
      queryParams: { returnUrl: this.router.url }
    });
  }

  register(): void {
    this.router.navigate(['/register'], {
      queryParams: { returnUrl: this.router.url }
    });
  }
}
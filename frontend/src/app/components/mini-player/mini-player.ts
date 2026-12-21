import { Component, inject } from '@angular/core';
import {MatIconModule} from '@angular/material/icon';
import { PlayerStateService } from '../../services/player-state.services';

@Component({
  imports: [MatIconModule],
  selector: 'app-mini-player',
  styleUrl: './mini-player.css',
  templateUrl: './mini-player.html',
})
export class MiniPlayer {
  readonly playerState = inject(PlayerStateService);
  currentTrack = this.playerState.currentTrack;
  isPlaying = this.playerState.isPlaying;

  togglePlay(): void {
    void this.playerState.togglePlay();
  }

  nextTrack(): void {
    this.playerState.nextTrack();
  }
}

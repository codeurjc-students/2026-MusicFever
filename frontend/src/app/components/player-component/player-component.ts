import { Component, inject, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';

import { PlayerStateService } from '../../services/player-state.services';

@Component({
  imports: [
    MatIconModule,
    MatButtonModule,
    MatProgressBarModule
  ],
  selector: 'app-player-component',
  styleUrl: './player-component.css',
  templateUrl: './player-component.html',
})
export class PlayerComponent {
  private readonly playerState = inject(PlayerStateService);
  showControls = input<boolean>(true);
  
  currentTrack = this.playerState.currentTrack;
  isPlaying = this.playerState.isPlaying;
  canGoPrevious = this.playerState.canGoPrevious;
  canGoNext = this.playerState.canGoNext;

  togglePlay(): void {
    this.playerState.togglePlay();
  }

  previousTrack(): void {
    this.playerState.previousTrack();
  }

  nextTrack(): void {
    this.playerState.nextTrack();
  }
}
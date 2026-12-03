import { Component, inject, input, computed } from '@angular/core';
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
  mode = input<number>(1);
  
  currentTrack = computed(() =>
    this.mode() === 1 ? this.playerState.currentTrack() : null
  );

  isPlaying = computed(() =>
      this.mode() === 1 ? this.playerState.isPlaying() : false
  );

  canGoPrevious = computed(() =>
      this.mode() === 1 ? this.playerState.canGoPrevious() : false
  );

  canGoNext = computed(() =>
      this.mode() === 1 ? this.playerState.canGoNext() : false
  );

  togglePlay(): void {
    if (this.mode() === 1) {
        this.playerState.togglePlay();
    } else {
        // TODO: Room player
    }
  }

  previousTrack(): void {
      if (this.mode() === 1) {
          this.playerState.previousTrack();
      } else {
          // TODO: Room player
      }
  }

  nextTrack(): void {
      if (this.mode() === 1) {
          this.playerState.nextTrack();
      } else {
          // TODO: Room player
      }
  }
}
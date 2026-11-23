import { Component, computed, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';

import { QueueService } from '../../services/queue.services';
import { Track, TrackPlayer } from '../../model/track.model';
import { QueueTrackCard } from '../../components/cards/queue-track-card/queue-track-card';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { PlayerStateService } from '../../services/player-state.services';

@Component({
  imports: [QueueTrackCard, MatButtonModule, MatIconModule, MatProgressBarModule],
  selector: 'app-player',
  styleUrl: './player.css',
  templateUrl: './player.html',
})
export class Player {
  private readonly queueService = inject(QueueService);
  readonly playerState = inject(PlayerStateService);

  currentTrack = this.playerState.currentTrack;
  isPlaying = this.playerState.isPlaying;

  queue = this.playerState.queue;
  canGoPrevious = this.playerState.canGoPrevious;
  canGoNext = this.playerState.canGoNext;

  ngOnInit(): void {
    this.playerState.loadPlayer();
  }

  togglePlay(): void {
    this.playerState.togglePlay();
  }

  previousTrack(): void {
    this.playerState.previousTrack();
  }

  nextTrack(): void {
    this.playerState.nextTrack();
  }

  updateNavigation(): void {
    this.queueService.hasPrevious().subscribe({
      next: (value) => this.canGoPrevious.set(value),
    });
  }

  clearQueue(): void {
    this.playerState.clearQueue();
  }
}

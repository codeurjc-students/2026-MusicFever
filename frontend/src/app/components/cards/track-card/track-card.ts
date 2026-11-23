import { Component, inject, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';

import { Track } from '../../../model/track.model';
import { QueueService } from '../../../services/queue.services';
import { PlayerStateService } from '../../../services/player-state.services';

@Component({
  imports: [MatIconModule],
  selector: 'app-track-card',
  styleUrl: '../cards.css',
  templateUrl: './track-card.html',
})
export class TrackCard {
  private readonly snackBar = inject(MatSnackBar);
  private readonly playerState = inject(PlayerStateService);
  track = input.required<Track>();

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

  addToPlaylist(){
    // add to playlist action
  }
}

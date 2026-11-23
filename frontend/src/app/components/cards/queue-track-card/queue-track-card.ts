import { Component, inject, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';

import { Track } from '../../../model/track.model';
import { QueueService } from '../../../services/queue.services';

@Component({
  imports: [MatIconModule],
  selector: 'app-queue-track-card',
  styleUrl: '../cards.css',
  templateUrl: './queue-track-card.html',
})
export class QueueTrackCard {
  track = input.required<Track>();
}

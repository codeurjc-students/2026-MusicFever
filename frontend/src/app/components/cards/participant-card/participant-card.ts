import { Component, input } from '@angular/core';
import { RoomUser } from '../../../model/room.model';
import { MatIconModule } from '@angular/material/icon';

@Component({
  imports: [MatIconModule],
  selector: 'app-participant-card',
  styleUrl: '../cards.css',
  templateUrl: './participant-card.html',
})
export class ParticipantCard {
  participant = input.required<RoomUser>();
}

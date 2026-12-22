import { Component, input, inject, output } from '@angular/core';
import { Router } from '@angular/router';
import { Room } from '../../../model/room.model';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

@Component({
  imports: [MatButtonModule, MatIconModule],
  selector: 'app-room-card',
  styleUrls: ['../cards.css', './room-card.css'],
  templateUrl: './room-card.html',
})
export class RoomCard {
  private readonly router = inject(Router);

  room = input.required<Room>();
  viewDetails = output<Room>();

  goToOverview(): void {
    this.viewDetails.emit(this.room());
  }
}
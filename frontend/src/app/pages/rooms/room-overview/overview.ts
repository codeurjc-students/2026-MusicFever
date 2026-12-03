import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { QRCodeComponent } from 'angularx-qrcode';
import { MatSnackBar } from '@angular/material/snack-bar';
import { SafeUrl } from '@angular/platform-browser';

import { RoomService } from '../../../services/room.services';
import { Room } from '../../../model/room.model';
import { MatIconModule } from '@angular/material/icon';
import { PlayerComponent } from '../../../components/player-component/player-component';
import { SearchComponent } from '../../../components/search-component/search-component';
import { Track } from '../../../model/track.model';

@Component({
  imports: [MatIconModule, QRCodeComponent, PlayerComponent, SearchComponent],
  selector: 'app-overview',
  styleUrl: './overview.css',
  templateUrl: './overview.html',
})
export class Overview {
  private readonly route = inject(ActivatedRoute);
  private readonly roomService = inject(RoomService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly router = inject(Router);

  room = signal<Room | undefined>(undefined);
  qrDownloadUrl = signal<SafeUrl>('');

  ngOnInit(): void {
    const code = this.route.snapshot.paramMap.get('code');

    if (code !== null) {
      this.roomService.getRoom(code).subscribe({
        next: (response) => this.room.set(response),
        error: (error) => console.error(error)
      });
    }
  }

  copyCode(code: string): void {
    navigator.clipboard.writeText(code).then(() => {
        this.snackBar.open('Room code copied to clipboard', 'Close', {
            duration: 3000,
            horizontalPosition: 'center',
            verticalPosition: 'bottom'
        });
    });
  }

  addTrackToQueue(track: Track): void {
    console.log(track);
  }

  leaveRoom(): void {
    const room = this.room();
    if (!room) return;

    this.roomService.leaveRoom(room.code).subscribe({
        next: () => this.router.navigate(['/rooms']),
        error: (error) => console.error(error)
    });
  }

  closeRoom(): void {
      const room = this.room();
      if (!room) return;

      this.roomService.closeRoom(room.code).subscribe({
          next: () => this.router.navigate(['/rooms']),
          error: (error) => console.error(error)
      });
  }
}
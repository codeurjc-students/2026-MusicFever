import { Component, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { QRCodeComponent } from 'angularx-qrcode';
import { MatSnackBar } from '@angular/material/snack-bar';
import { SafeUrl } from '@angular/platform-browser';
import { MatRadioModule } from '@angular/material/radio';

import { RoomService } from '../../../services/room.services';
import { Room } from '../../../model/room.model';
import { MatIconModule } from '@angular/material/icon';
import { PlayerComponent } from '../../../components/player-component/player-component';
import { SearchComponent } from '../../../components/search-component/search-component';
import { Track } from '../../../model/track.model';
import { TrackCard } from '../../../components/cards/track-card/track-card';
import { MatButtonModule } from '@angular/material/button';
import { SpotifyPlaybackService } from '../../../services/spotify-playback.service';
import { RoomPlayerStateService } from '../../../services/room-player-state.services';

@Component({
  imports: [MatIconModule, QRCodeComponent, PlayerComponent, SearchComponent, TrackCard, MatButtonModule, MatRadioModule],
  selector: 'app-overview',
  styleUrl: './overview.css',
  templateUrl: './overview.html',
})
export class Overview {
  private readonly route = inject(ActivatedRoute);
  private readonly roomService = inject(RoomService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly router = inject(Router);
  private readonly player = viewChild(PlayerComponent);
  private readonly spotifyPlaybackService = inject(SpotifyPlaybackService);
  private readonly roomPlayerState = inject(RoomPlayerStateService);

  room = signal<Room | undefined>(undefined);
  qrDownloadUrl = signal<SafeUrl>('');

  queue = signal<Track[]>([]);
  addMode = signal<'HOST' | 'PARTICIPANT'>('HOST');

  ngOnInit(): void {
    const code = this.route.snapshot.paramMap.get('code');

    if (code !== null) {
        this.roomService.getRoom(code).subscribe({
            next: async (response) => {
                await this.spotifyPlaybackService.enterRoom(
                    response.id,
                    response.role
                );

                this.room.set(response);
                this.loadQueue();
            },
            error: (error) => console.error(error)
        });
    }
  }

  copyCode(code: string): void {
    void navigator.clipboard.writeText(code).then(() => {
        this.snackBar.open('Room code copied to clipboard', 'Close', {
            duration: 3000,
            horizontalPosition: 'center',
            verticalPosition: 'bottom'
        });
    });
  }

  loadQueue(): void {
    const room = this.room();
    if (!room) return;

    this.roomService.getRoomQueue(room.id).subscribe({
      next: (response) => this.queue.set(response),
      error: (error) => console.error(error)
    });
  }

  addTrackToQueue(track: Track): void {
    const room = this.room();
    if (!room) return;

    const request = room.role === 'HOST' && this.addMode() === 'HOST'
        ? this.roomService.addTrackAsHost(room.id, track)
        : this.roomService.addTrackAsParticipant(room.id, track);

    request.subscribe({
        next: () => {
            this.loadQueue();
            this.player()?.refreshRoomControls();
        },
        error: (error) => console.error(error)
    });
 }

  leaveRoom(): void {
    const room = this.room();
    if (!room) return;

    this.roomService.leaveRoom(room.code).subscribe({
        next: async () => {
            this.roomPlayerState.reset();
            await this.spotifyPlaybackService.exitRoom();
            void this.router.navigate(['/rooms']);
        },
        error: error => console.error(error)
    });
  }

  closeRoom(): void {
      const room = this.room();
      if (!room) return;

      this.roomService.closeRoom(room.code).subscribe({
          next: async () => {
              this.roomPlayerState.reset();
              await this.spotifyPlaybackService.exitRoom();
              void this.router.navigate(['/rooms']);
          },
          error: error => console.error(error)
      });
  }

  refreshRoom(): void {
    this.loadQueue();
    this.player()?.loadRoomCurrentTrack();
    this.player()?.refreshRoomControls();
  }
}
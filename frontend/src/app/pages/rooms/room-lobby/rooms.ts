import { Component, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { FormControl, FormsModule, ReactiveFormsModule, Validators  } from '@angular/forms';
import { of, filter, switchMap, finalize } from 'rxjs';

import { AuthService } from '../../../services/auth.services';
import { ActivatedRoute, Router } from '@angular/router';
import { RoomService } from '../../../services/room.services';
import { RestrictedAccess } from '../../../components/restricted-access/restricted-access';
import { PlaylistSelector } from '../../../components/playlist-selector/playlist-selector';
import { Playlist } from '../../../model/playlist.model';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatDialog } from '@angular/material/dialog';
import { SpotifyService } from '../../../services/spotify.services';
import { SpotifyWarningDialog } from '../../../components/dialogs/spotify-warning-dialog/spotify-warning-dialog';

@Component({
  imports: [MatIconModule, MatFormFieldModule, MatInputModule, FormsModule, ReactiveFormsModule, RestrictedAccess, PlaylistSelector],
  selector: 'app-rooms',
  styleUrl: './rooms.css',
  templateUrl: './rooms.html',
})
export class Rooms {
  readonly authService = inject(AuthService);
  private readonly roomService = inject(RoomService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  private readonly snackBar = inject(MatSnackBar);

  private readonly dialog = inject(MatDialog);
  private readonly spotifyService = inject(SpotifyService);

  readonly creatingRoom = signal(false);

  selectedOption = signal<'JOIN' | 'CREATE' | null>(null);

  roomCode = new FormControl('', { nonNullable: true });
  username = new FormControl('', {
      nonNullable: true,
      validators: [Validators.pattern(/^[^_].*$/)]
  });

  ngOnInit(): void {
    const code = this.route.snapshot.queryParamMap.get('code');

    if (code) {
      this.roomCode.setValue(code);
      this.selectedOption.set('JOIN');
    }
  }

  /* Join Room */
  tabJoinRoom() {
    this.selectedOption.set(
      this.selectedOption() === 'JOIN' ? null : 'JOIN'
    );
  }

  joinRoom(): void {
    this.roomService.joinRoom(
        this.roomCode.value,
        this.username.value
    ).subscribe({
        next: () => {
            void this.router.navigate(['/rooms', this.roomCode.value]);
        },
        error: (err) => {
            if (err.status === 404) {
                this.roomCode.setErrors({ invalidCode: true });
                this.roomCode.markAsTouched();
            } else if (err.status === 409) {
                this.username.setErrors({ userAlreadyExists: true });
                this.username.markAsTouched();
            }
        }
    });
  }

  /* Create Room */
  tabCreateRoom() {
    this.selectedOption.set(
      this.selectedOption() === 'CREATE' ? null : 'CREATE'
    );
  }

  selectedPlaylist = signal<Playlist | null>(null);

  onPlaylistSelected(playlist: Playlist): void {
      this.selectedPlaylist.set(playlist);
  }

  createRoom(): void {
    const playlist = this.selectedPlaylist();

    if (!playlist) {
        this.snackBar.open('Please select a playlist', 'OK', {
            duration: 3000
        });
        return;
    }

    if (!this.authService.currentUser() || this.creatingRoom()) {
        return;
    }

    this.creatingRoom.set(true);

    this.spotifyService.getConnectionStatus().pipe(
        switchMap(status => {
            if (status === 'CONNECTED') {
                return of(true);
            }

            return this.dialog.open(SpotifyWarningDialog, {
                width: '420px',
                maxWidth: '90vw',
                panelClass: 'spotify-warning-dialog'
            }).afterClosed();
        }),
        filter(confirmed => confirmed === true),
        switchMap(() => this.roomService.createRoom(playlist)),
        finalize(() => this.creatingRoom.set(false))
    ).subscribe({
        next: room => {
            void this.router.navigate(['/rooms', room.code]);
        },
        error: err => {
            this.snackBar.open(
                err.error?.message ?? 'Unable to check Spotify connection or create room',
                'OK',
                { duration: 3000 }
            );
        }
    });
  }

  /* Login Redirection */
  login(): void {
    void this.router.navigate(['/login'], {
      queryParams: {
        returnUrl: this.roomCode.value
          ? `/rooms?code=${encodeURIComponent(this.roomCode.value)}`
          : '/rooms'
      }
    });
  }
}
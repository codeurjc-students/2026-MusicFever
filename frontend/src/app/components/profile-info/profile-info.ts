import { Component, inject, input, output, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { FormControl, Validators, ReactiveFormsModule } from '@angular/forms';

import { UserService } from '../../services/user.services';
import { UserDisplay } from '../../model/user.model';
import { AuthService } from '../../services/auth.services';
import {
  SpotifyConnectionStatus,
  SpotifyService
} from '../../services/spotify.services';
import { SpotifyPlaybackService } from '../../services/spotify-playback.service';

@Component({
  selector: 'app-profile-info',
  imports: [
    MatIconModule,
    MatButtonModule,
    MatInputModule,
    ReactiveFormsModule
  ],
  templateUrl: './profile-info.html',
  styleUrl: './profile-info.css'
})
export class ProfileInfo {
  private readonly userService = inject(UserService);
  private readonly authService = inject(AuthService);
  private readonly spotifyService = inject(SpotifyService);
  private readonly spotifyPlaybackService = inject(SpotifyPlaybackService);

  readonly userProfile = input.required<UserDisplay>();
  readonly profileUpdated = output<UserDisplay>();

  isEditing = false;

  draftImage = signal<string | null>(null);

  draftEmail = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.email]
  });

  ngOnInit(): void {
    this.loadSpotifyStatus();
  }

  /* Profile Editing */
  startEditing(): void {
    this.draftEmail.reset(this.userProfile()?.email ?? '');
    this.isEditing = true;
  }

  discard(): void {
    this.isEditing = false;
    this.draftImage.set(null);
    this.draftEmail.reset();
  }

  saveChanges(): void {
    this.draftEmail.setValue(this.draftEmail.value.trim());
    if (this.draftEmail.invalid) {
      this.draftEmail.markAsTouched();
      return;
    }

    const user = this.userProfile();
    if (!user) return;

    const changes: { email?: string; image?: string } = {};
    const email = this.draftEmail.value.trim();
    const image = this.draftImage();

    if (email !== user.email) changes.email = email;
    if (image !== null) changes.image = image;

    if (Object.keys(changes).length === 0) {
      this.discard();
      return;
    }

    this.userService.updateProfile(changes).subscribe({
      next: updatedUser => {
        this.profileUpdated.emit(updatedUser);

        const activeUser = this.authService.currentUser();

        if (activeUser && updatedUser.profilePicture) {
          this.authService.setCurrentUser({
            ...activeUser,
            profilePicture: updatedUser.profilePicture
          });
        }

        this.discard();
      },
      error: error => {
        console.error('Profile could not be saved', error);
      }
    });
  }

  onPhotoSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => this.draftImage.set(reader.result as string);
    reader.readAsDataURL(file);
  }

  logout(): void {
    this.authService.logout();
  }

  /* App Connections */

  spotifyStatus = signal<SpotifyConnectionStatus | null>(null);
  spotifyLoading = signal(false);
  spotifyError = signal<string | null>(null);

  loadSpotifyStatus(): void {
    this.spotifyService.getConnectionStatus().subscribe({
      next: status => this.spotifyStatus.set(status),
      error: () => this.spotifyError.set('Unable to load Spotify status')
    });
  }

  connectSpotify(): void {
    if (this.spotifyLoading()) return;

    this.spotifyLoading.set(true);
    this.spotifyError.set(null);

    this.spotifyService.connectSpotify().subscribe({
      next: response => {
        try {
          const url = new URL(response.authorizationUrl);

          if (
            url.origin !== 'https://accounts.spotify.com' ||
            url.pathname !== '/authorize' ||
            url.username ||
            url.password
          ) {
            throw new Error('Invalid authorization URL');
          }

          window.location.assign(url.href);

        } catch {
          this.spotifyLoading.set(false);
          this.spotifyError.set('Invalid Spotify authorization URL');
        }
      },
      error: () => {
        this.spotifyLoading.set(false);
        this.spotifyError.set('Unable to connect Spotify');
      }
    });
  }

  disconnectSpotify(): void {
    if (this.spotifyLoading()) return;

    this.spotifyLoading.set(true);
    this.spotifyError.set(null);

    this.spotifyPlaybackService.disconnect();

    this.spotifyService.disconnectSpotify().subscribe({
      next: () => {
        this.spotifyStatus.set('DISCONNECTED');
        this.spotifyLoading.set(false);
        this.spotifyPlaybackService.simulationMode.set(true);
      },
      error: () => {
        this.spotifyLoading.set(false);
        this.spotifyError.set('Unable to disconnect Spotify');
      }
    });
  }
}
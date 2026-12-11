import { Component, inject, signal, computed } from '@angular/core';
import {MatTabsModule} from '@angular/material/tabs';
import {MatIconModule} from '@angular/material/icon';
import {MatButtonModule} from '@angular/material/button';
import { FormControl, Validators, ReactiveFormsModule } from '@angular/forms';
import { NgTemplateOutlet } from '@angular/common';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatInputModule } from '@angular/material/input';

import { UserService } from '../../services/user.services';
import { UserDisplay } from '../../model/user.model';
import { AuthService } from '../../services/auth.services';
import { Router } from '@angular/router';
import { Room } from '../../model/room.model';
import { RoomCard } from '../../components/cards/room-card/room-card';
import { RoomOverview } from '../../components/room-overview/room-overview';
import { SpotifyConnectionStatus, SpotifyService } from '../../services/spotify.services';
import { SpotifyPlaybackService } from '../../services/spotify-playback.service';

@Component({
  imports: [MatTabsModule, MatIconModule, MatButtonModule, MatInputModule, 
    MatPaginatorModule, NgTemplateOutlet, RoomCard, RoomOverview, ReactiveFormsModule],
  selector: 'app-profile',
  styleUrl: './profile.css',
  templateUrl: './profile.html',
})
export class Profile {
  router = inject(Router);
  private readonly userService = inject(UserService);
  private readonly authService = inject(AuthService);
  readonly userProfile = signal<UserDisplay | null>(null);

  isEditing = false;

  draftImage = signal<string | null>(null);
  draftEmail = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.email]
  });

  startEditing() {
    this.draftEmail.reset(this.userProfile()?.email ?? '');
    this.isEditing = true;
  }

  discard() {
    this.isEditing = false;
    this.draftImage.set(null);
    this.draftEmail.reset();
  }

  saveChanges() {
    if (this.draftEmail.invalid) {
      this.draftEmail.markAsTouched();
      return;
    }
    const user = this.userProfile();
    if (!user) return;

    const changes: { email?: string; image?: string } = {};
    const email = this.draftEmail.value.trim();
    const image = this.draftImage();

    if (email != null && email !== user.email) changes.email = email;
    if (image !== null) changes.image = image;

    if (Object.keys(changes).length === 0) {
      this.discard();
      return;
    }

    this.userService.updateProfile(changes).subscribe({
      next: (updatedUser) => {
        this.userProfile.set(updatedUser);

        const activeUser = this.authService.currentUser();
        if (activeUser && updatedUser.profilePicture) {
          this.authService.setCurrentUser({
            ...activeUser,
            profilePicture: updatedUser.profilePicture,
          });
        }

        this.discard();
      },
      error: (error) => {
        console.error('Profile could not be saved', error);
      },
    });
  }

  ngOnInit(): void {
    this.userService.getProfile().subscribe({
      next: (profile) => this.userProfile.set(profile),
    });
    this.loadRooms();
    this.loadSpotifyStatus();
  }

  onPhotoSelected(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => this.draftImage.set(reader.result as string);
    reader.readAsDataURL(file);
  }

  logout(){
    this.authService.logout();
  }

  stats(){
    this.router.navigate(['/stats']);
  }

  /* Rooms */
  rooms = signal<Room[]>([]);
  selectedRoomTab = signal(0);

  pageIndex = signal(0);
  pageSize = signal(5);

  hostedRooms = computed(() =>
      this.rooms().filter(room => room.role === 'HOST')
  );

  joinedRooms = computed(() =>
      this.rooms().filter(room => room.role === 'PARTICIPANT')
  );

  filteredRooms = computed(() => {
      switch (this.selectedRoomTab()) {
          case 1:
              return this.hostedRooms();
          case 2:
              return this.joinedRooms();
          default:
              return this.rooms();
      }
  });

  paginatedRooms = computed(() => {
      const start = this.pageIndex() * this.pageSize();
      return this.filteredRooms().slice(start, start + this.pageSize());
  });

loadRooms(): void {
    this.userService.getUserRooms().subscribe({
        next: rooms => {
            this.rooms.set(rooms);
        },
        error: error => {
            console.error('Error loading rooms:', error);
        }
    });
  }

  onRoomTabChange(index: number): void {
      this.selectedRoomTab.set(index);
      this.pageIndex.set(0);
  }

  onPageChange(event: PageEvent): void {
      this.pageIndex.set(event.pageIndex);
      this.pageSize.set(event.pageSize);
  }

  selectedRoom = signal<Room | null>(null);

  openOverview(room: Room): void {
      this.selectedRoom.set(room);
  }

  closeOverview(): void {
      this.selectedRoom.set(null);
  }

  /* App Connections */
  private readonly spotifyService = inject(SpotifyService);
  private readonly spotifyPlaybackService = inject(SpotifyPlaybackService);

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

          if (url.origin !== 'https://accounts.spotify.com' ||
              url.pathname !== '/authorize' ||
              url.username || url.password) {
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

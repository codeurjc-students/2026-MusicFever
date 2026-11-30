import { Component, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTabsModule } from '@angular/material/tabs';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';

import { PlayerStateService } from '../../services/player-state.services';
import { Playlist } from '../../model/playlist.model';
import { PlaylistService } from '../../services/playlist.services';
import { Router } from '@angular/router';
import { TrackCard } from '../../components/cards/track-card/track-card';
import { PlaylistCard } from '../../components/cards/playlist-card/playlist-card';
import { AuthService } from '../../services/auth.services';
import { PlayerComponent } from '../../components/player-component/player-component';

@Component({
  imports: [PlaylistCard, TrackCard, PlayerComponent,
    MatButtonModule, MatIconModule, MatTabsModule, MatPaginatorModule],
  selector: 'app-player',
  styleUrl: './player.css',
  templateUrl: './player.html',
})
export class Player {
  readonly playerState = inject(PlayerStateService);
  private readonly router = inject(Router);
  readonly authService = inject(AuthService);
  private readonly playlistService = inject(PlaylistService);

  globalPageIndex = 0;
  globalPageSize = 10;
  globalTotalElements = 0;

  personalPageIndex = 0;
  personalPageSize = 10;
  personalTotalElements = 0;

  queue = this.playerState.queue;

  globalPlaylists = signal<Playlist[]>([]);
  personalPlaylists = signal<Playlist[]>([]);

  selectedTab: 'global' | 'personal' = 'personal';

  ngOnInit(): void {
    this.playerState.loadPlayer();
    this.getPersonalPlaylists();
  }

  clearQueue(): void {
    const confirmed = confirm(
      'Are you sure you want to clear the queue?'
    );

    if (!confirmed) return;

    this.playerState.clearQueue();
  }

  onGlobalPageChange(event: PageEvent): void {
      this.globalPageIndex = event.pageIndex;
      this.globalPageSize = event.pageSize;
      this.getGlobalPlaylists();
  }

  getPersonalPlaylists(): void {
    this.playlistService.getUserPlaylists(
      this.personalPageIndex,
      this.personalPageSize
    ).subscribe({
      next: (response) => {
        console.log('Personal playlists:', response);
        this.personalPlaylists.set(response.content);
        this.personalTotalElements = response.totalElements;
      },
      error: (error) => console.error(error)
    });
  }

  getGlobalPlaylists(): void {
    this.playlistService.getGlobalPlaylists(
      this.globalPageIndex,
      this.globalPageSize
    ).subscribe(response => {
      this.globalPlaylists.set(response.content);
      this.globalTotalElements = response.totalElements;
    });
  }

  onPersonalPageChange(event: PageEvent): void {
      this.personalPageIndex = event.pageIndex;
      this.personalPageSize = event.pageSize;
      this.getPersonalPlaylists();
  }

  onTabChange(tab: 'global' | 'personal'): void {
    if (this.selectedTab === tab) return;

    this.selectedTab = tab;

    if (tab === 'personal') {
      this.getPersonalPlaylists();
    } else {
      this.getGlobalPlaylists();
    }
  }

  createPlaylist(){
    this.router.navigate(['/create-playlist']);
  }

  login(): void {
    this.router.navigate(['/login'], {
      queryParams: { returnUrl: this.router.url }
    });
  }

  register(): void {
    this.router.navigate(['/register'], {
      queryParams: { returnUrl: this.router.url }
    });
  }
}

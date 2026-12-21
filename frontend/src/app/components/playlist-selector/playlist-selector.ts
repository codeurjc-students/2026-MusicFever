import { Component, inject, input, output, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTabsModule } from '@angular/material/tabs';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { Router } from '@angular/router';

import { Playlist } from '../../model/playlist.model';
import { PlaylistService } from '../../services/playlist.services';
import { PlaylistCard } from '../cards/playlist-card/playlist-card';

@Component({
  imports: [
    PlaylistCard,
    MatIconModule,
    MatButtonModule,
    MatTabsModule,
    MatPaginatorModule
  ],
  selector: 'app-playlist-selector',
  styleUrl: './playlist-selector.css',
  templateUrl: './playlist-selector.html',
})
export class PlaylistSelector {
  private readonly router = inject(Router);
  private readonly playlistService = inject(PlaylistService);

  mode = input.required<number>();

  globalPageIndex = 0;
  globalPageSize = 10;
  globalTotalElements = 0;

  personalPageIndex = 0;
  personalPageSize = 10;
  personalTotalElements = 0;

  globalPlaylists = signal<Playlist[]>([]);
  personalPlaylists = signal<Playlist[]>([]);

  selectedTab: 'global' | 'personal' = 'personal';

  ngOnInit(): void {
    this.getPersonalPlaylists();
  }

  getPersonalPlaylists(): void {
    this.playlistService.getUserPlaylists(
      this.personalPageIndex,
      this.personalPageSize
    ).subscribe({
      next: (response) => {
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

  onGlobalPageChange(event: PageEvent): void {
    this.globalPageIndex = event.pageIndex;
    this.globalPageSize = event.pageSize;
    this.getGlobalPlaylists();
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

  createPlaylist(): void {
    void this.router.navigate(['/create-playlist']);
  }

  playlistSelected = output<Playlist>();
  selectedPlaylist = signal<Playlist | null>(null);

  selectPlaylist(playlist: Playlist): void {
      this.selectedPlaylist.set(playlist);
      this.playlistSelected.emit(playlist);
  }
}
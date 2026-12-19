import { Component, inject, signal, output, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription, finalize } from 'rxjs';

import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatIconModule } from '@angular/material/icon';
import { ModerationTrack, Track } from '../../model/track.model';
import { AdminService } from '../../services/admin.services';
import { SearchBar } from '../search-bar/search-bar';
import { TrackCard } from '../cards/track-card/track-card';
import { TrackStatusFilter } from '../../model/filters.model';

@Component({
  imports: [MatPaginatorModule, MatProgressSpinnerModule, MatButtonToggleModule, MatIconModule, SearchBar, TrackCard],
  selector: 'app-track-moderation',
  templateUrl: './track-moderation.html',
  styleUrls: ['../administration.css', './track-moderation.css'],
})
export class TrackModeration {

  private readonly adminService = inject(AdminService);
  private readonly destroyRef = inject(DestroyRef);

  readonly statusChanged = output<void>();

  /* Tracks */
  readonly tracks = signal<ModerationTrack[]>([]);

  /* Search & Filter */
  readonly searchQuery = signal('');
  readonly trackFilter = signal<TrackStatusFilter>('ALL');

  /* Pagination */
  readonly pageIndex = signal(0);
  readonly pageSize = signal(10);
  readonly totalElements = signal(0);

  /* State */
  readonly loading = signal(false);
  readonly error = signal(false);
  readonly updating = signal(false);
  readonly actionError = signal(false);

  private trackRequest?: Subscription;

  ngOnInit(): void {
    this.loadTracks();
  }

  /* Load Tracks */

  loadTracks(): void {
    this.trackRequest?.unsubscribe();

    this.loading.set(true);
    this.error.set(false);

    this.trackRequest = this.adminService.getModerationTracks(
      this.searchQuery(),
      this.trackFilter(),
      this.pageIndex(),
      this.pageSize()
    )
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false))
      )
      .subscribe({
        next: response => {
          this.tracks.set(response.content);
          this.totalElements.set(response.totalElements);

          const lastPage = Math.max(
            0,
            Math.ceil(response.totalElements / this.pageSize()) - 1
          );

          if (this.pageIndex() > lastPage) {
            this.pageIndex.set(lastPage);
            queueMicrotask(() => this.loadTracks());
          }
        },
        error: error => {
          console.error(error);
          this.tracks.set([]);
          this.totalElements.set(0);
          this.error.set(true);
        }
      });
  }

  /* Search */
  search(query: string): void {
    this.searchQuery.set(query);
    this.pageIndex.set(0);
    this.loadTracks();
  }

  /* Filter */
  changeFilter(filter: TrackStatusFilter): void {
    this.trackFilter.set(filter);
    this.pageIndex.set(0);
    this.loadTracks();
  }

  /* Pagination */
  onPageChange(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.loadTracks();
  }

  /* Track Moderation */
  changeTrackStatus(track: Track): void {
    if (this.updating()) return;

    const currentTrack = this.tracks().find(
      item => item.id === track.id
    );

    if (!currentTrack) return;

    this.updating.set(true);
    this.actionError.set(false);

    this.adminService.changeTrackStatus(
      currentTrack.id,
      !currentTrack.blocked
    )
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.updating.set(false))
      )
      .subscribe({
        next: () => {
          this.loadTracks();
          this.statusChanged.emit();
        },
        error: error => {
          console.error(error);
          this.actionError.set(true);
        }
      });
  }
}
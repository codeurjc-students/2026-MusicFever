import { Component, inject, signal, computed } from '@angular/core';
import { MatTabsModule } from '@angular/material/tabs';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { NgTemplateOutlet } from '@angular/common';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { Router } from '@angular/router';

import { UserService } from '../../services/user.services';
import { Room } from '../../model/room.model';
import { RoomCard } from '../../components/cards/room-card/room-card';
import { RoomOverview } from '../../components/room-overview/room-overview';
import { ProfileInfo } from '../../components/profile-info/profile-info';
import { UserDisplay } from '../../model/user.model';

@Component({
  imports: [ MatTabsModule, MatIconModule, MatButtonModule, MatPaginatorModule, NgTemplateOutlet, RoomCard,
    RoomOverview, ProfileInfo ],
  selector: 'app-profile',
  styleUrl: './profile.css',
  templateUrl: './profile.html'
})
export class Profile {

  router = inject(Router);
  private readonly userService = inject(UserService);

  readonly userProfile = signal<UserDisplay | null>(null);
  ngOnInit(): void {
    this.userService.getProfile().subscribe({
      next: profile => this.userProfile.set(profile)
    });

    this.loadRooms();
  }

  stats(): void {
    void this.router.navigate(['/stats']);
  }

  /* Rooms */
  rooms = signal<Room[]>([]);
  selectedRoomTab = signal(0);
  selectedRoom = signal<Room | null>(null);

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

    return this.filteredRooms().slice(
      start,
      start + this.pageSize()
    );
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

  openOverview(room: Room): void {
    this.selectedRoom.set(room);
  }

  closeOverview(): void {
    this.selectedRoom.set(null);
  }
}
import { Component, inject, signal, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, Subscription } from 'rxjs';

import { MatTabsModule } from '@angular/material/tabs';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

import { AdminUserDisplay, UserDisplay } from '../../model/user.model';
import { AdminOverview, UserOverview } from '../../model/overview.model';
import { InboxMessage } from '../../model/inbox.model';
import { InboxFilter, UserRoleFilter, UserStatusFilter } from '../../model/filters.model';
import { UserService } from '../../services/user.services';
import { AdminService } from '../../services/admin.services';
import { ProfileInfo } from '../../components/profile-info/profile-info';
import { InboxCard } from '../../components/cards/inbox-card/inbox-card';
import { UserCard } from '../../components/cards/user-card/user-card';
import { TrackModeration } from '../../components/track-moderation/track-moderation';

@Component({
  imports: [ MatTabsModule, MatIconModule, MatButtonModule, MatPaginatorModule, MatButtonToggleModule, MatProgressSpinnerModule, 
    MatFormFieldModule, MatInputModule, MatSelectModule, ProfileInfo, TrackModeration, InboxCard, UserCard
  ],
  selector: 'app-admin-portal',
  styleUrls: [
    '../../components/administration.css',
    './admin-portal.css'
  ],
  templateUrl: './admin-portal.html'
})
export class AdminPortal {
  private readonly userService = inject(UserService);
  private readonly adminService = inject(AdminService);
  private readonly destroyRef = inject(DestroyRef);

  readonly pageSizeOptions = [5, 10, 20, 50];

  ngOnInit(): void {
    this.userService.getProfile().subscribe({
      next: profile => this.userProfile.set(profile)
    });

    this.loadAdminOverview();
    this.loadUsersOverview();
    this.loadInbox();
    this.loadUsers();
  }

  /* Profile */
  readonly userProfile = signal<UserDisplay | null>(null);
  readonly adminOverview = signal<AdminOverview | null>(null);

  readonly overviewCards = [
    {
      key: 'registeredUsers',
      icon: 'people_outline',
      label: 'Registered Users'
    },
    {
      key: 'blockedTracks',
      icon: 'block',
      label: 'Blocked Tracks'
    },
    {
      key: 'unreadMessages',
      icon: 'mail_outline',
      label: 'Unread Messages'
    },
    {
      key: 'activeRooms',
      icon: 'headphones',
      label: 'Active Rooms'
    }
  ] as const;

  loadAdminOverview(): void {
    this.adminService.getAdminOverview()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: overview => this.adminOverview.set(overview)
      });
  }

  /* Inbox */
  readonly messages = signal<InboxMessage[]>([]);
  readonly inboxFilter = signal<InboxFilter>('ALL');

  readonly inboxPage = signal(0);
  readonly inboxPageSize = signal(10);
  readonly totalMessages = signal(0);

  readonly inboxLoading = signal(false);
  readonly inboxError = signal(false);

  private inboxRequest?: Subscription;

  loadInbox(): void {
    this.inboxRequest?.unsubscribe();

    this.inboxLoading.set(true);
    this.inboxError.set(false);

    this.inboxRequest = this.adminService.getInbox({
      filter: this.inboxFilter(),
      page: this.inboxPage(),
      size: this.inboxPageSize()
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.inboxLoading.set(false))
      )
      .subscribe({
        next: response => {
          this.messages.set(response.content);
          this.totalMessages.set(response.totalElements);
        },
        error: () => {
          this.messages.set([]);
          this.totalMessages.set(0);
          this.inboxError.set(true);
        }
      });
  }

  changeInboxFilter(filter: InboxFilter): void {
    this.inboxFilter.set(filter);
    this.inboxPage.set(0);
    this.loadInbox();
  }

  changeInboxPage(event: PageEvent): void {
    this.inboxPage.set(event.pageIndex);
    this.inboxPageSize.set(event.pageSize);
    this.loadInbox();
  }

  /* Users */
  readonly usersOverview = signal<UserOverview | null>(null);

  readonly usersOverviewCards = [
    {
      key: 'totalUsers',
      icon: 'people_outline',
      label: 'Total Users'
    },
    {
      key: 'activeUsers',
      icon: 'person_add_alt',
      label: 'Active Users'
    },
    {
      key: 'suspendedUsers',
      icon: 'person_off',
      label: 'Suspended'
    },
    {
      key: 'administrators',
      icon: 'admin_panel_settings',
      label: 'Administrators'
    }
  ] as const;

  readonly users = signal<AdminUserDisplay[]>([]);

  readonly userSearch = signal('');
  readonly userRoleFilter = signal<UserRoleFilter>('ALL');
  readonly userStatusFilter = signal<UserStatusFilter>('ALL');

  readonly usersPage = signal(0);
  readonly usersPageSize = signal(10);
  readonly totalUsers = signal(0);

  readonly usersLoading = signal(false);
  readonly usersError = signal(false);
  readonly userUpdating = signal(false);

  private usersRequest?: Subscription;

  loadUsersOverview(): void {
    this.adminService.getUsersOverview()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: overview => this.usersOverview.set(overview)
      });
  }

  loadUsers(): void {
    this.usersRequest?.unsubscribe();

    this.usersLoading.set(true);
    this.usersError.set(false);

    this.usersRequest = this.adminService.getUsers({
      search: this.userSearch(),
      role: this.userRoleFilter(),
      status: this.userStatusFilter(),
      page: this.usersPage(),
      size: this.usersPageSize()
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.usersLoading.set(false))
      )
      .subscribe({
        next: response => {
          this.users.set(response.content);
          this.totalUsers.set(response.totalElements);
        },
        error: () => {
          this.users.set([]);
          this.totalUsers.set(0);
          this.usersError.set(true);
        }
      });
  }

  changeUserSearch(search: string): void {
    this.userSearch.set(search);
    this.usersPage.set(0);
    this.loadUsers();
  }

  changeRoleFilter(role: UserRoleFilter): void {
    this.userRoleFilter.set(role);
    this.usersPage.set(0);
    this.loadUsers();
  }

  changeStatusFilter(status: UserStatusFilter): void {
    this.userStatusFilter.set(status);
    this.usersPage.set(0);
    this.loadUsers();
  }

  changeUsersPage(event: PageEvent): void {
    this.usersPage.set(event.pageIndex);
    this.usersPageSize.set(event.pageSize);
    this.loadUsers();
  }

  makeAdmin(user: AdminUserDisplay): void {
    if (this.userUpdating() || user.role === 'ADMIN') return;

    this.userUpdating.set(true);
    console.log("DEBUG");

    this.adminService.makeAdmin(user.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.userUpdating.set(false))
      )
      .subscribe({
        next: () => {
          this.loadUsers();
          this.loadUsersOverview();
        },
        error: error => console.error(error)
      });
  }
}
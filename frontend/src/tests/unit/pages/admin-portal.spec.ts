
import { Component, input, output } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { MatTabGroup } from '@angular/material/tabs';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';

import { AdminPortal } from '../../../app/pages/admin-portal/admin-portal';
import { ProfileInfo } from '../../../app/components/profile-info/profile-info';
import { TrackModeration } from '../../../app/components/track-moderation/track-moderation';
import { InboxCard } from '../../../app/components/cards/inbox-card/inbox-card';
import { UserCard } from '../../../app/components/cards/user-card/user-card';

import { UserService } from '../../../app/services/user.services';
import { AdminService } from '../../../app/services/admin.services';

import { UserDisplay, AdminUserDisplay } from '../../../app/model/user.model';
import { InboxMessage } from '../../../app/model/inbox.model';
import { AdminOverview, UserOverview } from '../../../app/model/overview.model';

// Child component stubs

@Component({
  selector: 'app-profile-info',
  standalone: true,
  template: '<div class="profile-info-test">{{ userProfile().username }}</div>'
})
class ProfileInfoStub {
  userProfile = input.required<UserDisplay>();
  profileUpdated = output<UserDisplay>();
}

@Component({
  selector: 'app-track-moderation',
  standalone: true,
  template: '<div class="track-moderation-test">Track Moderation</div>'
})
class TrackModerationStub {
  statusChanged = output<void>();
}

@Component({
  selector: 'app-inbox-card',
  standalone: true,
  template: '<div class="inbox-card-test">{{ message().username }}</div>'
})
class InboxCardStub {
  message = input.required<InboxMessage>();
  messageUpdated = output<void>();
}

@Component({
  selector: 'app-user-card',
  standalone: true,
  template: '<div class="user-card-test">{{ user().username }}</div>'
})
class UserCardStub {
  user = input.required<AdminUserDisplay>();
  updating = input<boolean>(false);
  roleChanged = output<AdminUserDisplay>();
}

describe('AdminPortal', () => {
  let fixture: ComponentFixture<AdminPortal>;
  let component: AdminPortal;

  // Test profile

  const profile: UserDisplay = {
    username: 'Test admin',
    email: 'admin@example.com',
    profilePicture: 'admin.jpg',
    accountCreatedDate: '2026-01-01',
    musicProvider: 'SPOTIFY',
    isAdmin: true
  };

  // Test overviews

  const adminOverview = {
    registeredUsers: 100,
    blockedTracks: 12,
    unreadMessages: 8,
    activeRooms: 5
  } as AdminOverview;

  const usersOverview = {
    totalUsers: 100,
    activeUsers: 90,
    suspendedUsers: 10,
    administrators: 3
  } as UserOverview;

  // Test messages

  const message = {
    id: 1,
    username: 'Test user',
    email: 'test@example.com',
    category: 'TECHNICAL_SUPPORT',
    message: 'Test message',
    createdAt: '2026-12-17',
    read: false,
    status: 'NEW'
  } as InboxMessage;

  const secondMessage = {
    ...message,
    id: 2,
    username: 'Second user',
    read: true,
    status: 'RESOLVED'
  } as InboxMessage;

  // Test users

  const regularUser = {
    id: 1,
    username: 'Regular user',
    email: 'user@example.com',
    profilePicture: null,
    role: 'USER',
    musicProvider: null,
    accountCreatedDate: '2026-01-01',
    status: 'ACTIVE'
  } as unknown as AdminUserDisplay;

  const administrator = {
    ...regularUser,
    id: 2,
    username: 'Administrator',
    role: 'ADMIN'
  } as AdminUserDisplay;

  const suspendedUser = {
    ...regularUser,
    id: 3,
    username: 'Suspended user',
    status: 'SUSPENDED'
  } as AdminUserDisplay;

  // Service mocks

  const userServiceMock = {
    getProfile: vi.fn()
  };

  const adminServiceMock = {
    getAdminOverview: vi.fn(),
    getUsersOverview: vi.fn(),
    getInbox: vi.fn(),
    getUsers: vi.fn(),
    makeAdmin: vi.fn()
  };

  // Helpers

  const inboxResponse = (
    content: InboxMessage[],
    totalElements = content.length
  ) => ({
    content,
    totalElements
  });

  const usersResponse = (
    content: AdminUserDisplay[],
    totalElements = content.length
  ) => ({
    content,
    totalElements
  });

  const getProfileInfo = (): ProfileInfoStub =>
    fixture.debugElement.query(
      By.directive(ProfileInfoStub)
    ).componentInstance as ProfileInfoStub;

  const getTrackModeration = (): TrackModerationStub =>
    fixture.debugElement.query(
      By.directive(TrackModerationStub)
    ).componentInstance as TrackModerationStub;

  const getInboxCards = () =>
    fixture.debugElement.queryAll(
      By.directive(InboxCardStub)
    );

  const getUserCards = () =>
    fixture.debugElement.queryAll(
      By.directive(UserCardStub)
    );

  async function selectTab(index: number): Promise<void> {
    const tabs: NodeListOf<HTMLElement> =
      fixture.nativeElement.querySelectorAll('[role="tab"]');

    tabs[index].click();

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    vi.clearAllMocks();

    userServiceMock.getProfile.mockReturnValue(of(profile));

    adminServiceMock.getAdminOverview.mockReturnValue(
      of(adminOverview)
    );

    adminServiceMock.getUsersOverview.mockReturnValue(
      of(usersOverview)
    );

    adminServiceMock.getInbox.mockReturnValue(
      of(inboxResponse([message, secondMessage]))
    );

    adminServiceMock.getUsers.mockReturnValue(
      of(usersResponse([regularUser, administrator, suspendedUser]))
    );

    adminServiceMock.makeAdmin.mockReturnValue(of(undefined));

    await TestBed.configureTestingModule({
      imports: [AdminPortal],
      providers: [
        provideNoopAnimations(),
        {
          provide: UserService,
          useValue: userServiceMock
        },
        {
          provide: AdminService,
          useValue: adminServiceMock
        }
      ]
    })
    .overrideComponent(AdminPortal, {
      remove: {
        imports: [
          ProfileInfo,
          TrackModeration,
          InboxCard,
          UserCard
        ]
      },
      add: {
        imports: [
          ProfileInfoStub,
          TrackModerationStub,
          InboxCardStub,
          UserCardStub
        ]
      }
    })
    .compileComponents();

    fixture = TestBed.createComponent(AdminPortal);
    component = fixture.componentInstance;

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  // Initialization

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load the administrator profile on initialization', () => {
    expect(userServiceMock.getProfile)
      .toHaveBeenCalledTimes(1);

    expect(component.userProfile()).toEqual(profile);
  });

  it('should load all administration data on initialization', () => {
    expect(adminServiceMock.getAdminOverview)
      .toHaveBeenCalledTimes(1);

    expect(adminServiceMock.getUsersOverview)
      .toHaveBeenCalledTimes(1);

    expect(adminServiceMock.getInbox)
      .toHaveBeenCalledTimes(1);

    expect(adminServiceMock.getUsers)
      .toHaveBeenCalledTimes(1);
  });

  it('should initialize filters and pagination correctly', () => {
    expect(component.pageSizeOptions)
      .toEqual([5, 10, 20, 50]);

    expect(component.inboxFilter()).toBe('ALL');
    expect(component.inboxPage()).toBe(0);
    expect(component.inboxPageSize()).toBe(10);

    expect(component.userSearch()).toBe('');
    expect(component.userRoleFilter()).toBe('ALL');
    expect(component.userStatusFilter()).toBe('ALL');

    expect(component.usersPage()).toBe(0);
    expect(component.usersPageSize()).toBe(10);

    expect(component.inboxLoading()).toBe(false);
    expect(component.usersLoading()).toBe(false);
    expect(component.userUpdating()).toBe(false);
  });

  it('should hide the portal when the profile is null', () => {
    component.userProfile.set(null);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('.profile-tabs')
    ).toBeNull();
  });

  // Profile

  it('should pass the profile to ProfileInfo', () => {
    expect(getProfileInfo().userProfile())
      .toEqual(profile);
  });

  it('should update the profile when ProfileInfo emits profileUpdated', () => {
    const updatedProfile: UserDisplay = {
      ...profile,
      email: 'updated@example.com'
    };

    getProfileInfo().profileUpdated.emit(updatedProfile);

    expect(component.userProfile())
      .toEqual(updatedProfile);
  });

  // Administration overview

  it('should load the administration overview', () => {
    expect(component.adminOverview())
      .toEqual(adminOverview);
  });

  it('should display all four administration overview cards', () => {
    const cards = fixture.nativeElement.querySelectorAll(
      '.admin-overview-item'
    );

    expect(cards.length).toBe(4);

    const element: HTMLElement = fixture.nativeElement;

    expect(element.textContent).toContain('Registered Users');
    expect(element.textContent).toContain('Blocked Tracks');
    expect(element.textContent).toContain('Unread Messages');
    expect(element.textContent).toContain('Active Rooms');
  });

  it('should display the administration overview values', () => {
    const cards: NodeListOf<HTMLElement> = fixture.nativeElement.querySelectorAll('.admin-overview-item');

    expect(cards.length).toBe(4);

    const values = Array.from(cards, card =>
      card.querySelector('.overview-value')?.textContent?.trim()
    );

expect(values).toEqual(['100', '12', '8', '5']);

    expect(values).toEqual(['100', '12', '8', '5']);
  });

  it('should display placeholders when the administration overview is null', () => {
    component.adminOverview.set(null);
    fixture.detectChanges();

    const values = Array.from<Element>(
        fixture.nativeElement.querySelectorAll('.admin-overview-item .overview-value')
    ).map(element => element.textContent?.trim());

    expect(values).toEqual(['—', '—', '—', '—']);
  });

  it('should reload the administration overview after track moderation', async () => {
    await selectTab(1);

    getTrackModeration().statusChanged.emit();

    expect(adminServiceMock.getAdminOverview)
      .toHaveBeenCalledTimes(2);
  });

  // Inbox

  it('should load inbox messages with default filters', () => {
    expect(adminServiceMock.getInbox)
      .toHaveBeenCalledWith({
        filter: 'ALL',
        page: 0,
        size: 10
      });

    expect(component.messages())
      .toEqual([message, secondMessage]);

    expect(component.totalMessages()).toBe(2);
  });

  it('should display inbox messages', async () => {
    await selectTab(2);

    const cards = getInboxCards();

    expect(cards.length).toBe(2);

    expect(cards[0].componentInstance.message())
      .toEqual(message);

    expect(cards[1].componentInstance.message())
      .toEqual(secondMessage);
  });

  it('should display an empty inbox message when there are no messages', async () => {
    component.messages.set([]);

    await selectTab(2);

    expect(getInboxCards().length).toBe(0);

    expect(fixture.nativeElement.textContent)
      .toContain('No messages found');
  });

  it('should change the inbox filter', () => {
    component.changeInboxFilter('UNREAD');

    expect(component.inboxFilter()).toBe('UNREAD');

    expect(adminServiceMock.getInbox)
      .toHaveBeenLastCalledWith({
        filter: 'UNREAD',
        page: 0,
        size: 10
      });
  });

  it('should filter resolved messages', () => {
    component.changeInboxFilter('RESOLVED');

    expect(component.inboxFilter()).toBe('RESOLVED');

    expect(adminServiceMock.getInbox)
      .toHaveBeenLastCalledWith({
        filter: 'RESOLVED',
        page: 0,
        size: 10
      });
  });

  it('should reset inbox pagination when changing filters', () => {
    component.inboxPage.set(3);

    component.changeInboxFilter('UNREAD');

    expect(component.inboxPage()).toBe(0);
  });

  it('should change the inbox page and page size', () => {
    component.changeInboxPage({
      pageIndex: 2,
      pageSize: 20,
      length: 100
    });

    expect(component.inboxPage()).toBe(2);
    expect(component.inboxPageSize()).toBe(20);

    expect(adminServiceMock.getInbox)
      .toHaveBeenLastCalledWith({
        filter: 'ALL',
        page: 2,
        size: 20
      });
  });

  it('should display a loading indicator while loading inbox messages', async () => {
    const response = new Subject<{
      content: InboxMessage[];
      totalElements: number;
    }>();

    adminServiceMock.getInbox.mockReturnValue(
      response.asObservable()
    );

    component.loadInbox();

    await selectTab(2);

    expect(component.inboxLoading()).toBe(true);
    expect(fixture.nativeElement.querySelector('.inbox-container mat-spinner'))
      .not.toBeNull();

    response.next(inboxResponse([message]));
    response.complete();

    fixture.detectChanges();

    expect(component.inboxLoading()).toBe(false);
    expect(component.messages()).toEqual([message]);
  });

  it('should handle errors when loading inbox messages', async () => {
    adminServiceMock.getInbox.mockReturnValue(
      throwError(() => new Error('Inbox error'))
    );

    component.loadInbox();

    await selectTab(2);

    expect(component.inboxError()).toBe(true);
    expect(component.inboxLoading()).toBe(false);
    expect(component.messages()).toEqual([]);
    expect(component.totalMessages()).toBe(0);

    expect(fixture.nativeElement.textContent)
      .toContain('Unable to load messages');
  });

  it('should clear the previous inbox error when reloading', () => {
    component.inboxError.set(true);

    component.loadInbox();

    expect(component.inboxError()).toBe(false);
    expect(component.messages())
      .toEqual([message, secondMessage]);
  });

  it('should cancel the previous inbox request when loading again', () => {
    const firstResponse = new Subject<{
      content: InboxMessage[];
      totalElements: number;
    }>();

    const secondResponse = new Subject<{
      content: InboxMessage[];
      totalElements: number;
    }>();

    adminServiceMock.getInbox
      .mockReturnValueOnce(firstResponse.asObservable())
      .mockReturnValueOnce(secondResponse.asObservable());

    component.loadInbox();

    expect(firstResponse.observed).toBe(true);

    component.loadInbox();

    expect(firstResponse.observed).toBe(false);
    expect(secondResponse.observed).toBe(true);

    secondResponse.next(inboxResponse([secondMessage]));
    secondResponse.complete();

    expect(component.messages()).toEqual([secondMessage]);
    expect(component.inboxLoading()).toBe(false);
  });

  it('should reload inbox and administration overview after a message update', async () => {
    await selectTab(2);

    getInboxCards()[0].componentInstance.messageUpdated.emit();

    expect(adminServiceMock.getInbox)
      .toHaveBeenCalledTimes(2);

    expect(adminServiceMock.getAdminOverview)
      .toHaveBeenCalledTimes(2);
  });

  // Users overview

  it('should load the users overview', () => {
    expect(component.usersOverview())
      .toEqual(usersOverview);
  });

  it('should display all four users overview cards', async () => {
    await selectTab(3);

    const cards = fixture.nativeElement.querySelectorAll(
      '.overview-card'
    );

    expect(cards.length).toBe(4);

    const element: HTMLElement = fixture.nativeElement;

    expect(element.textContent).toContain('Total Users');
    expect(element.textContent).toContain('Active Users');
    expect(element.textContent).toContain('Suspended');
    expect(element.textContent).toContain('Administrators');
  });

  it('should display the users overview values', async () => {
    await selectTab(3);

    const cards: NodeListOf<HTMLElement> = fixture.nativeElement.querySelectorAll('.overview-card');

    expect(cards.length).toBe(4);

    const values = Array.from(cards, card =>
      card.querySelector('.overview-value')?.textContent?.trim()
    );

    expect(values).toEqual(['100', '90', '10', '3']);
  });

  it('should display placeholders when the users overview is null', async () => {
    component.usersOverview.set(null);

    await selectTab(3);

    const values = Array.from<Element>(
        fixture.nativeElement.querySelectorAll('.overview-card .overview-value')
    ).map(element => element.textContent?.trim());

    expect(values).toEqual(['—', '—', '—', '—']);
  });

  // Users management

  it('should load users with default filters', () => {
    expect(adminServiceMock.getUsers)
      .toHaveBeenCalledWith({
        search: '',
        role: 'ALL',
        status: 'ALL',
        page: 0,
        size: 10
      });

    expect(component.users())
      .toEqual([regularUser, administrator, suspendedUser]);

    expect(component.totalUsers()).toBe(3);
  });

  it('should display the loaded users', async () => {
    await selectTab(3);

    const cards = getUserCards();

    expect(cards.length).toBe(3);

    expect(cards[0].componentInstance.user())
      .toEqual(regularUser);

    expect(cards[1].componentInstance.user())
      .toEqual(administrator);

    expect(cards[2].componentInstance.user())
      .toEqual(suspendedUser);
  });

  it('should display an empty state when no users exist', async () => {
    component.users.set([]);

    await selectTab(3);

    expect(getUserCards().length).toBe(0);

    expect(fixture.nativeElement.textContent)
      .toContain('No users found');
  });

  it('should search users by username or email', () => {
    component.changeUserSearch('test@example.com');

    expect(component.userSearch())
      .toBe('test@example.com');

    expect(adminServiceMock.getUsers)
      .toHaveBeenLastCalledWith({
        search: 'test@example.com',
        role: 'ALL',
        status: 'ALL',
        page: 0,
        size: 10
      });
  });

  it('should reset users pagination when searching', () => {
    component.usersPage.set(3);

    component.changeUserSearch('admin');

    expect(component.usersPage()).toBe(0);
  });

  it('should filter users by role', () => {
    component.changeRoleFilter('ADMIN');

    expect(component.userRoleFilter()).toBe('ADMIN');

    expect(adminServiceMock.getUsers)
      .toHaveBeenLastCalledWith({
        search: '',
        role: 'ADMIN',
        status: 'ALL',
        page: 0,
        size: 10
      });
  });

  it('should reset pagination when the role filter changes', () => {
    component.usersPage.set(2);

    component.changeRoleFilter('USER');

    expect(component.usersPage()).toBe(0);
  });

  it('should filter users by status', () => {
    component.changeStatusFilter('SUSPENDED');

    expect(component.userStatusFilter()).toBe('SUSPENDED');

    expect(adminServiceMock.getUsers)
      .toHaveBeenLastCalledWith({
        search: '',
        role: 'ALL',
        status: 'SUSPENDED',
        page: 0,
        size: 10
      });
  });

  it('should reset pagination when the status filter changes', () => {
    component.usersPage.set(2);

    component.changeStatusFilter('ACTIVE');

    expect(component.usersPage()).toBe(0);
  });

  it('should combine search, role and status filters', () => {
    component.changeUserSearch('test');
    component.changeRoleFilter('USER');
    component.changeStatusFilter('ACTIVE');

    expect(adminServiceMock.getUsers)
      .toHaveBeenLastCalledWith({
        search: 'test',
        role: 'USER',
        status: 'ACTIVE',
        page: 0,
        size: 10
      });
  });

  it('should change users pagination', () => {
    component.changeUsersPage({
      pageIndex: 2,
      pageSize: 20,
      length: 100
    });

    expect(component.usersPage()).toBe(2);
    expect(component.usersPageSize()).toBe(20);

    expect(adminServiceMock.getUsers)
      .toHaveBeenLastCalledWith({
        search: '',
        role: 'ALL',
        status: 'ALL',
        page: 2,
        size: 20
      });
  });

  it('should display loading while fetching users', async () => {
    const response = new Subject<{
      content: AdminUserDisplay[];
      totalElements: number;
    }>();

    adminServiceMock.getUsers.mockReturnValue(
      response.asObservable()
    );

    component.loadUsers();

    await selectTab(3);

    expect(component.usersLoading()).toBe(true);

    expect(fixture.nativeElement.querySelector('.users-container mat-spinner'))
      .not.toBeNull();

    response.next(usersResponse([regularUser]));
    response.complete();

    fixture.detectChanges();

    expect(component.usersLoading()).toBe(false);
    expect(component.users()).toEqual([regularUser]);
  });

  it('should handle errors when loading users', async () => {
    adminServiceMock.getUsers.mockReturnValue(
      throwError(() => new Error('Users error'))
    );

    component.loadUsers();

    await selectTab(3);

    expect(component.usersError()).toBe(true);
    expect(component.usersLoading()).toBe(false);
    expect(component.users()).toEqual([]);
    expect(component.totalUsers()).toBe(0);

    expect(fixture.nativeElement.textContent)
      .toContain('Unable to load users');
  });

  it('should clear the previous users error when reloading', () => {
    component.usersError.set(true);

    component.loadUsers();

    expect(component.usersError()).toBe(false);
    expect(component.users())
      .toEqual([regularUser, administrator, suspendedUser]);
  });

  it('should cancel the previous users request when loading again', () => {
    const firstResponse = new Subject<{
      content: AdminUserDisplay[];
      totalElements: number;
    }>();

    const secondResponse = new Subject<{
      content: AdminUserDisplay[];
      totalElements: number;
    }>();

    adminServiceMock.getUsers
      .mockReturnValueOnce(firstResponse.asObservable())
      .mockReturnValueOnce(secondResponse.asObservable());

    component.loadUsers();

    expect(firstResponse.observed).toBe(true);

    component.loadUsers();

    expect(firstResponse.observed).toBe(false);
    expect(secondResponse.observed).toBe(true);

    secondResponse.next(usersResponse([administrator]));
    secondResponse.complete();

    expect(component.users()).toEqual([administrator]);
    expect(component.usersLoading()).toBe(false);
  });

  // Administrator promotion

  it('should promote a regular user to administrator', () => {
    component.makeAdmin(regularUser);

    expect(adminServiceMock.makeAdmin)
      .toHaveBeenCalledExactlyOnceWith(regularUser.id);
  });

  it('should not promote an existing administrator', () => {
    component.makeAdmin(administrator);

    expect(adminServiceMock.makeAdmin)
      .not.toHaveBeenCalled();
  });

  it('should reload users and overview after a successful promotion', () => {
    component.makeAdmin(regularUser);

    expect(adminServiceMock.getUsers)
      .toHaveBeenCalledTimes(2);

    expect(adminServiceMock.getUsersOverview)
      .toHaveBeenCalledTimes(2);
  });

  it('should promote a user when UserCard emits roleChanged', async () => {
    await selectTab(3);

    getUserCards()[0].componentInstance.roleChanged.emit(regularUser);

    expect(adminServiceMock.makeAdmin)
      .toHaveBeenCalledExactlyOnceWith(regularUser.id);
  });

  it('should keep updating true until promotion completes', async () => {
    const response = new Subject<void>();

    adminServiceMock.makeAdmin.mockReturnValue(
      response.asObservable()
    );

    component.makeAdmin(regularUser);

    await selectTab(3);

    expect(component.userUpdating()).toBe(true);

    getUserCards().forEach(card => {
      expect(card.componentInstance.updating()).toBe(true);
    });

    response.next();
    response.complete();

    fixture.detectChanges();

    expect(component.userUpdating()).toBe(false);
  });

  it('should prevent multiple simultaneous promotions', () => {
    const response = new Subject<void>();

    adminServiceMock.makeAdmin.mockReturnValue(
      response.asObservable()
    );

    component.makeAdmin(regularUser);
    component.makeAdmin(suspendedUser);

    expect(adminServiceMock.makeAdmin)
      .toHaveBeenCalledTimes(1);

    response.next();
    response.complete();
  });

  it('should clear updating after a failed promotion', () => {
    const error = new Error('Promotion failed');

    const consoleErrorMock = vi.spyOn(console, 'error')
      .mockImplementation(() => {});

    try {
      adminServiceMock.makeAdmin.mockReturnValue(
        throwError(() => error)
      );

      component.makeAdmin(regularUser);

      expect(consoleErrorMock)
        .toHaveBeenCalledWith(error);

      expect(component.userUpdating()).toBe(false);

      expect(adminServiceMock.getUsers)
        .toHaveBeenCalledTimes(1);

      expect(adminServiceMock.getUsersOverview)
        .toHaveBeenCalledTimes(1);
    } finally {
      consoleErrorMock.mockRestore();
    }
  });

  // Cleanup

  it('should unsubscribe from pending inbox requests on destroy', () => {
    const response = new Subject<{
      content: InboxMessage[];
      totalElements: number;
    }>();

    adminServiceMock.getInbox.mockReturnValue(
      response.asObservable()
    );

    component.loadInbox();

    expect(response.observed).toBe(true);

    fixture.destroy();

    expect(response.observed).toBe(false);
  });

  it('should unsubscribe from pending users requests on destroy', () => {
    const response = new Subject<{
      content: AdminUserDisplay[];
      totalElements: number;
    }>();

    adminServiceMock.getUsers.mockReturnValue(
      response.asObservable()
    );

    component.loadUsers();

    expect(response.observed).toBe(true);

    fixture.destroy();

    expect(response.observed).toBe(false);
  });

  it('should unsubscribe from pending promotion requests on destroy', () => {
    const response = new Subject<void>();

    adminServiceMock.makeAdmin.mockReturnValue(
      response.asObservable()
    );

    component.makeAdmin(regularUser);

    expect(response.observed).toBe(true);

    fixture.destroy();

    expect(response.observed).toBe(false);
  });
});
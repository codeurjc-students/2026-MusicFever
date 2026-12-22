
import { Component, input, output } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';

import { Profile } from '../../../app/pages/profile/profile';
import { ProfileInfo } from '../../../app/components/profile-info/profile-info';
import { RoomCard } from '../../../app/components/cards/room-card/room-card';
import { RoomOverview } from '../../../app/components/room-overview/room-overview';

import { UserDisplay } from '../../../app/model/user.model';
import { Room } from '../../../app/model/room.model';
import { UserService } from '../../../app/services/user.services';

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
  selector: 'app-room-card',
  standalone: true,
  template: `
    <button class="room-card-test"
            (click)="viewDetails.emit(room())">
      View room
    </button>
  `
})
class RoomCardStub {
  room = input.required<Room>();
  viewDetails = output<Room>();
}

@Component({
  selector: 'app-room-overview',
  standalone: true,
  template: `
    <button class="back-test" (click)="back.emit()">
      Back
    </button>
  `
})
class RoomOverviewStub {
  room = input.required<Room>();
  back = output<void>();
}

describe('Profile', () => {
  let fixture: ComponentFixture<Profile>;
  let component: Profile;

  const user: UserDisplay = {
    username: 'Test user',
    profilePicture: 'test-user.jpg',
    email: 'test@example.com',
    accountCreatedDate: '2026-01-01',
    musicProvider: 'SPOTIFY',
    isAdmin: false
  };

  // Only the fields used by Profile are relevant to these mocks
  const hostRoom = {
    id: 1,
    role: 'HOST'
  } as Room;

  const participantRoom = {
    id: 2,
    role: 'PARTICIPANT'
  } as Room;

  const secondHostRoom = {
    id: 3,
    role: 'HOST'
  } as Room;

  const userServiceMock = {
    getProfile: vi.fn(),
    getUserRooms: vi.fn()
  };

  const routerMock = {
    navigate: vi.fn()
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    userServiceMock.getProfile.mockReturnValue(of(user));
    userServiceMock.getUserRooms.mockReturnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [Profile],
      providers: [
        provideNoopAnimations(),
        {
          provide: UserService,
          useValue: userServiceMock
        },
        {
          provide: Router,
          useValue: routerMock
        }
      ]
    })
    .overrideComponent(Profile, {
      remove: {
        imports: [ProfileInfo, RoomCard, RoomOverview]
      },
      add: {
        imports: [
          ProfileInfoStub,
          RoomCardStub,
          RoomOverviewStub
        ]
      }
    })
    .compileComponents();

    fixture = TestBed.createComponent(Profile);
    component = fixture.componentInstance;

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  // Initialization

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load the user profile on initialization', () => {
    expect(userServiceMock.getProfile)
      .toHaveBeenCalledTimes(1);

    expect(component.userProfile()).toEqual(user);
  });

  it('should load rooms on initialization', () => {
    expect(userServiceMock.getUserRooms)
      .toHaveBeenCalledTimes(1);

    expect(component.rooms()).toEqual([]);
  });

  it('should not render the profile tabs without user data', () => {
    component.userProfile.set(null);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('.profile-tabs')
    ).toBeNull();
  });

  it('should update the profile when ProfileInfo emits profileUpdated', () => {
    const updatedUser: UserDisplay = {
      ...user,
      email: 'updated@example.com'
    };

    const profileInfo = fixture.debugElement.query(
      By.directive(ProfileInfoStub)
    ).componentInstance as ProfileInfoStub;

    profileInfo.profileUpdated.emit(updatedUser);
    fixture.detectChanges();

    expect(component.userProfile()).toEqual(updatedUser);
  });

  // Analytics

  it('should navigate to analytics', () => {
    component.stats();

    expect(routerMock.navigate)
      .toHaveBeenCalledExactlyOnceWith(['/stats']);
  });

  // Rooms

  it('should load the user\'s rooms', () => {
    const rooms = [hostRoom, participantRoom];

    userServiceMock.getUserRooms.mockReturnValue(of(rooms));

    component.loadRooms();

    expect(component.rooms()).toEqual(rooms);
  });

  it('should display an empty state when no rooms exist', () => {
    expect(component.rooms()).toEqual([]);
    expect(component.paginatedRooms()).toEqual([]);
  });

  it('should handle an error when loading rooms', () => {
    const error = new Error('Rooms error');

    const consoleErrorMock = vi.spyOn(console, 'error')
      .mockImplementation(() => {});

    try {
      userServiceMock.getUserRooms.mockReturnValue(
        throwError(() => error)
      );

      component.loadRooms();

      expect(consoleErrorMock)
        .toHaveBeenCalledWith('Error loading rooms:', error);

      expect(component.rooms()).toEqual([]);
    } finally {
      consoleErrorMock.mockRestore();
    }
  });

  it('should preserve rooms until an asynchronous request completes', () => {
    const response = new Subject<Room[]>();

    userServiceMock.getUserRooms.mockReturnValue(
      response.asObservable()
    );

    component.loadRooms();

    expect(component.rooms()).toEqual([]);

    response.next([hostRoom, participantRoom]);
    response.complete();

    expect(component.rooms())
      .toEqual([hostRoom, participantRoom]);
  });

  // Room filters

  it('should filter hosted rooms', () => {
    component.rooms.set([
      hostRoom,
      participantRoom,
      secondHostRoom
    ]);

    expect(component.hostedRooms())
      .toEqual([hostRoom, secondHostRoom]);
  });

  it('should filter joined rooms', () => {
    component.rooms.set([
      hostRoom,
      participantRoom,
      secondHostRoom
    ]);

    expect(component.joinedRooms())
      .toEqual([participantRoom]);
  });

  it('should display all rooms by default', () => {
    const rooms = [
      hostRoom,
      participantRoom,
      secondHostRoom
    ];

    component.rooms.set(rooms);

    expect(component.selectedRoomTab()).toBe(0);
    expect(component.filteredRooms()).toEqual(rooms);
  });

  it('should display only hosted rooms when selecting the hosted tab', () => {
    component.rooms.set([
      hostRoom,
      participantRoom,
      secondHostRoom
    ]);

    component.onRoomTabChange(1);

    expect(component.selectedRoomTab()).toBe(1);
    expect(component.filteredRooms())
      .toEqual([hostRoom, secondHostRoom]);
  });

  it('should display only joined rooms when selecting the joined tab', () => {
    component.rooms.set([
      hostRoom,
      participantRoom,
      secondHostRoom
    ]);

    component.onRoomTabChange(2);

    expect(component.selectedRoomTab()).toBe(2);
    expect(component.filteredRooms())
      .toEqual([participantRoom]);
  });

  it('should restore all rooms when returning to the all tab', () => {
    const rooms = [hostRoom, participantRoom];

    component.rooms.set(rooms);

    component.onRoomTabChange(1);
    component.onRoomTabChange(0);

    expect(component.filteredRooms()).toEqual(rooms);
  });

  it('should reset pagination when switching room filters', () => {
    component.pageIndex.set(2);

    component.onRoomTabChange(1);

    expect(component.pageIndex()).toBe(0);
    expect(component.selectedRoomTab()).toBe(1);
  });

  // Pagination

  it('should initialize pagination correctly', () => {
    expect(component.pageIndex()).toBe(0);
    expect(component.pageSize()).toBe(5);
  });

  it('should update pagination from a page event', () => {
    component.onPageChange({
      pageIndex: 1,
      pageSize: 10,
      length: 25
    });

    expect(component.pageIndex()).toBe(1);
    expect(component.pageSize()).toBe(10);
  });

  it('should paginate rooms correctly', () => {
    const rooms = Array.from({ length: 12 }, (_, index) => ({
      ...hostRoom,
      id: index + 1
    })) as Room[];

    component.rooms.set(rooms);

    expect(component.paginatedRooms()).toEqual(rooms.slice(0, 5));

    component.onPageChange({
      pageIndex: 1,
      pageSize: 5,
      length: 12
    });

    expect(component.paginatedRooms()).toEqual(rooms.slice(5, 10));

    component.onPageChange({
      pageIndex: 2,
      pageSize: 5,
      length: 12
    });

    expect(component.paginatedRooms()).toEqual(rooms.slice(10, 12));
  });

  it('should paginate the filtered rooms rather than all rooms', () => {
    component.rooms.set([
      hostRoom,
      participantRoom,
      secondHostRoom
    ]);

    component.onRoomTabChange(1);
    component.pageSize.set(1);

    expect(component.paginatedRooms()).toEqual([hostRoom]);

    component.pageIndex.set(1);

    expect(component.paginatedRooms()).toEqual([secondHostRoom]);
  });

  it('should return an empty page when the index exceeds the available rooms', () => {
    component.rooms.set([hostRoom]);

    component.pageIndex.set(5);

    expect(component.paginatedRooms()).toEqual([]);
  });

  // Room overview

  it('should open the selected room overview', () => {
    component.openOverview(hostRoom);

    expect(component.selectedRoom()).toEqual(hostRoom);
  });

  it('should close the room overview', () => {
    component.openOverview(hostRoom);

    expect(component.selectedRoom()).toEqual(hostRoom);

    component.closeOverview();

    expect(component.selectedRoom()).toBeNull();
  });

  it('should replace the selected room when another overview is opened', () => {
    component.openOverview(hostRoom);
    component.openOverview(participantRoom);

    expect(component.selectedRoom()).toEqual(participantRoom);
  });
});
import { Component, input, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { Player } from '../../../app/pages/player/player';
import { PlayerComponent } from '../../../app/components/player-component/player-component';
import { PlaylistSelector } from '../../../app/components/playlist-selector/playlist-selector';
import { TrackCard } from '../../../app/components/cards/track-card/track-card';
import { RestrictedAccess } from '../../../app/components/restricted-access/restricted-access';

import { Track } from '../../../app/model/track.model';
import { ActiveUser } from '../../../app/model/user.model';

import { AuthService } from '../../../app/services/auth.services';
import { PlayerStateService } from '../../../app/services/player-state.services';

// Child component stubs
@Component({
  selector: 'app-player-component',
  standalone: true,
  template: ''
})
class PlayerComponentStub {}

@Component({
  selector: 'app-playlist-selector',
  standalone: true,
  template: ''
})
class PlaylistSelectorStub {
  mode = input<number>(1);
}

@Component({
  selector: 'app-track-card',
  standalone: true,
  template: '<p>{{ track().name }}</p>'
})
class TrackCardStub {
  track = input.required<Track>();
  mode = input<number>(1);
}

@Component({
  selector: 'app-restricted-access',
  standalone: true,
  template: '<p>Unlock this feature</p>'
})
class RestrictedAccessStub {}

describe('Player', () => {
  let fixture: ComponentFixture<Player>;
  let component: Player;

  // Test track
  const track: Track = {
    id: 1,
    name: 'Test track',
    number: 1,
    explicit: false,
    album: {
      id: 1,
      name: 'Test album',
      artists: [
        {
          id: 1,
          name: 'Test artist',
          smallImage: {
            width: 100,
            height: 100,
            url: 'test-artist.jpg'
          }
        }
      ],
      totalTracks: 12,
      releaseDate: '2026-01-01',
      smallImage: {
        width: 200,
        height: 200,
        url: 'test-album.jpg'
      }
    }
  };

  // Test authenticated user
  const activeUser: ActiveUser = {
    username: 'Test user',
    profilePicture: {
      width: 100,
      height: 100,
      url: 'test-user.jpg'
    }
  };

  // AuthServiceMock
  const authServiceMock = {
    currentUser: signal<ActiveUser | null>(activeUser)
  };

  // PlayerStateServiceMock
  const playerStateMock = {
    queue: signal<Track[]>([]),
    loadPlayer: vi.fn(),
    clearQueue: vi.fn()
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    authServiceMock.currentUser.set(activeUser);
    playerStateMock.queue.set([]);

    await TestBed.configureTestingModule({
      imports: [Player],
      providers: [
        {
          provide: AuthService,
          useValue: authServiceMock
        },
        {
          provide: PlayerStateService,
          useValue: playerStateMock
        }
      ]
    })
    .overrideComponent(Player, {
      remove: {
        imports: [
          PlayerComponent,
          PlaylistSelector,
          TrackCard,
          RestrictedAccess
        ]
      },
      add: {
        imports: [
          PlayerComponentStub,
          PlaylistSelectorStub,
          TrackCardStub,
          RestrictedAccessStub
        ]
      }
    })
    .compileComponents();

    fixture = TestBed.createComponent(Player);
    component = fixture.componentInstance;

    fixture.detectChanges();
  });

  it('should initialize the player', () => {
    expect(playerStateMock.loadPlayer)
      .toHaveBeenCalledTimes(1);
  });

  it('should display the player and playlist selector when authenticated', () => {
    const element = fixture.nativeElement;

    expect(element.querySelector('app-player-component'))
      .not.toBeNull();

    expect(element.querySelector('app-playlist-selector'))
      .not.toBeNull();

    expect(element.querySelector('app-restricted-access'))
      .toBeNull();
  });

  it('should configure the playlist selector in mode 1', () => {
    const selector = fixture.debugElement.query(
      debugElement => debugElement.componentInstance instanceof PlaylistSelectorStub
    );

    expect(selector)
      .not.toBeNull();

    expect(selector.componentInstance.mode())
      .toBe(1);
  });

  it('should display the empty queue message when no tracks exist', () => {
    const element = fixture.nativeElement;

    expect(element.querySelector('.empty-queue').textContent)
      .toContain('Empty queue!');

    expect(element.querySelector('.empty-queue').textContent)
      .toContain('Add music to queue through the search option');

    expect(element.querySelector('app-track-card'))
      .toBeNull();

    expect(element.querySelector('.clear-queue-button'))
      .toBeNull();
  });

  it('should display queued tracks', () => {
    playerStateMock.queue.set([track]);
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(element.querySelector('app-track-card').textContent)
      .toContain('Test track');

    expect(element.querySelector('.empty-queue'))
      .toBeNull();

    expect(element.querySelector('.clear-queue-button'))
      .not.toBeNull();
  });

  it('should display queued tracks in mode 2', () => {
    playerStateMock.queue.set([track]);
    fixture.detectChanges();

    const trackCard = fixture.debugElement.query(
      debugElement => debugElement.componentInstance instanceof TrackCardStub
    );

    expect(trackCard)
      .not.toBeNull();

    expect(trackCard.componentInstance.mode())
      .toBe(2);

    expect(trackCard.componentInstance.track())
      .toEqual(track);
  });

  it('should display multiple queued tracks', () => {
    const secondTrack: Track = {
      ...track,
      id: 2,
      name: 'Second test track'
    };

    playerStateMock.queue.set([track, secondTrack]);
    fixture.detectChanges();

    const element = fixture.nativeElement;
    const displayedTracks: NodeListOf<HTMLElement> =
      element.querySelectorAll('app-track-card');

    expect(displayedTracks.length)
      .toBe(2);

    expect(displayedTracks[0].textContent)
      .toContain('Test track');

    expect(displayedTracks[1].textContent)
      .toContain('Second test track');
  });

  it('should clear the queue when confirmed', () => {
    playerStateMock.queue.set([track]);
    fixture.detectChanges();

    const confirmMock = vi.fn().mockReturnValue(true);
    vi.stubGlobal('confirm', confirmMock);

    try {
      const button = fixture.nativeElement.querySelector('.clear-queue-button');

      button.click();

      expect(confirmMock)
        .toHaveBeenCalledWith(
          'Are you sure you want to clear the queue?'
        );

      expect(playerStateMock.clearQueue)
        .toHaveBeenCalledTimes(1);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('should not clear the queue when cancelled', () => {
    playerStateMock.queue.set([track]);
    fixture.detectChanges();

    const confirmMock = vi.fn().mockReturnValue(false);
    vi.stubGlobal('confirm', confirmMock);

    try {
      const button = fixture.nativeElement.querySelector('.clear-queue-button');

      button.click();

      expect(confirmMock)
        .toHaveBeenCalledTimes(1);

      expect(playerStateMock.clearQueue)
        .not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('should display restricted access when unauthenticated', () => {
    authServiceMock.currentUser.set(null);
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(element.querySelector('app-restricted-access').textContent)
      .toContain('Unlock this feature');

    expect(element.querySelector('app-player-component'))
      .toBeNull();

    expect(element.querySelector('app-playlist-selector'))
      .toBeNull();

    expect(element.querySelector('app-track-card'))
      .toBeNull();

    expect(element.querySelector('.empty-queue'))
      .toBeNull();
  });

  it('should restore the player view when authenticated', () => {
    authServiceMock.currentUser.set(null);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('app-restricted-access'))
      .not.toBeNull();

    authServiceMock.currentUser.set(activeUser);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('app-player-component'))
      .not.toBeNull();

    expect(fixture.nativeElement.querySelector('app-playlist-selector'))
      .not.toBeNull();

    expect(fixture.nativeElement.querySelector('app-restricted-access'))
      .toBeNull();
  });

  it('should update the displayed queue when tracks are removed', () => {
    playerStateMock.queue.set([track]);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('app-track-card'))
      .not.toBeNull();

    playerStateMock.queue.set([]);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('app-track-card'))
      .toBeNull();

    expect(fixture.nativeElement.querySelector('.empty-queue').textContent)
      .toContain('Empty queue!');
  });
});

import { Component, input, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { vi } from 'vitest';

import { Player } from '../../../app/pages/player/player';
import { PlayerComponent } from '../../../app/components/player-component/player-component';
import { PlaylistSelector } from '../../../app/components/playlist-selector/playlist-selector';
import { TrackCard } from '../../../app/components/cards/track-card/track-card';
import { RestrictedAccess } from '../../../app/components/restricted-access/restricted-access';

import { Track } from '../../../app/model/track.model';
import { AuthService } from '../../../app/services/auth.services';
import { PlayerStateService } from '../../../app/services/player-state.services';

// Child component stubs

@Component({
  selector: 'app-player-component',
  standalone: true,
  template: '<p>Music Player</p>'
})
class PlayerComponentStub {}

@Component({
  selector: 'app-playlist-selector',
  standalone: true,
  template: '<p>Playlist Selector</p>'
})
class PlaylistSelectorStub {
  mode = input.required<number>();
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

  const secondTrack: Track = {
    ...track,
    id: 2,
    name: 'Second test track'
  };

  // AuthServiceMock
  const authServiceMock = {
    currentUser: signal<{
      username: string;
      profilePicture: {
        width: number;
        height: number;
        url: string;
      };
    } | null>({
      username: 'Test user',
      profilePicture: {
        width: 100,
        height: 100,
        url: 'test-user.jpg'
      }
    })
  };

  // PlayerStateServiceMock
  const playerStateMock = {
    queue: signal<Track[]>([]),
    loadPlayer: vi.fn(),
    clearQueue: vi.fn()
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    authServiceMock.currentUser.set({
      username: 'Test user',
      profilePicture: {
        width: 100,
        height: 100,
        url: 'test-user.jpg'
      }
    });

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

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  // Initialization

  it('should initialize the player', () => {
    expect(playerStateMock.loadPlayer)
      .toHaveBeenCalledTimes(1);

    expect(component.queue())
      .toEqual([]);
  });

  it('should use the queue from PlayerStateService', () => {
    playerStateMock.queue.set([track]);

    expect(component.queue())
      .toEqual([track]);

    expect(component.queue)
      .toBe(playerStateMock.queue);
  });

  // Authenticated display

  it('should display the player and playlist selector when authenticated', () => {
    const element = fixture.nativeElement;

    expect(element.querySelector('app-player-component'))
      .not.toBeNull();

    expect(element.querySelector('app-playlist-selector'))
      .not.toBeNull();

    expect(element.querySelector('app-restricted-access'))
      .toBeNull();

    expect(element.querySelector('.row-display'))
      .not.toBeNull();
  });

  it('should configure the playlist selector in mode 1', () => {
    const selector = fixture.debugElement.query(
      By.directive(PlaylistSelectorStub)
    ).componentInstance as PlaylistSelectorStub;

    expect(selector.mode())
      .toBe(1);

    expect(fixture.nativeElement.querySelector('app-playlist-selector').textContent)
      .toContain('Playlist Selector');
  });

  // Unauthenticated display

  it('should display restricted access when unauthenticated', () => {
    authServiceMock.currentUser.set(null);
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(element.querySelector('app-restricted-access'))
      .not.toBeNull();

    expect(element.querySelector('app-restricted-access').textContent)
      .toContain('Unlock this feature');

    expect(element.querySelector('app-player-component'))
      .toBeNull();

    expect(element.querySelector('app-playlist-selector'))
      .toBeNull();

    expect(element.querySelector('app-track-card'))
      .toBeNull();
  });

  it('should update the displayed content when authentication changes', () => {
    authServiceMock.currentUser.set(null);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('app-restricted-access'))
      .not.toBeNull();

    authServiceMock.currentUser.set({
      username: 'Test user',
      profilePicture: {
        width: 100,
        height: 100,
        url: 'test-user.jpg'
      }
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('app-player-component'))
      .not.toBeNull();

    expect(fixture.nativeElement.querySelector('app-playlist-selector'))
      .not.toBeNull();

    expect(fixture.nativeElement.querySelector('app-restricted-access'))
      .toBeNull();
  });

  // Empty queue

  it('should display the empty queue message', () => {
    const element = fixture.nativeElement;

    expect(element.querySelector('.empty-queue'))
      .not.toBeNull();

    expect(element.querySelector('.empty-queue .title').textContent)
      .toContain('Empty queue!');

    expect(element.querySelector('.empty-queue .description').textContent)
      .toContain(
        'Add music to queue through the search option or choose a playlist.'
      );

    expect(element.querySelector('.empty-queue mat-icon').textContent)
      .toContain('playlist_add');
  });

  it('should hide the clear queue button when the queue is empty', () => {
    const element = fixture.nativeElement;

    expect(element.querySelector('.clear-queue-button'))
      .toBeNull();

    expect(element.querySelector('app-track-card'))
      .toBeNull();

    expect(element.querySelector('.scroll-content'))
      .toBeNull();
  });

  // Queue display

  it('should display the queued tracks', () => {
    playerStateMock.queue.set([track, secondTrack]);
    fixture.detectChanges();

    const element = fixture.nativeElement;
    const cards = element.querySelectorAll('app-track-card');

    expect(cards.length)
      .toBe(2);

    expect(cards[0].textContent)
      .toContain('Test track');

    expect(cards[1].textContent)
      .toContain('Second test track');

    expect(element.querySelector('.empty-queue'))
      .toBeNull();

    expect(element.querySelector('.scroll-content'))
      .not.toBeNull();
  });

  it('should configure queued track cards in mode 2', () => {
    playerStateMock.queue.set([track, secondTrack]);
    fixture.detectChanges();

    const cards = fixture.debugElement.queryAll(
      By.directive(TrackCardStub)
    );

    expect(cards.length)
      .toBe(2);

    expect(cards[0].componentInstance.track())
      .toEqual(track);

    expect(cards[0].componentInstance.mode())
      .toBe(2);

    expect(cards[1].componentInstance.track())
      .toEqual(secondTrack);

    expect(cards[1].componentInstance.mode())
      .toBe(2);
  });

  it('should update the displayed queue when tracks are added', () => {
    playerStateMock.queue.set([track]);
    fixture.detectChanges();

    let cards = fixture.nativeElement.querySelectorAll('app-track-card');

    expect(cards.length)
      .toBe(1);

    playerStateMock.queue.set([track, secondTrack]);
    fixture.detectChanges();

    cards = fixture.nativeElement.querySelectorAll('app-track-card');

    expect(cards.length)
      .toBe(2);

    expect(cards[1].textContent)
      .toContain('Second test track');
  });

  it('should update the displayed queue when tracks are removed', () => {
    playerStateMock.queue.set([track, secondTrack]);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('app-track-card').length)
      .toBe(2);

    playerStateMock.queue.set([secondTrack]);
    fixture.detectChanges();

    const cards = fixture.nativeElement.querySelectorAll('app-track-card');

    expect(cards.length)
      .toBe(1);

    expect(cards[0].textContent)
      .toContain('Second test track');
  });

  it('should display the empty queue message when the queue becomes empty', () => {
    playerStateMock.queue.set([track]);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.empty-queue'))
      .toBeNull();

    playerStateMock.queue.set([]);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.empty-queue'))
      .not.toBeNull();

    expect(fixture.nativeElement.querySelector('app-track-card'))
      .toBeNull();

    expect(fixture.nativeElement.querySelector('.clear-queue-button'))
      .toBeNull();
  });

  // Clear queue

  it('should display the clear queue button when tracks exist', () => {
    playerStateMock.queue.set([track]);
    fixture.detectChanges();

    const element = fixture.nativeElement;
    const button = element.querySelector('.clear-queue-button');

    expect(button)
      .not.toBeNull();

    expect(button.textContent)
      .toContain('delete_sweep');
  });

  it('should clear the queue when the user confirms', () => {
    playerStateMock.queue.set([track]);
    fixture.detectChanges();

    const confirmMock = vi.fn().mockReturnValue(true);
    vi.stubGlobal('confirm', confirmMock);

    const button = fixture.nativeElement.querySelector('.clear-queue-button');

    button.click();

    expect(confirmMock)
      .toHaveBeenCalledWith(
        'Are you sure you want to clear the queue?'
      );

    expect(confirmMock)
      .toHaveBeenCalledTimes(1);

    expect(playerStateMock.clearQueue)
      .toHaveBeenCalledTimes(1);
  });

  it('should not clear the queue when the user cancels', () => {
    playerStateMock.queue.set([track]);
    fixture.detectChanges();

    const confirmMock = vi.fn().mockReturnValue(false);
    vi.stubGlobal('confirm', confirmMock);

    const button = fixture.nativeElement.querySelector('.clear-queue-button');

    button.click();

    expect(confirmMock)
      .toHaveBeenCalledWith(
        'Are you sure you want to clear the queue?'
      );

    expect(playerStateMock.clearQueue)
      .not.toHaveBeenCalled();

    expect(component.queue())
      .toEqual([track]);
  });

  it('should call the player state service only after confirmation', () => {
    const confirmMock = vi.fn()
      .mockReturnValueOnce(false)
      .mockReturnValueOnce(true);

    vi.stubGlobal('confirm', confirmMock);

    component.clearQueue();

    expect(playerStateMock.clearQueue)
      .not.toHaveBeenCalled();

    component.clearQueue();

    expect(confirmMock)
      .toHaveBeenCalledTimes(2);

    expect(playerStateMock.clearQueue)
      .toHaveBeenCalledTimes(1);
  });

  it('should keep displaying tracks when clearing the queue is cancelled', () => {
    playerStateMock.queue.set([track, secondTrack]);
    fixture.detectChanges();

    vi.stubGlobal('confirm', vi.fn().mockReturnValue(false));

    fixture.nativeElement.querySelector('.clear-queue-button').click();
    fixture.detectChanges();

    const cards = fixture.nativeElement.querySelectorAll('app-track-card');

    expect(cards.length)
      .toBe(2);

    expect(fixture.nativeElement.querySelector('.clear-queue-button'))
      .not.toBeNull();

    expect(playerStateMock.clearQueue)
      .not.toHaveBeenCalled();
  });

  it('should display the empty queue after the service updates its state', () => {
    playerStateMock.queue.set([track]);
    fixture.detectChanges();

    vi.stubGlobal('confirm', vi.fn().mockReturnValue(true));

    playerStateMock.clearQueue.mockImplementation(() => {
      playerStateMock.queue.set([]);
    });

    fixture.nativeElement.querySelector('.clear-queue-button').click();
    fixture.detectChanges();

    expect(playerStateMock.clearQueue)
      .toHaveBeenCalledTimes(1);

    expect(component.queue())
      .toEqual([]);

    expect(fixture.nativeElement.querySelector('.empty-queue'))
      .not.toBeNull();

    expect(fixture.nativeElement.querySelector('app-track-card'))
      .toBeNull();
  });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { PlayerComponent } from '../../../app/components/player-component/player-component';
import { PlayerStateService } from '../../../app/services/player-state.services';
import { RoomService } from '../../../app/services/room.services';
import { TrackPlayer } from '../../../app/model/track.model';

describe('PlayerComponent', () => {
  let fixture: ComponentFixture<PlayerComponent>;
  let component: PlayerComponent;

  // Test track to display
  const track: TrackPlayer = {
    name: 'Test track',
    duration: 210,
    album: {
      name: 'Test album',
      bigImage: {
        width: 300,
        height: 300,
        url: 'test-album.jpg'
      },
      artists: [
        {
          id: 1,
          name: 'Test artist 1',
          smallImage: {
            width: 100,
            height: 100,
            url: 'test-artist-1.jpg'
          }
        },
        {
          id: 2,
          name: 'Test artist 2',
          smallImage: {
            width: 100,
            height: 100,
            url: 'test-artist-2.jpg'
          }
        }
      ]
    }
  };

  // PlayerStateServiceMock
  const playerStateMock = {
    currentTrack: signal<TrackPlayer | null>(null),
    isPlaying: signal(false),
    canGoPrevious: signal(false),
    canGoNext: signal(false),
    togglePlay: vi.fn(),
    previousTrack: vi.fn(),
    nextTrack: vi.fn()
  };

  // RoomServiceMock
  const roomServiceMock = {
    getRoomPlayingTrack: vi.fn(),
    queueHasNext: vi.fn(),
    queueHasPrevious: vi.fn(),
    getNextRoomTrack: vi.fn(),
    getPreviousRoomTrack: vi.fn()
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    playerStateMock.currentTrack.set(null);
    playerStateMock.isPlaying.set(false);
    playerStateMock.canGoPrevious.set(false);
    playerStateMock.canGoNext.set(false);

    roomServiceMock.getRoomPlayingTrack.mockReturnValue(of(track));
    roomServiceMock.queueHasNext.mockReturnValue(of(true));
    roomServiceMock.queueHasPrevious.mockReturnValue(of(true));
    roomServiceMock.getNextRoomTrack.mockReturnValue(of(track));
    roomServiceMock.getPreviousRoomTrack.mockReturnValue(of(track));

    await TestBed.configureTestingModule({
      imports: [PlayerComponent],
      providers: [
        {
          provide: PlayerStateService,
          useValue: playerStateMock
        },
        {
          provide: RoomService,
          useValue: roomServiceMock
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(PlayerComponent);
    component = fixture.componentInstance;

    fixture.detectChanges();
  });

  // General display

  it('should display the default information when no track is selected', () => {
    const element = fixture.nativeElement;

    expect(element.querySelector('img').getAttribute('src'))
      .toBe('/image_not_found.png');

    expect(element.querySelector('.info-frame .title').textContent)
      .toContain('---');

    expect(element.querySelector('.info-frame .description').textContent)
      .toContain('--- · ---');

    expect(element.querySelector('.duration-frame .description').textContent)
      .toContain('XX:XX');
  });

  it('should display the current track information', () => {
    playerStateMock.currentTrack.set(track);
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(element.querySelector('img').getAttribute('src'))
      .toBe('test-album.jpg');

    expect(element.querySelector('.info-frame .title').textContent)
      .toContain('Test track');

    expect(element.querySelector('.info-frame .description').textContent.replace(/\s+/g, ' '))
      .toContain('Test album · Test artist 1, Test artist 2');

    expect(element.querySelector('.duration-frame .description').textContent)
      .toContain('210');
  });

  it('should display the playback progress', () => {
    const progressBar = fixture.nativeElement.querySelector('mat-progress-bar');

    expect(progressBar)
      .not.toBeNull();

    expect(progressBar.getAttribute('aria-valuenow'))
      .toBe('35');
  });

  it('should hide playback controls when showControls is false', () => {
    fixture.componentRef.setInput('showControls', false);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.player-button').length)
      .toBe(0);

    expect(fixture.nativeElement.querySelector('.info-frame'))
      .not.toBeNull();

    expect(fixture.nativeElement.querySelector('mat-progress-bar'))
      .not.toBeNull();
  });

  // Mode 1: Personal player

  it('should use the personal player by default', () => {
    expect(component.mode())
      .toBe(1);

    expect(component.showControls())
      .toBe(true);

    expect(component.currentTrack())
      .toBeNull();

    expect(roomServiceMock.getRoomPlayingTrack)
      .not.toHaveBeenCalled();

    expect(roomServiceMock.queueHasNext)
      .not.toHaveBeenCalled();
  });

  it('should disable all playback buttons when no track is selected', () => {
    const buttons = fixture.nativeElement.querySelectorAll('.player-button');

    expect(buttons.length)
      .toBe(3);

    expect(buttons[0].disabled)
      .toBe(true);

    expect(buttons[1].disabled)
      .toBe(true);

    expect(buttons[2].disabled)
      .toBe(true);
  });

  it('should display the play button when the track is paused', () => {
    playerStateMock.currentTrack.set(track);
    playerStateMock.isPlaying.set(false);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelectorAll('.player-button')[1];

    expect(button.disabled)
      .toBe(false);

    expect(button.textContent)
      .toContain('play_arrow');
  });

  it('should display the pause button when the track is playing', () => {
    playerStateMock.currentTrack.set(track);
    playerStateMock.isPlaying.set(true);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelectorAll('.player-button')[1];

    expect(button.textContent)
      .toContain('pause');
  });

  it('should toggle personal playback when clicked', () => {
    playerStateMock.currentTrack.set(track);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelectorAll('.player-button')[1];

    button.click();

    expect(playerStateMock.togglePlay)
      .toHaveBeenCalledTimes(1);

    expect(roomServiceMock.getNextRoomTrack)
      .not.toHaveBeenCalled();
  });

  it('should disable the previous button when no previous track is available', () => {
    playerStateMock.currentTrack.set(track);
    playerStateMock.canGoPrevious.set(false);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelectorAll('.player-button')[0];

    expect(button.disabled)
      .toBe(true);

    button.click();

    expect(playerStateMock.previousTrack)
      .not.toHaveBeenCalled();
  });

  it('should navigate to the previous personal track when clicked', () => {
    playerStateMock.currentTrack.set(track);
    playerStateMock.canGoPrevious.set(true);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelectorAll('.player-button')[0];

    button.click();

    expect(playerStateMock.previousTrack)
      .toHaveBeenCalledTimes(1);
  });

  it('should disable the next button when no next track is available', () => {
    playerStateMock.currentTrack.set(track);
    playerStateMock.canGoNext.set(false);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelectorAll('.player-button')[2];

    expect(button.disabled)
      .toBe(true);

    button.click();

    expect(playerStateMock.nextTrack)
      .not.toHaveBeenCalled();
  });

  it('should navigate to the next personal track when clicked', () => {
    playerStateMock.currentTrack.set(track);
    playerStateMock.canGoNext.set(true);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelectorAll('.player-button')[2];

    button.click();

    expect(playerStateMock.nextTrack)
      .toHaveBeenCalledTimes(1);
  });

  // Mode 2: Room player

  it('should load the room track and controls when initialized in mode 2', () => {
    fixture.componentRef.setInput('mode', 2);
    fixture.componentRef.setInput('roomId', 1);

    component.ngOnInit();
    fixture.detectChanges();

    expect(roomServiceMock.getRoomPlayingTrack)
      .toHaveBeenCalledWith(1);

    expect(roomServiceMock.queueHasNext)
      .toHaveBeenCalledWith(1);

    expect(roomServiceMock.queueHasPrevious)
      .toHaveBeenCalledWith(1);

    expect(component.currentTrack())
      .toEqual(track);

    expect(component.canGoNext())
      .toBe(true);

    expect(component.canGoPrevious())
      .toBe(true);
  });

  it('should display the room track information', () => {
    fixture.componentRef.setInput('mode', 2);
    fixture.componentRef.setInput('roomId', 1);

    component.loadRoomCurrentTrack();
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(element.querySelector('img').getAttribute('src'))
      .toBe('test-album.jpg');

    expect(element.querySelector('.info-frame .title').textContent)
      .toContain('Test track');

    expect(element.querySelector('.info-frame .description').textContent.replace(/\s+/g, ' '))
      .toContain('Test album · Test artist 1, Test artist 2');

    expect(element.querySelector('.duration-frame .description').textContent)
      .toContain('210');
  });

  it('should display default information when no room track is playing', () => {
    roomServiceMock.getRoomPlayingTrack.mockReturnValue(of(null));

    fixture.componentRef.setInput('mode', 2);
    fixture.componentRef.setInput('roomId', 1);

    component.loadRoomCurrentTrack();
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(component.currentTrack())
      .toBeNull();

    expect(element.querySelector('img').getAttribute('src'))
      .toBe('/image_not_found.png');

    expect(element.querySelector('.info-frame .title').textContent)
      .toContain('---');
  });

  it('should not load the room track without a room ID', () => {
    fixture.componentRef.setInput('mode', 2);
    fixture.detectChanges();

    component.loadRoomCurrentTrack();

    expect(roomServiceMock.getRoomPlayingTrack)
      .not.toHaveBeenCalled();
  });

  it('should not refresh room controls without a room ID', () => {
    fixture.componentRef.setInput('mode', 2);
    fixture.detectChanges();

    component.refreshRoomControls();

    expect(roomServiceMock.queueHasNext)
      .not.toHaveBeenCalled();

    expect(roomServiceMock.queueHasPrevious)
      .not.toHaveBeenCalled();
  });

  it('should not refresh room controls when controls are hidden', () => {
    fixture.componentRef.setInput('mode', 2);
    fixture.componentRef.setInput('roomId', 1);
    fixture.componentRef.setInput('showControls', false);
    fixture.detectChanges();

    component.refreshRoomControls();

    expect(roomServiceMock.queueHasNext)
      .not.toHaveBeenCalled();

    expect(roomServiceMock.queueHasPrevious)
      .not.toHaveBeenCalled();

    expect(fixture.nativeElement.querySelectorAll('.player-button').length)
      .toBe(0);
  });

  it('should update room navigation controls', () => {
    fixture.componentRef.setInput('mode', 2);
    fixture.componentRef.setInput('roomId', 1);
    fixture.detectChanges();

    roomServiceMock.queueHasNext.mockReturnValue(of(true));
    roomServiceMock.queueHasPrevious.mockReturnValue(of(false));

    component.refreshRoomControls();
    fixture.detectChanges();

    const buttons = fixture.nativeElement.querySelectorAll('.player-button');

    expect(component.canGoNext())
      .toBe(true);

    expect(component.canGoPrevious())
      .toBe(false);

    expect(buttons[0].disabled)
      .toBe(true);

    expect(buttons[2].disabled)
      .toBe(false);
  });

  it('should toggle room playback when clicked', () => {
    fixture.componentRef.setInput('mode', 2);
    fixture.componentRef.setInput('roomId', 1);

    component.loadRoomCurrentTrack();
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelectorAll('.player-button')[1];

    expect(button.textContent)
      .toContain('play_arrow');

    button.click();
    fixture.detectChanges();

    expect(component.isPlaying())
      .toBe(true);

    expect(button.textContent)
      .toContain('pause');

    button.click();
    fixture.detectChanges();

    expect(component.isPlaying())
      .toBe(false);

    expect(button.textContent)
      .toContain('play_arrow');

    expect(playerStateMock.togglePlay)
      .not.toHaveBeenCalled();
  });

  it('should not toggle room playback without a current track', () => {
    fixture.componentRef.setInput('mode', 2);
    fixture.componentRef.setInput('roomId', 1);
    fixture.detectChanges();

    component.togglePlay();

    expect(component.isPlaying())
      .toBe(false);

    expect(playerStateMock.togglePlay)
      .not.toHaveBeenCalled();
  });

  it('should not toggle room playback when controls are hidden', () => {
    fixture.componentRef.setInput('mode', 2);
    fixture.componentRef.setInput('roomId', 1);
    fixture.componentRef.setInput('showControls', false);

    component.loadRoomCurrentTrack();
    fixture.detectChanges();

    component.togglePlay();

    expect(component.isPlaying())
      .toBe(false);

    expect(fixture.nativeElement.querySelectorAll('.player-button').length)
      .toBe(0);
  });

  it('should navigate to the next room track and emit queueChanged', () => {
    fixture.componentRef.setInput('mode', 2);
    fixture.componentRef.setInput('roomId', 1);
    fixture.detectChanges();

    component.refreshRoomControls();
    fixture.detectChanges();

    const queueChangedMock = vi.fn();
    component.queueChanged.subscribe(queueChangedMock);

    const button = fixture.nativeElement.querySelectorAll('.player-button')[2];

    button.click();
    fixture.detectChanges();

    expect(roomServiceMock.getNextRoomTrack)
      .toHaveBeenCalledWith(1);

    expect(roomServiceMock.getNextRoomTrack)
      .toHaveBeenCalledTimes(1);

    expect(component.currentTrack())
      .toEqual(track);

    expect(component.isPlaying())
      .toBe(true);

    expect(queueChangedMock)
      .toHaveBeenCalledTimes(1);

    expect(roomServiceMock.queueHasNext)
      .toHaveBeenCalledTimes(2);

    expect(roomServiceMock.queueHasPrevious)
      .toHaveBeenCalledTimes(2);
  });

  it('should navigate to the previous room track and emit queueChanged', () => {
    fixture.componentRef.setInput('mode', 2);
    fixture.componentRef.setInput('roomId', 1);
    fixture.detectChanges();

    component.refreshRoomControls();
    fixture.detectChanges();

    const queueChangedMock = vi.fn();
    component.queueChanged.subscribe(queueChangedMock);

    const button = fixture.nativeElement.querySelectorAll('.player-button')[0];

    button.click();
    fixture.detectChanges();

    expect(roomServiceMock.getPreviousRoomTrack)
      .toHaveBeenCalledWith(1);

    expect(roomServiceMock.getPreviousRoomTrack)
      .toHaveBeenCalledTimes(1);

    expect(component.currentTrack())
      .toEqual(track);

    expect(component.isPlaying())
      .toBe(true);

    expect(queueChangedMock)
      .toHaveBeenCalledTimes(1);
  });

  it('should clear room playback when the next track is null', () => {
    roomServiceMock.getNextRoomTrack.mockReturnValue(of(null));

    fixture.componentRef.setInput('mode', 2);
    fixture.componentRef.setInput('roomId', 1);
    fixture.detectChanges();

    const queueChangedMock = vi.fn();
    component.queueChanged.subscribe(queueChangedMock);

    component.nextTrack();
    fixture.detectChanges();

    expect(component.currentTrack())
      .toBeNull();

    expect(component.isPlaying())
      .toBe(false);

    expect(queueChangedMock)
      .toHaveBeenCalledTimes(1);
  });

  it('should clear room playback when the previous track is null', () => {
    roomServiceMock.getPreviousRoomTrack.mockReturnValue(of(null));

    fixture.componentRef.setInput('mode', 2);
    fixture.componentRef.setInput('roomId', 1);
    fixture.detectChanges();

    const queueChangedMock = vi.fn();
    component.queueChanged.subscribe(queueChangedMock);

    component.previousTrack();
    fixture.detectChanges();

    expect(component.currentTrack())
      .toBeNull();

    expect(component.isPlaying())
      .toBe(false);

    expect(queueChangedMock)
      .toHaveBeenCalledTimes(1);
  });

  it('should not navigate between room tracks without a room ID', () => {
    fixture.componentRef.setInput('mode', 2);
    fixture.detectChanges();

    component.nextTrack();
    component.previousTrack();

    expect(roomServiceMock.getNextRoomTrack)
      .not.toHaveBeenCalled();

    expect(roomServiceMock.getPreviousRoomTrack)
      .not.toHaveBeenCalled();
  });

  it('should not navigate between room tracks when controls are hidden', () => {
    fixture.componentRef.setInput('mode', 2);
    fixture.componentRef.setInput('roomId', 1);
    fixture.componentRef.setInput('showControls', false);
    fixture.detectChanges();

    component.nextTrack();
    component.previousTrack();

    expect(roomServiceMock.getNextRoomTrack)
      .not.toHaveBeenCalled();

    expect(roomServiceMock.getPreviousRoomTrack)
      .not.toHaveBeenCalled();
  });

  it('should use the room track instead of the personal track in mode 2', () => {
    const personalTrack: TrackPlayer = {
      ...track,
      name: 'Personal track'
    };

    playerStateMock.currentTrack.set(personalTrack);

    fixture.componentRef.setInput('mode', 2);
    fixture.componentRef.setInput('roomId', 1);

    component.loadRoomCurrentTrack();
    fixture.detectChanges();

    expect(component.currentTrack()?.name)
      .toBe('Test track');

    expect(fixture.nativeElement.querySelector('.info-frame .title').textContent)
      .toContain('Test track');

    expect(fixture.nativeElement.querySelector('.info-frame .title').textContent)
      .not.toContain('Personal track');
  });

  // Error handling

  it('should handle an error when loading the room track', () => {
    const error = new Error('Room track error');
    const consoleErrorMock = vi.spyOn(console, 'error')
      .mockImplementation(() => {});

    try {
      roomServiceMock.getRoomPlayingTrack.mockReturnValue(
        throwError(() => error)
      );

      fixture.componentRef.setInput('mode', 2);
      fixture.componentRef.setInput('roomId', 1);

      component.loadRoomCurrentTrack();

      expect(consoleErrorMock)
        .toHaveBeenCalledWith(error);

      expect(component.currentTrack())
        .toBeNull();
    } finally {
      consoleErrorMock.mockRestore();
    }
  });

  it('should handle an error when refreshing room controls', () => {
    const error = new Error('Controls error');
    const consoleErrorMock = vi.spyOn(console, 'error')
      .mockImplementation(() => {});

    try {
      roomServiceMock.queueHasNext.mockReturnValue(
        throwError(() => error)
      );

      roomServiceMock.queueHasPrevious.mockReturnValue(
        throwError(() => error)
      );

      fixture.componentRef.setInput('mode', 2);
      fixture.componentRef.setInput('roomId', 1);
      fixture.detectChanges();

      component.refreshRoomControls();

      expect(consoleErrorMock)
        .toHaveBeenCalledWith(error);

      expect(consoleErrorMock)
        .toHaveBeenCalledTimes(2);

      expect(component.canGoNext())
        .toBe(false);

      expect(component.canGoPrevious())
        .toBe(false);
    } finally {
      consoleErrorMock.mockRestore();
    }
  });

  it('should handle an error when navigating to the next room track', () => {
    const error = new Error('Next track error');
    const consoleErrorMock = vi.spyOn(console, 'error')
      .mockImplementation(() => {});

    try {
      roomServiceMock.getNextRoomTrack.mockReturnValue(
        throwError(() => error)
      );

      fixture.componentRef.setInput('mode', 2);
      fixture.componentRef.setInput('roomId', 1);
      fixture.detectChanges();

      const queueChangedMock = vi.fn();
      component.queueChanged.subscribe(queueChangedMock);

      component.nextTrack();

      expect(consoleErrorMock)
        .toHaveBeenCalledWith(error);

      expect(queueChangedMock)
        .not.toHaveBeenCalled();

      expect(component.currentTrack())
        .toBeNull();
    } finally {
      consoleErrorMock.mockRestore();
    }
  });

  it('should handle an error when navigating to the previous room track', () => {
    const error = new Error('Previous track error');
    const consoleErrorMock = vi.spyOn(console, 'error')
      .mockImplementation(() => {});

    try {
      roomServiceMock.getPreviousRoomTrack.mockReturnValue(
        throwError(() => error)
      );

      fixture.componentRef.setInput('mode', 2);
      fixture.componentRef.setInput('roomId', 1);
      fixture.detectChanges();

      const queueChangedMock = vi.fn();
      component.queueChanged.subscribe(queueChangedMock);

      component.previousTrack();

      expect(consoleErrorMock)
        .toHaveBeenCalledWith(error);

      expect(queueChangedMock)
        .not.toHaveBeenCalled();

      expect(component.currentTrack())
        .toBeNull();
    } finally {
      consoleErrorMock.mockRestore();
    }
  });
});
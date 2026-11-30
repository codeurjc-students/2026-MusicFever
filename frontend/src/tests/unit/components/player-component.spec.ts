import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { vi } from 'vitest';

import { PlayerComponent } from '../../../app/components/player-component/player-component';
import { PlayerStateService } from '../../../app/services/player-state.services';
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

  beforeEach(async () => {
    vi.clearAllMocks();

    playerStateMock.currentTrack.set(null);
    playerStateMock.isPlaying.set(false);
    playerStateMock.canGoPrevious.set(false);
    playerStateMock.canGoNext.set(false);

    await TestBed.configureTestingModule({
      imports: [PlayerComponent],
      providers: [{
        provide: PlayerStateService,
        useValue: playerStateMock
      }]
    }).compileComponents();

    fixture = TestBed.createComponent(PlayerComponent);
    component = fixture.componentInstance;

    fixture.detectChanges();
  });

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

  it('should toggle playback when clicked', () => {
    playerStateMock.currentTrack.set(track);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelectorAll('.player-button')[1];

    button.click();

    expect(playerStateMock.togglePlay)
      .toHaveBeenCalledTimes(1);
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

  it('should navigate to the previous track when clicked', () => {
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

  it('should navigate to the next track when clicked', () => {
    playerStateMock.currentTrack.set(track);
    playerStateMock.canGoNext.set(true);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelectorAll('.player-button')[2];

    button.click();

    expect(playerStateMock.nextTrack)
      .toHaveBeenCalledTimes(1);
  });

  it('should display the playback progress', () => {
    const progressBar = fixture.nativeElement.querySelector('mat-progress-bar');

    expect(progressBar)
      .not.toBeNull();

    expect(progressBar.getAttribute('aria-valuenow'))
      .toBe('35');
  });
});
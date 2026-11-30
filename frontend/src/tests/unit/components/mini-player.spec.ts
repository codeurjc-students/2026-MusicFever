import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { vi } from 'vitest';

import { MiniPlayer } from '../../../app/components/mini-player/mini-player';
import { PlayerStateService } from '../../../app/services/player-state.services';
import { TrackPlayer } from '../../../app/model/track.model';

describe('MiniPlayer', () => {
  let fixture: ComponentFixture<MiniPlayer>;
  let component: MiniPlayer;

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
    togglePlay: vi.fn(),
    nextTrack: vi.fn()
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    playerStateMock.currentTrack.set(null);
    playerStateMock.isPlaying.set(false);

    await TestBed.configureTestingModule({
      imports: [MiniPlayer],
      providers: [{
        provide: PlayerStateService,
        useValue: playerStateMock
      }]
    }).compileComponents();

    fixture = TestBed.createComponent(MiniPlayer);
    component = fixture.componentInstance;

    fixture.detectChanges();
  });

  it('should display the default information when no track is selected', () => {
    const element = fixture.nativeElement;

    expect(element.querySelector('#album-photo').getAttribute('src'))
      .toBe('/image_not_found.png');

    expect(element.querySelector('#song-name').textContent)
      .toContain('---');

    expect(element.querySelector('#artist-name').textContent)
      .toContain('---');
  });

  it('should display the current track information', () => {
    playerStateMock.currentTrack.set(track);
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(element.querySelector('#album-photo').getAttribute('src'))
      .toBe('test-album.jpg');

    expect(element.querySelector('#song-name').textContent)
      .toContain('Test track');

    expect(element.querySelector('#artist-name').textContent.replace(/\s+/g, ' '))
      .toContain('Test artist 1, Test artist 2');
  });

  it('should disable playback buttons when no track is selected', () => {
    const buttons = fixture.nativeElement.querySelectorAll('#actions-layout button');

    expect(buttons.length)
      .toBe(2);

    expect(buttons[0].disabled)
      .toBe(true);

    expect(buttons[1].disabled)
      .toBe(true);

    buttons[0].click();
    buttons[1].click();

    expect(playerStateMock.togglePlay)
      .not.toHaveBeenCalled();

    expect(playerStateMock.nextTrack)
      .not.toHaveBeenCalled();
  });

  it('should enable playback buttons when a track is selected', () => {
    playerStateMock.currentTrack.set(track);
    fixture.detectChanges();

    const buttons = fixture.nativeElement.querySelectorAll('#actions-layout button');

    expect(buttons[0].disabled)
      .toBe(false);

    expect(buttons[1].disabled)
      .toBe(false);
  });

  it('should display the play button when the track is paused', () => {
    playerStateMock.currentTrack.set(track);
    playerStateMock.isPlaying.set(false);
    fixture.detectChanges();

    const icon = fixture.nativeElement.querySelector('#actions-layout button mat-icon');

    expect(icon.getAttribute('fontIcon'))
      .toBe('play_arrow');
  });

  it('should display the pause button when the track is playing', () => {
    playerStateMock.currentTrack.set(track);
    playerStateMock.isPlaying.set(true);
    fixture.detectChanges();

    const icon = fixture.nativeElement.querySelector('#actions-layout button mat-icon');

    expect(icon.getAttribute('fontIcon'))
      .toBe('pause');
  });

  it('should toggle playback when clicked', () => {
    playerStateMock.currentTrack.set(track);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelectorAll('#actions-layout button')[0];

    button.click();

    expect(playerStateMock.togglePlay)
      .toHaveBeenCalledTimes(1);
  });

  it('should navigate to the next track when clicked', () => {
    playerStateMock.currentTrack.set(track);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelectorAll('#actions-layout button')[1];

    button.click();

    expect(playerStateMock.nextTrack)
      .toHaveBeenCalledTimes(1);
  });
});
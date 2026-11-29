import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { vi } from 'vitest';

import { PlaylistCard } from '../../../app/components/cards/playlist-card/playlist-card';
import { Playlist } from '../../../app/model/playlist.model';
import { PlayerStateService } from '../../../app/services/player-state.services';

describe('PlaylistCard', () => {
  let fixture: ComponentFixture<PlaylistCard>;
  let component: PlaylistCard;

  // Test playlist to display
  const playlist: Playlist = {
    id: 1,
    name: 'Test playlist',
    description: 'Test description',
    creationDate: '2026-01-01',
    size: 12,
    image: {
      width: 200,
      height: 200,
      url: 'test-playlist.jpg'
    },
    tracks: []
  };

  // RouterMock
  const routerMock = {
    navigate: vi.fn()
  };

  // PlayerStateServiceMock
  const playerStateMock = {
    playPlaylist: vi.fn()
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    await TestBed.configureTestingModule({
      imports: [PlaylistCard],
      providers: [
        {
          provide: Router,
          useValue: routerMock
        },
        {
          provide: PlayerStateService,
          useValue: playerStateMock
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(PlaylistCard);
    component = fixture.componentInstance;

    fixture.componentRef.setInput('playlist', playlist);
    fixture.detectChanges();
  });

  it('should display the playlist information', () => {
    const element = fixture.nativeElement;

    expect(element.querySelector('#main-name').textContent)
      .toContain('Test playlist');

    expect(element.querySelector('img').getAttribute('src'))
      .toBe('test-playlist.jpg');

    expect(element.querySelector('#secondary-text').textContent)
      .toContain('12 tracks');
  });

  it('should display the default image when missing', () => {
    fixture.componentRef.setInput('playlist', {
      ...playlist,
      image: null
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('img').getAttribute('src'))
      .toBe('/image_not_found.png');
  });

  it('should play the playlist when clicked', () => {
    const button = fixture.nativeElement.querySelector('#main-button');

    button.click();

    expect(playerStateMock.playPlaylist)
      .toHaveBeenCalledWith(1);

    expect(playerStateMock.playPlaylist)
      .toHaveBeenCalledTimes(1);
  });

  it('should disable the play button when the playlist is empty', () => {
    fixture.componentRef.setInput('playlist', {
      ...playlist,
      size: 0
    });
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('#main-button');

    expect(button.disabled).toBe(true);

    button.click();

    expect(playerStateMock.playPlaylist)
      .not.toHaveBeenCalled();
  });

  it('should navigate to the playlist editor when clicked', () => {
    const button = fixture.nativeElement.querySelectorAll('button')[1];

    button.click();

    expect(routerMock.navigate)
      .toHaveBeenCalledWith(['/modify', 1]);

    expect(routerMock.navigate)
      .toHaveBeenCalledTimes(1);
  });
});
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
    image: 'test-playlist.jpg',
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

    expect(element.querySelector('#main-name').textContent).toContain('Test playlist');

    expect(element.querySelector('img').getAttribute('src')).toBe('test-playlist.jpg');

    expect(element.querySelector('.secondary-text').textContent).toContain('12 tracks');
  });

  it('should display the default image when missing', () => {
    fixture.componentRef.setInput('playlist', {
      ...playlist,
      image: null
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('img').getAttribute('src')).toBe('/image_not_found.png');
  });

  it('should play the playlist when clicked', () => {
    const button = fixture.nativeElement.querySelector('#main-button');

    button.click();

    expect(playerStateMock.playPlaylist).toHaveBeenCalledWith(1);

    expect(playerStateMock.playPlaylist).toHaveBeenCalledTimes(1);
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

    expect(playerStateMock.playPlaylist).not.toHaveBeenCalled();
  });

  it('should navigate to the playlist editor when clicked', () => {
    const button = fixture.nativeElement.querySelectorAll('button')[1];

    button.click();

    expect(routerMock.navigate).toHaveBeenCalledWith(['/modify', 1]);

    expect(routerMock.navigate).toHaveBeenCalledTimes(1);
  });

  it('should display the playlist in selection mode', () => {
    fixture.componentRef.setInput('mode', 2);
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;
    const container = element.querySelector('.container');

    expect(container?.classList.contains('selectable')).toBe(true);
    expect(container?.classList.contains('compact')).toBe(true);
    expect(container?.classList.contains('selected')).toBe(false);

    expect(element.querySelector('#main-name')?.textContent).toContain('Test playlist');

    expect(element.querySelector('.secondary-text')).toBeNull();
    expect(element.querySelectorAll('button').length).toBe(0);
  });

  it('should emit the playlist when clicked in mode 2', () => {
    fixture.componentRef.setInput('mode', 2);
    fixture.detectChanges();

    const playlistSelectedMock = vi.fn();
    component.playlistSelected.subscribe(playlistSelectedMock);

    const container: HTMLElement = fixture.nativeElement.querySelector('.container');

    container.click();

    expect(playlistSelectedMock).toHaveBeenCalledExactlyOnceWith(playlist);

    expect(playerStateMock.playPlaylist).not.toHaveBeenCalled();
    expect(routerMock.navigate).not.toHaveBeenCalled();
  });

  it('should not emit playlistSelected when clicked in mode 1', () => {
    const playlistSelectedMock = vi.fn();
    component.playlistSelected.subscribe(playlistSelectedMock);

    const container: HTMLElement = fixture.nativeElement.querySelector('.container');

    container.click();

    expect(playlistSelectedMock).not.toHaveBeenCalled();
  });

  it('should display the selected state in mode 2', () => {
    fixture.componentRef.setInput('mode', 2);
    fixture.componentRef.setInput('selected', true);
    fixture.detectChanges();

    const container: HTMLElement = fixture.nativeElement.querySelector('.container');

    expect(container.classList.contains('selected')).toBe(true);
    expect(container.classList.contains('selectable')).toBe(true);
    expect(container.classList.contains('compact')).toBe(true);
  });

  it('should update the selected state when the input changes', () => {
    fixture.componentRef.setInput('mode', 2);
    fixture.componentRef.setInput('selected', true);
    fixture.detectChanges();

    const container: HTMLElement = fixture.nativeElement.querySelector('.container');

    expect(container.classList.contains('selected')).toBe(true);

    fixture.componentRef.setInput('selected', false);
    fixture.detectChanges();

    expect(container.classList.contains('selected')).toBe(false);
  });

  it('should hide the edit button for admin playlists', () => {
    fixture.componentRef.setInput('adminPlaylist', true);
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;
    const buttons = element.querySelectorAll('button');

    expect(buttons.length).toBe(1);
    expect(element.querySelector('#main-button')).not.toBeNull();
    expect(element.textContent).not.toContain('edit');
  });

  it('should allow playback but not editing for admin playlists', () => {
    fixture.componentRef.setInput('adminPlaylist', true);
    fixture.detectChanges();

    const button: HTMLButtonElement = fixture.nativeElement.querySelector('#main-button');

    button.click();

    expect(playerStateMock.playPlaylist).toHaveBeenCalledExactlyOnceWith(playlist.id);

    expect(routerMock.navigate).not.toHaveBeenCalled();
  });
});
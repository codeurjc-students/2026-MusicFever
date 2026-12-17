
import { Component, input, output } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { PlaylistSelector } from '../../../app/components/playlist-selector/playlist-selector';
import { PlaylistCard } from '../../../app/components/cards/playlist-card/playlist-card';

import { Playlist } from '../../../app/model/playlist.model';
import { PlaylistService } from '../../../app/services/playlist.services';

// Child component stub
@Component({
  selector: 'app-playlist-card',
  standalone: true,
  template: `
    <button (click)="playlistSelected.emit(playlist())">
      {{ playlist().name }}
    </button>
  `
})
class PlaylistCardStub {
  playlist = input.required<Playlist>();
  selected = input<boolean>(false);
  mode = input<number>(1);
  playlistSelected = output<Playlist>();
  adminPlaylist = input<boolean>(false);
}

describe('PlaylistSelector', () => {
  let fixture: ComponentFixture<PlaylistSelector>;
  let component: PlaylistSelector;

  // Test playlist
  const playlist: Playlist = {
    id: 1,
    name: 'Test playlist',
    description: 'Test description',
    creationDate: '2026-01-01',
    size: 12,
    image:'test-playlist.jpg',
    tracks: []
  };

  // Test global playlist
  const globalPlaylist: Playlist = {
    ...playlist,
    id: 2,
    name: 'Global test playlist'
  };

  // RouterMock
  const routerMock = {
    navigate: vi.fn()
  };

  // PlaylistServiceMock
  const playlistServiceMock = {
    getUserPlaylists: vi.fn(),
    getGlobalPlaylists: vi.fn()
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    playlistServiceMock.getUserPlaylists.mockReturnValue(of({
      content: [playlist],
      totalElements: 1,
      totalPages: 1,
      number: 0,
      size: 10
    }));

    playlistServiceMock.getGlobalPlaylists.mockReturnValue(of({
      content: [globalPlaylist],
      totalElements: 1,
      totalPages: 1,
      number: 0,
      size: 10
    }));

    await TestBed.configureTestingModule({
      imports: [PlaylistSelector],
      providers: [
        provideNoopAnimations(),
        {
          provide: Router,
          useValue: routerMock
        },
        {
          provide: PlaylistService,
          useValue: playlistServiceMock
        }
      ]
    })
    .overrideComponent(PlaylistSelector, {
      remove: {
        imports: [PlaylistCard]
      },
      add: {
        imports: [PlaylistCardStub]
      }
    })
    .compileComponents();

    fixture = TestBed.createComponent(PlaylistSelector);
    component = fixture.componentInstance;

    fixture.componentRef.setInput('mode', 1);
    fixture.detectChanges();
  });

  it('should initialize with personal playlists', () => {
    expect(component.selectedTab).toBe('personal');
    expect(playlistServiceMock.getUserPlaylists).toHaveBeenCalledWith(0, 10);
    expect(playlistServiceMock.getUserPlaylists).toHaveBeenCalledTimes(1);
    expect(playlistServiceMock.getGlobalPlaylists).not.toHaveBeenCalled();
    expect(component.personalPlaylists()).toEqual([playlist]);
    expect(component.personalTotalElements).toBe(1);
  });

  it('should display the personal playlists', () => {
    const element = fixture.nativeElement;

    expect(element.querySelector('app-playlist-card').textContent).toContain('Test playlist');
    expect(element.querySelector('mat-paginator')).not.toBeNull();
    expect(element.querySelector('.empty-display')).toBeNull();
  });

  it('should display the empty message when no personal playlists exist', () => {
    component.personalPlaylists.set([]);
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(element.textContent).toContain("You haven't created any playlists yet");
    expect(element.querySelector('app-playlist-card')).toBeNull();
    expect(element.querySelector('mat-paginator')).toBeNull();
  });

  it('should display the create playlist button in mode 1', () => {
    const element = fixture.nativeElement;

    expect(element.querySelector('.container').classList.contains('compact')).toBe(false);
    expect(element.querySelector('.purple-btn').textContent).toContain('Create Playlist');
  });

  it('should navigate to playlist creation when clicked', () => {
    const button = fixture.nativeElement.querySelector('.purple-btn');

    button.click();

    expect(routerMock.navigate).toHaveBeenCalledWith(['/create-playlist']);
    expect(routerMock.navigate).toHaveBeenCalledTimes(1);
  });

  it('should display pagination controls in mode 1', () => {
    const paginator = fixture.debugElement.query(
      By.css('mat-paginator')
    );

    expect(paginator).not.toBeNull();
    expect(paginator.componentInstance.hidePageSize).toBe(false);
    expect(paginator.componentInstance.showFirstLastButtons).toBe(true);
  });

  it('should use the compact layout in mode 2', () => {
    fixture.componentRef.setInput('mode', 2);
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(element.querySelector('.container').classList.contains('compact')).toBe(true);
    expect(element.querySelector('.purple-btn')).toBeNull();
    expect(element.querySelector('app-playlist-card')).not.toBeNull();
  });

  it('should hide page size controls in mode 2', () => {
    fixture.componentRef.setInput('mode', 2);
    fixture.detectChanges();

    const paginator = fixture.debugElement.query(By.css('mat-paginator'));
    expect(paginator.componentInstance.hidePageSize).toBe(true);
    expect(paginator.componentInstance.showFirstLastButtons).toBe(false);
  });

  it('should pass mode 2 to playlist cards', () => {
    fixture.componentRef.setInput('mode', 2);
    fixture.detectChanges();

    const card = fixture.debugElement.query(By.directive(PlaylistCardStub)).componentInstance as PlaylistCardStub;

    expect(card.mode()).toBe(2);
    expect(card.playlist()).toEqual(playlist);
  });

  it('should load global playlists when the global tab is clicked', () => {
    const tabs = fixture.nativeElement.querySelectorAll('a[mat-tab-link]');

    tabs[0].click();
    fixture.detectChanges();

    expect(component.selectedTab).toBe('global');
    expect(playlistServiceMock.getGlobalPlaylists).toHaveBeenCalledWith(0, 10);
    expect(playlistServiceMock.getGlobalPlaylists).toHaveBeenCalledTimes(1);
    expect(component.globalPlaylists()).toEqual([globalPlaylist]);
    expect(fixture.nativeElement.querySelector('app-playlist-card').textContent).toContain('Global test playlist');
  });

  it('should display the empty message when no global playlists exist', () => {
    component.onTabChange('global');
    component.globalPlaylists.set([]);
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(element.textContent).toContain('No playlists available');
    expect(element.querySelector('app-playlist-card')).toBeNull();
    expect(element.querySelector('mat-paginator')).toBeNull();
  });

  it('should load personal playlists when returning to the personal tab', () => {
    component.onTabChange('global');
    component.onTabChange('personal');
    fixture.detectChanges();

    expect(component.selectedTab).toBe('personal');
    expect(playlistServiceMock.getUserPlaylists).toHaveBeenCalledTimes(2);
    expect(playlistServiceMock.getUserPlaylists).toHaveBeenLastCalledWith(0, 10);
    expect(fixture.nativeElement.querySelector('app-playlist-card').textContent).toContain('Test playlist');
  });

  it('should not reload playlists when selecting the current tab', () => {
    component.onTabChange('personal');

    expect(playlistServiceMock.getUserPlaylists).toHaveBeenCalledTimes(1);
    expect(playlistServiceMock.getGlobalPlaylists).not.toHaveBeenCalled();

    component.onTabChange('global');
    component.onTabChange('global');

    expect(playlistServiceMock.getGlobalPlaylists).toHaveBeenCalledTimes(1);
  });

  it('should update pagination when browsing personal playlists', () => {
    playlistServiceMock.getUserPlaylists.mockReturnValue(of({
      content: [playlist],
      totalElements: 25,
      totalPages: 3,
      number: 1,
      size: 10
    }));

    component.onPersonalPageChange({
      pageIndex: 1,
      pageSize: 10,
      length: 25
    });
    fixture.detectChanges();

    expect(playlistServiceMock.getUserPlaylists).toHaveBeenCalledWith(1, 10);
    expect(component.personalPageIndex).toBe(1);
    expect(component.personalTotalElements).toBe(25);
    expect(component.personalPlaylists()).toEqual([playlist]);
  });

  it('should update pagination when browsing global playlists', () => {
    component.onTabChange('global');

    playlistServiceMock.getGlobalPlaylists.mockReturnValue(of({
      content: [globalPlaylist],
      totalElements: 25,
      totalPages: 3,
      number: 1,
      size: 10
    }));

    component.onGlobalPageChange({
      pageIndex: 1,
      pageSize: 10,
      length: 25
    });
    fixture.detectChanges();

    expect(playlistServiceMock.getGlobalPlaylists).toHaveBeenCalledWith(1, 10);
    expect(component.globalPageIndex).toBe(1);
    expect(component.globalTotalElements).toBe(25);
    expect(component.globalPlaylists()).toEqual([globalPlaylist]);
  });

  it('should update the page size when pagination changes', () => {
    component.onPersonalPageChange({
      pageIndex: 0,
      pageSize: 20,
      length: 25
    });

    expect(component.personalPageSize).toBe(20);
    expect(playlistServiceMock.getUserPlaylists).toHaveBeenCalledWith(0, 20);
  });

  it('should emit the selected playlist when its card is clicked', () => {
    const playlistSelectedMock = vi.fn();
    component.playlistSelected.subscribe(playlistSelectedMock);

    const button = fixture.nativeElement.querySelector('app-playlist-card button');

    button.click();
    fixture.detectChanges();

    expect(component.selectedPlaylist()).toEqual(playlist);
    expect(playlistSelectedMock).toHaveBeenCalledWith(playlist);
    expect(playlistSelectedMock).toHaveBeenCalledTimes(1);
  });

  it('should mark the selected playlist card', () => {
    component.selectPlaylist(playlist);
    fixture.detectChanges();

    const card = fixture.debugElement.query(By.directive(PlaylistCardStub)).componentInstance as PlaylistCardStub;

    expect(card.selected()).toBe(true);
  });

  it('should update the selected playlist when another is chosen', () => {
    const secondPlaylist: Playlist = {
      ...playlist,
      id: 3,
      name: 'Second test playlist'
    };

    component.personalPlaylists.set([playlist, secondPlaylist]);
    fixture.detectChanges();

    const playlistSelectedMock = vi.fn();
    component.playlistSelected.subscribe(playlistSelectedMock);

    const buttons = fixture.nativeElement.querySelectorAll('app-playlist-card button');

    buttons[0].click();
    fixture.detectChanges();

    buttons[1].click();
    fixture.detectChanges();

    expect(component.selectedPlaylist()).toEqual(secondPlaylist);

    expect(playlistSelectedMock).toHaveBeenLastCalledWith(secondPlaylist);

    expect(playlistSelectedMock).toHaveBeenCalledTimes(2);

    const cards = fixture.debugElement.queryAll(By.directive(PlaylistCardStub));

    expect(cards[0].componentInstance.selected()).toBe(false);

    expect(cards[1].componentInstance.selected()).toBe(true);
  });

  it('should handle an error when loading personal playlists', () => {
    const error = new Error('Playlist error');
    const consoleErrorMock = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      playlistServiceMock.getUserPlaylists.mockReturnValue(
        throwError(() => error)
      );

      component.getPersonalPlaylists();

      expect(consoleErrorMock).toHaveBeenCalledWith(error);
      expect(component.personalPlaylists()).toEqual([playlist]);

    } finally {
      consoleErrorMock.mockRestore();
    }
  });

  it('should mark global playlists as admin playlists', () => {
    component.onTabChange('global');
    fixture.detectChanges();

    const card = fixture.debugElement.query(By.directive(PlaylistCardStub)).componentInstance as PlaylistCardStub;

    expect(card.playlist()).toEqual(globalPlaylist);
    expect(card.adminPlaylist()).toBe(true);
  });

  it('should not mark personal playlists as admin playlists', () => {
    const card = fixture.debugElement.query(By.directive(PlaylistCardStub)).componentInstance as PlaylistCardStub;

    expect(card.playlist()).toEqual(playlist);
    expect(card.adminPlaylist()).toBe(false);
  });

  it('should preserve adminPlaylist when switching tabs', async () => {
    component.onTabChange('global');
    fixture.detectChanges();
    await fixture.whenStable();

    let card = fixture.debugElement.query(
      By.directive(PlaylistCardStub)
    ).componentInstance as PlaylistCardStub;

    expect(card.adminPlaylist()).toBe(true);

    component.onTabChange('personal');
    await fixture.whenStable();
    fixture.detectChanges();

    card = fixture.debugElement.query(
      By.directive(PlaylistCardStub)
    ).componentInstance as PlaylistCardStub;

    expect(card.adminPlaylist()).toBe(false);
  });
});
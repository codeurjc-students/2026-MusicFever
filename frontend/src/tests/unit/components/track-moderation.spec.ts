import { Component, input, output } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import {  MatButtonToggle, MatButtonToggleGroup } from '@angular/material/button-toggle';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';

import { TrackModeration } from '../../../app/components/track-moderation/track-moderation';
import { SearchBar } from '../../../app/components/search-bar/search-bar';
import { TrackCard } from '../../../app/components/cards/track-card/track-card';

import { AdminService } from '../../../app/services/admin.services';
import { ModerationTrack, Track } from '../../../app/model/track.model';

// Child component stubs

@Component({
  selector: 'app-search-bar',
  standalone: true,
  template: ''
})
class SearchBarStub {
  navigateOnSearch = input<boolean>(true);
  searchQuery = output<string>();
}

@Component({
  selector: 'app-track-card',
  standalone: true,
  template: `
    <button class="track-action"
            [disabled]="updating()"
            (click)="addTrack.emit(asTrack)">
      Change status
    </button>
  `
})
class TrackCardStub {
  track = input.required<ModerationTrack>();
  mode = input<number>(1);
  blocked = input<boolean>(false);
  updating = input<boolean>(false);

  addTrack = output<Track>();

  get asTrack(): Track {
    return this.track() as unknown as Track;
  }
}

describe('TrackModeration', () => {
  let fixture: ComponentFixture<TrackModeration>;
  let component: TrackModeration;

  // Test tracks
  // Only the fields used by TrackModeration are needed.

  const availableTrack = {
    id: 1,
    blocked: false
  } as ModerationTrack;

  const blockedTrack = {
    id: 2,
    blocked: true
  } as ModerationTrack;

  // AdminServiceMock

  const adminServiceMock = {
    getModerationTracks: vi.fn(),
    changeTrackStatus: vi.fn()
  };

  const getCards = () =>
    fixture.debugElement.queryAll(
      By.directive(TrackCardStub)
    );

  const getSearchBar = (): SearchBarStub =>
    fixture.debugElement.query(
      By.directive(SearchBarStub)
    ).componentInstance as SearchBarStub;

  const getPaginator = () =>
    fixture.debugElement.query(
      By.css('mat-paginator')
    );

  const setTracks = (
    tracks: ModerationTrack[],
    totalElements = tracks.length
  ): void => {
    adminServiceMock.getModerationTracks.mockReturnValue(
      of({
        content: tracks,
        totalElements
      })
    );

    component.loadTracks();
    fixture.detectChanges();
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    adminServiceMock.getModerationTracks.mockReturnValue(
      of({
        content: [availableTrack, blockedTrack],
        totalElements: 2
      })
    );

    adminServiceMock.changeTrackStatus.mockReturnValue(
      of(undefined)
    );

    await TestBed.configureTestingModule({
      imports: [TrackModeration],
      providers: [
        provideNoopAnimations(),
        {
          provide: AdminService,
          useValue: adminServiceMock
        }
      ]
    })
    .overrideComponent(TrackModeration, {
      remove: {
        imports: [SearchBar, TrackCard]
      },
      add: {
        imports: [SearchBarStub, TrackCardStub]
      }
    })
    .compileComponents();

    fixture = TestBed.createComponent(TrackModeration);
    component = fixture.componentInstance;

    fixture.detectChanges();
  });

  // Initialization

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize the moderation state', () => {
    expect(component.searchQuery()).toBe('');
    expect(component.trackFilter()).toBe('ALL');

    expect(component.pageIndex()).toBe(0);
    expect(component.pageSize()).toBe(10);

    expect(component.loading()).toBe(false);
    expect(component.error()).toBe(false);
    expect(component.updating()).toBe(false);
    expect(component.actionError()).toBe(false);
  });

  it('should load tracks on initialization', () => {
    expect(adminServiceMock.getModerationTracks)
      .toHaveBeenCalledExactlyOnceWith(
        '',
        'ALL',
        0,
        10
      );

    expect(component.tracks())
      .toEqual([availableTrack, blockedTrack]);

    expect(component.totalElements()).toBe(2);
  });

  it('should display the moderation heading', () => {
    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelector('.section-header h4')?.textContent)
      .toContain('Track Moderation');
  });

  it('should configure the search bar without navigation', () => {
    expect(getSearchBar().navigateOnSearch()).toBe(false);
  });

  it('should display the three track filters', () => {
    const toggles = fixture.nativeElement.querySelectorAll(
      'mat-button-toggle'
    );

    expect(toggles.length).toBe(3);

    expect(toggles[0].textContent).toContain('All');
    expect(toggles[1].textContent).toContain('Available');
    expect(toggles[2].textContent).toContain('Blocked');
  });

  // Track display

  it('should display the loaded tracks', () => {
    const cards = getCards();

    expect(cards.length).toBe(2);

    expect(cards[0].componentInstance.track())
      .toEqual(availableTrack);

    expect(cards[1].componentInstance.track())
      .toEqual(blockedTrack);
  });

  it('should pass moderation mode to every track card', () => {
    const cards = getCards();

    expect(cards.length).toBe(2);

    cards.forEach(card => {
      expect(card.componentInstance.mode()).toBe(7);
    });
  });

  it('should pass the correct blocked state to each track', () => {
    const cards = getCards();

    expect(cards[0].componentInstance.blocked()).toBe(false);
    expect(cards[1].componentInstance.blocked()).toBe(true);
  });

  it('should update the displayed tracks after reloading', () => {
    setTracks([blockedTrack]);

    const cards = getCards();

    expect(cards.length).toBe(1);

    expect(cards[0].componentInstance.track())
      .toEqual(blockedTrack);

    expect(component.totalElements()).toBe(1);
  });

  it('should display the empty state when no tracks exist', () => {
    setTracks([]);

    const element: HTMLElement = fixture.nativeElement;

    expect(getCards().length).toBe(0);

    expect(element.querySelector('.empty-state')?.textContent)
      .toContain('No tracks found');
  });

  // Loading

  it('should display a loading indicator while fetching tracks', () => {
    const response = new Subject<{
      content: ModerationTrack[];
      totalElements: number;
    }>();

    adminServiceMock.getModerationTracks.mockReturnValue(
      response.asObservable()
    );

    component.loadTracks();
    fixture.detectChanges();

    expect(component.loading()).toBe(true);

    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelector('mat-spinner')).not.toBeNull();

    expect(element.querySelector('.empty-state')?.textContent)
      .toContain('Loading tracks...');

    expect(getCards().length).toBe(0);

    response.next({
      content: [availableTrack],
      totalElements: 1
    });

    response.complete();
    fixture.detectChanges();

    expect(component.loading()).toBe(false);
    expect(component.tracks()).toEqual([availableTrack]);

    expect(element.querySelector('mat-spinner')).toBeNull();
    expect(getCards().length).toBe(1);
  });

  it('should display an error when loading tracks fails', () => {
    const error = new Error('Loading error');

    const consoleErrorMock = vi.spyOn(console, 'error')
      .mockImplementation(() => {});

    try {
      adminServiceMock.getModerationTracks.mockReturnValue(
        throwError(() => error)
      );

      component.loadTracks();
      fixture.detectChanges();

      expect(consoleErrorMock).toHaveBeenCalledWith(error);

      expect(component.error()).toBe(true);
      expect(component.loading()).toBe(false);
      expect(component.tracks()).toEqual([]);
      expect(component.totalElements()).toBe(0);

      expect(fixture.nativeElement.querySelector('.empty-state')?.textContent)
        .toContain('Unable to load tracks');

      expect(getCards().length).toBe(0);
    } finally {
      consoleErrorMock.mockRestore();
    }
  });

  it('should clear the previous loading error when retrying', () => {
    component.error.set(true);

    component.loadTracks();
    fixture.detectChanges();

    expect(component.error()).toBe(false);

    expect(component.tracks())
      .toEqual([availableTrack, blockedTrack]);
  });

  it('should cancel the previous request when loading again', () => {
    const firstResponse = new Subject<{
      content: ModerationTrack[];
      totalElements: number;
    }>();

    const secondResponse = new Subject<{
      content: ModerationTrack[];
      totalElements: number;
    }>();

    adminServiceMock.getModerationTracks
      .mockReturnValueOnce(firstResponse.asObservable())
      .mockReturnValueOnce(secondResponse.asObservable());

    component.loadTracks();

    expect(firstResponse.observed).toBe(true);

    component.loadTracks();

    expect(firstResponse.observed).toBe(false);
    expect(secondResponse.observed).toBe(true);

    secondResponse.next({
      content: [blockedTrack],
      totalElements: 1
    });

    secondResponse.complete();

    expect(component.tracks()).toEqual([blockedTrack]);
    expect(component.loading()).toBe(false);
  });

  // Search

  it('should search tracks using the entered query', () => {
    component.search('Blinding Lights');

    expect(component.searchQuery())
      .toBe('Blinding Lights');

    expect(adminServiceMock.getModerationTracks)
      .toHaveBeenLastCalledWith(
        'Blinding Lights',
        'ALL',
        0,
        10
      );
  });

  it('should reset pagination when searching', () => {
    component.pageIndex.set(3);

    component.search('Test track');

    expect(component.pageIndex()).toBe(0);

    expect(adminServiceMock.getModerationTracks)
      .toHaveBeenLastCalledWith(
        'Test track',
        'ALL',
        0,
        10
      );
  });

  it('should search when SearchBar emits searchQuery', () => {
    getSearchBar().searchQuery.emit('Test song');

    expect(component.searchQuery()).toBe('Test song');

    expect(adminServiceMock.getModerationTracks)
      .toHaveBeenLastCalledWith(
        'Test song',
        'ALL',
        0,
        10
      );
  });

  it('should reload all tracks when the search is cleared', () => {
    component.search('Test song');
    component.search('');

    expect(component.searchQuery()).toBe('');

    expect(adminServiceMock.getModerationTracks)
      .toHaveBeenLastCalledWith(
        '',
        'ALL',
        0,
        10
      );
  });

  // Filters

  it('should filter available tracks', () => {
    component.changeFilter('AVAILABLE');

    expect(component.trackFilter()).toBe('AVAILABLE');

    expect(adminServiceMock.getModerationTracks)
      .toHaveBeenLastCalledWith(
        '',
        'AVAILABLE',
        0,
        10
      );
  });

  it('should filter blocked tracks', () => {
    component.changeFilter('BLOCKED');

    expect(component.trackFilter()).toBe('BLOCKED');

    expect(adminServiceMock.getModerationTracks)
      .toHaveBeenLastCalledWith(
        '',
        'BLOCKED',
        0,
        10
      );
  });

  it('should restore all tracks when selecting ALL', () => {
    component.changeFilter('BLOCKED');
    component.changeFilter('ALL');

    expect(component.trackFilter()).toBe('ALL');

    expect(adminServiceMock.getModerationTracks)
      .toHaveBeenLastCalledWith(
        '',
        'ALL',
        0,
        10
      );
  });

  it('should reset pagination when the filter changes', () => {
    component.pageIndex.set(2);

    component.changeFilter('AVAILABLE');

    expect(component.pageIndex()).toBe(0);
  });

  it('should preserve the search query when changing filters', () => {
    component.search('Test song');
    component.changeFilter('BLOCKED');

    expect(adminServiceMock.getModerationTracks)
      .toHaveBeenLastCalledWith(
        'Test song',
        'BLOCKED',
        0,
        10
      );
  });

  it('should change the filter from the toggle group', () => {
    const toggleGroup = fixture.debugElement.query(By.css('mat-button-toggle-group'));

    toggleGroup.triggerEventHandler('change', {
      value: 'BLOCKED'
    });

    expect(component.trackFilter()).toBe('BLOCKED');

    expect(adminServiceMock.getModerationTracks).toHaveBeenCalledWith('', 'BLOCKED', 0, 10);
  });

  // Pagination

  it('should configure the paginator', () => {
    const paginator = getPaginator().componentInstance;

    expect(paginator.length).toBe(2);
    expect(paginator.pageIndex).toBe(0);
    expect(paginator.pageSize).toBe(10);

    expect(paginator.pageSizeOptions)
      .toEqual([5, 10, 20, 50]);

    expect(paginator.showFirstLastButtons).toBe(true);
  });

  it('should load the selected page', () => {
    adminServiceMock.getModerationTracks.mockReturnValue(
      of({
        content: [availableTrack, blockedTrack],
        totalElements: 50
      })
    );
    component.onPageChange({
      pageIndex: 2,
      pageSize: 10,
      length: 50
    });

    expect(component.pageIndex()).toBe(2);

    expect(adminServiceMock.getModerationTracks)
      .toHaveBeenLastCalledWith(
        '',
        'ALL',
        2,
        10
      );
  });

  it('should update the page size', () => {
    component.onPageChange({
      pageIndex: 0,
      pageSize: 20,
      length: 50
    });

    expect(component.pageSize()).toBe(20);

    expect(adminServiceMock.getModerationTracks)
      .toHaveBeenLastCalledWith(
        '',
        'ALL',
        0,
        20
      );
  });

  it('should load tracks when the paginator emits an event', () => {
    adminServiceMock.getModerationTracks.mockReturnValue(
      of({
        content: [availableTrack, blockedTrack],
        totalElements: 50
      })
    );
    getPaginator().componentInstance.page.emit({
      pageIndex: 1,
      pageSize: 5,
      length: 25
    });

    expect(component.pageIndex()).toBe(1);
    expect(component.pageSize()).toBe(5);

    expect(adminServiceMock.getModerationTracks)
      .toHaveBeenLastCalledWith(
        '',
        'ALL',
        1,
        5
      );
  });

  it('should return to the last valid page when the current page is out of range', async () => {
    component.pageSize.set(5);
    component.pageIndex.set(3);

    adminServiceMock.getModerationTracks.mockReturnValue(
      of({
        content: [],
        totalElements: 6
      })
    );

    component.loadTracks();

    expect(component.pageIndex()).toBe(1);

    await Promise.resolve();

    expect(adminServiceMock.getModerationTracks)
      .toHaveBeenLastCalledWith(
        '',
        'ALL',
        1,
        5
      );
  });

  // Track moderation

  it('should block an available track', () => {
    component.changeTrackStatus(availableTrack as Track);

    expect(adminServiceMock.changeTrackStatus)
      .toHaveBeenCalledExactlyOnceWith(1, true);
  });

  it('should unblock a blocked track', () => {
    component.changeTrackStatus(blockedTrack as Track);

    expect(adminServiceMock.changeTrackStatus)
      .toHaveBeenCalledExactlyOnceWith(2, false);
  });

  it('should handle moderation events emitted by TrackCard', () => {
    const cards = getCards();

    cards[0].componentInstance.addTrack.emit(
      availableTrack as Track
    );

    expect(adminServiceMock.changeTrackStatus)
      .toHaveBeenCalledExactlyOnceWith(1, true);
  });

  it('should reload tracks after changing their status', () => {
    component.changeTrackStatus(availableTrack as Track);

    expect(adminServiceMock.getModerationTracks)
      .toHaveBeenCalledTimes(2);
  });

  it('should emit statusChanged after a successful update', () => {
    const statusChangedMock = vi.fn();

    component.statusChanged.subscribe(statusChangedMock);

    component.changeTrackStatus(availableTrack as Track);

    expect(statusChangedMock).toHaveBeenCalledTimes(1);
  });

  it('should keep updating true until the request completes', () => {
    const response = new Subject<void>();

    adminServiceMock.changeTrackStatus.mockReturnValue(
      response.asObservable()
    );

    component.changeTrackStatus(availableTrack as Track);
    fixture.detectChanges();

    expect(component.updating()).toBe(true);

    getCards().forEach(card => {
      expect(card.componentInstance.updating()).toBe(true);
    });

    response.next();
    response.complete();

    fixture.detectChanges();

    expect(component.updating()).toBe(false);
  });

  it('should prevent multiple simultaneous status changes', () => {
    const response = new Subject<void>();

    adminServiceMock.changeTrackStatus.mockReturnValue(
      response.asObservable()
    );

    component.changeTrackStatus(availableTrack as Track);
    component.changeTrackStatus(blockedTrack as Track);

    expect(adminServiceMock.changeTrackStatus)
      .toHaveBeenCalledTimes(1);

    response.next();
    response.complete();
  });

  it('should ignore a track that is not in the current results', () => {
    const unknownTrack = {
      id: 999,
      blocked: false
    } as unknown as Track;

    component.changeTrackStatus(unknownTrack);

    expect(adminServiceMock.changeTrackStatus)
      .not.toHaveBeenCalled();

    expect(component.updating()).toBe(false);
  });

  it('should use the current blocked state instead of the emitted track state', () => {
    const staleTrack = {
      id: 2,
      blocked: false
    } as unknown as Track;

    component.changeTrackStatus(staleTrack);

    expect(adminServiceMock.changeTrackStatus)
      .toHaveBeenCalledExactlyOnceWith(2, false);
  });

  it('should display an error when changing track status fails', () => {
    const error = new Error('Moderation error');

    const consoleErrorMock = vi.spyOn(console, 'error')
      .mockImplementation(() => {});

    try {
      adminServiceMock.changeTrackStatus.mockReturnValue(
        throwError(() => error)
      );

      const statusChangedMock = vi.fn();
      component.statusChanged.subscribe(statusChangedMock);

      component.changeTrackStatus(availableTrack as Track);
      fixture.detectChanges();

      expect(consoleErrorMock).toHaveBeenCalledWith(error);

      expect(component.actionError()).toBe(true);
      expect(component.updating()).toBe(false);

      expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
        .toContain('Unable to change track status');

      expect(statusChangedMock).not.toHaveBeenCalled();

      expect(adminServiceMock.getModerationTracks)
        .toHaveBeenCalledTimes(1);
    } finally {
      consoleErrorMock.mockRestore();
    }
  });

  it('should clear the previous action error when retrying', () => {
    component.actionError.set(true);

    component.changeTrackStatus(availableTrack as Track);

    expect(component.actionError()).toBe(false);
  });

  it('should not emit statusChanged when the track is unknown', () => {
    const statusChangedMock = vi.fn();
    component.statusChanged.subscribe(statusChangedMock);

    component.changeTrackStatus({
      id: 999
    } as Track);

    expect(statusChangedMock).not.toHaveBeenCalled();
  });

  // Cleanup

  it('should unsubscribe from pending track requests when destroyed', () => {
    const response = new Subject<{
      content: ModerationTrack[];
      totalElements: number;
    }>();

    adminServiceMock.getModerationTracks.mockReturnValue(
      response.asObservable()
    );

    component.loadTracks();

    expect(response.observed).toBe(true);

    fixture.destroy();

    expect(response.observed).toBe(false);
  });

  it('should unsubscribe from pending moderation requests when destroyed', () => {
    const response = new Subject<void>();

    adminServiceMock.changeTrackStatus.mockReturnValue(
      response.asObservable()
    );

    component.changeTrackStatus(availableTrack as Track);

    expect(response.observed).toBe(true);

    fixture.destroy();

    expect(response.observed).toBe(false);
  });
});
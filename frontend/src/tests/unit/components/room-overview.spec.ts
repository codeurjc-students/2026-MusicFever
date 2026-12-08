import { Component, input } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { MatTabGroup } from '@angular/material/tabs';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { RoomOverview } from '../../../app/components/room-overview/room-overview';
import { ParticipantCard } from '../../../app/components/cards/participant-card/participant-card';
import { TrackCard } from '../../../app/components/cards/track-card/track-card';

import { Room, RoomUser, RoomTrack } from '../../../app/model/room.model';
import { Track } from '../../../app/model/track.model';
import { RoomService } from '../../../app/services/room.services';

// Child component stubs
@Component({
  selector: 'app-participant-card',
  standalone: true,
  template: '<p>{{ participant().username }}</p>'
})
class ParticipantCardStub {
  participant = input.required<RoomUser>();
}

@Component({
  selector: 'app-track-card',
  standalone: true,
  template: '<p>{{ track().name }}</p>'
})
class TrackCardStub {
  track = input.required<Track>();
  roomTrack = input<RoomTrack | null>(null);
  mode = input<number>(1);
}

describe('RoomOverview', () => {
  let fixture: ComponentFixture<RoomOverview>;
  let component: RoomOverview;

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

  // Test room
  const room: Room = {
    id: 1,
    code: 'ABC123',
    hostName: 'Test host',
    createdAt: '2026-01-01',
    role: 'HOST',
    numberOfParticipants: 3,
    defaultPlaylist: {
      id: 1,
      name: 'Test playlist',
      description: 'Test description',
      creationDate: '2026-01-01',
      size: 0,
      image: {
        width: 200,
        height: 200,
        url: 'test-playlist.jpg'
      },
      tracks: []
    }
  };

  // Test participant
  const participant: RoomUser = {
    id: 1,
    username: 'Test participant',
    userType: 'REGISTERED',
    joinedAt: '2026-01-01T10:30:00',
    leftAt: null
  };

  // Test room track
  const roomTrack: RoomTrack = {
    id: 1,
    track,
    user: participant,
    addedAt: '2026-01-01T10:30:00',
    playedAt: '2026-01-01T10:45:00',
    state: 'PLAYED'
  };

  // RoomServiceMock
  const roomServiceMock = {
    getParticipants: vi.fn(),
    getPlayedSongs: vi.fn(),
    getMyAddedSongs: vi.fn()
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    roomServiceMock.getParticipants.mockReturnValue(of({
      content: [participant],
      totalElements: 3,
      totalPages: 1,
      number: 0,
      size: 5
    }));

    roomServiceMock.getPlayedSongs.mockReturnValue(of([roomTrack]));
    roomServiceMock.getMyAddedSongs.mockReturnValue(of([roomTrack]));

    await TestBed.configureTestingModule({
      imports: [RoomOverview],
      providers: [
        provideNoopAnimations(),
        {
          provide: RoomService,
          useValue: roomServiceMock
        }
      ]
    })
    .overrideComponent(RoomOverview, {
      remove: {
        imports: [ParticipantCard, TrackCard]
      },
      add: {
        imports: [ParticipantCardStub, TrackCardStub]
      }
    })
    .compileComponents();

    fixture = TestBed.createComponent(RoomOverview);
    component = fixture.componentInstance;

    fixture.componentRef.setInput('room', room);
    fixture.detectChanges();
  });

  // General display

  it('should display the room information', () => {
    const element = fixture.nativeElement;

    expect(element.querySelector('h4').textContent)
      .toContain('Overview');

    expect(element.querySelector('.room-cover').getAttribute('src'))
      .toBe('/image_not_found.png');

    expect(element.querySelector('.overview-details').textContent)
      .toContain('ABC123');

    expect(element.querySelector('.overview-details').textContent)
      .toContain('2026-01-01');

    expect(element.querySelector('.overview-details').textContent)
      .toContain('Test host');

    expect(element.querySelector('.back-btn').textContent)
      .toContain('Back to my rooms');
  });

  it('should display the participant count', () => {
    component.participantCount.set(3);
    fixture.detectChanges();

    const details = fixture.nativeElement.querySelectorAll(
      '.overview-details dl'
    );

    expect(details[3].textContent)
      .toContain('Participants');

    expect(details[3].querySelector('dd').textContent)
      .toContain('3');
  });

  it('should initialize the room information', () => {
    expect(roomServiceMock.getParticipants)
      .toHaveBeenCalledWith(1, 0, 5);

    expect(roomServiceMock.getMyAddedSongs)
      .toHaveBeenCalledWith(1);

    expect(roomServiceMock.getPlayedSongs)
      .toHaveBeenCalledWith(1);

    expect(roomServiceMock.getParticipants)
      .toHaveBeenCalledTimes(1);

    expect(component.participants())
      .toEqual([participant]);

    expect(component.mySongs())
      .toEqual([roomTrack]);

    expect(component.playedSongs())
      .toEqual([roomTrack]);
  });

  it('should emit the back event when clicked', () => {
    const backMock = vi.fn();
    component.back.subscribe(backMock);

    const button = fixture.nativeElement.querySelector('.back-btn');

    button.click();

    expect(backMock)
      .toHaveBeenCalledTimes(1);
  });

  // Room roles

  it('should display all tabs for the host', () => {
    const tabGroup = fixture.debugElement.query(
      By.directive(MatTabGroup)
    ).componentInstance as MatTabGroup;

    const labels = tabGroup._tabs.toArray().map(tab => tab.textLabel);

    expect(labels)
      .toEqual([
        'Participants',
        'Played Songs',
        'Your Songs',
        'Stats'
      ]);
  });

  it('should display only participants and personal songs for a participant', () => {
    fixture.componentRef.setInput('room', {
      ...room,
      role: 'PARTICIPANT'
    });
    fixture.detectChanges();

    const tabGroup = fixture.debugElement.query(
      By.directive(MatTabGroup)
    ).componentInstance as MatTabGroup;

    const labels = tabGroup._tabs.toArray().map(tab => tab.textLabel);

    expect(labels)
      .toEqual([
        'Participants',
        'Your Songs'
      ]);
  });

  it('should not load played songs for a participant', () => {
    fixture.componentRef.setInput('room', {
      ...room,
      role: 'PARTICIPANT'
    });

    vi.clearAllMocks();

    component.ngOnInit();

    expect(roomServiceMock.getParticipants)
      .toHaveBeenCalledWith(1, 0, 5);

    expect(roomServiceMock.getMyAddedSongs)
      .toHaveBeenCalledWith(1);

    expect(roomServiceMock.getPlayedSongs)
      .not.toHaveBeenCalled();
  });

  // Participants

  it('should display the participants', () => {
    const element = fixture.nativeElement;

    expect(element.querySelector('app-participant-card').textContent)
      .toContain('Test participant');

    expect(component.participants())
      .toEqual([participant]);

    expect(component.participantsTotal())
      .toBe(3);
  });

  it('should display a message when no participants exist', () => {
    component.participants.set([]);
    component.participantsTotal.set(0);
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(element.textContent)
      .toContain('No participants found');

    expect(element.querySelector('app-participant-card'))
      .toBeNull();
  });

  it('should update pagination when browsing participants', () => {
    const secondParticipant: RoomUser = {
      ...participant,
      id: 2,
      username: 'Second test participant'
    };

    roomServiceMock.getParticipants.mockReturnValue(of({
      content: [secondParticipant],
      totalElements: 12,
      totalPages: 3,
      number: 1,
      size: 5
    }));

    component.onParticipantsPageChange({
      pageIndex: 1,
      pageSize: 5,
      length: 12
    });
    fixture.detectChanges();

    expect(roomServiceMock.getParticipants)
      .toHaveBeenCalledWith(1, 1, 5);

    expect(component.participantsPage())
      .toBe(1);

    expect(component.participantsTotal())
      .toBe(12);

    expect(component.participants())
      .toEqual([secondParticipant]);

    expect(fixture.nativeElement.querySelector('app-participant-card').textContent)
      .toContain('Second test participant');
  });

  // Played songs

  it('should display played songs for the host', async () => {
    const tabGroup = fixture.debugElement.query(
      By.directive(MatTabGroup)
    ).componentInstance as MatTabGroup;

    tabGroup.selectedIndex = 1;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(element.querySelector('app-track-card').textContent)
      .toContain('Test track');

    const trackCard = fixture.debugElement.query(
      By.directive(TrackCardStub)
    ).componentInstance as TrackCardStub;

    expect(trackCard.mode())
      .toBe(6);

    expect(trackCard.roomTrack())
      .toEqual(roomTrack);
  });

  it('should display a message when no songs have been played', async () => {
    component.playedSongs.set([]);

    const tabGroup = fixture.debugElement.query(
      By.directive(MatTabGroup)
    ).componentInstance as MatTabGroup;

    tabGroup.selectedIndex = 1;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent)
      .toContain('No songs played yet');

    expect(fixture.nativeElement.querySelector('app-track-card'))
      .toBeNull();
  });

  it('should paginate played songs', () => {
    const songs: RoomTrack[] = Array.from({ length: 12 }, (_, i) => ({
      ...roomTrack,
      id: i + 1,
      track: {
        ...track,
        id: i + 1,
        name: `Test track ${i + 1}`
      }
    }));

    component.playedSongs.set(songs);

    expect(component.paginatedPlayedSongs().length)
      .toBe(5);

    expect(component.paginatedPlayedSongs()[0].id)
      .toBe(1);

    component.onPlayedSongsPageChange({
      pageIndex: 1,
      pageSize: 5,
      length: 12
    });

    expect(component.playedSongsPage())
      .toBe(1);

    expect(component.paginatedPlayedSongs().length)
      .toBe(5);

    expect(component.paginatedPlayedSongs()[0].id)
      .toBe(6);

    component.onPlayedSongsPageChange({
      pageIndex: 2,
      pageSize: 5,
      length: 12
    });

    expect(component.paginatedPlayedSongs().length)
      .toBe(2);

    expect(component.paginatedPlayedSongs()[0].id)
      .toBe(11);
  });

  // Personal songs

  it('should display personal songs', async () => {
    const tabGroup = fixture.debugElement.query(
      By.directive(MatTabGroup)
    ).componentInstance as MatTabGroup;

    tabGroup.selectedIndex = 2;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(element.querySelector('app-track-card').textContent)
      .toContain('Test track');

    const trackCard = fixture.debugElement.query(
      By.directive(TrackCardStub)
    ).componentInstance as TrackCardStub;

    expect(trackCard.mode())
      .toBe(6);

    expect(trackCard.roomTrack())
      .toEqual(roomTrack);
  });

  it('should display a message when no personal songs exist', async () => {
    component.mySongs.set([]);

    const tabGroup = fixture.debugElement.query(
      By.directive(MatTabGroup)
    ).componentInstance as MatTabGroup;

    tabGroup.selectedIndex = 2;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent)
      .toContain("You haven't added any songs");

    expect(fixture.nativeElement.querySelector('app-track-card'))
      .toBeNull();
  });

  it('should paginate personal songs', () => {
    const songs: RoomTrack[] = Array.from({ length: 12 }, (_, i) => ({
      ...roomTrack,
      id: i + 1,
      track: {
        ...track,
        id: i + 1,
        name: `Test track ${i + 1}`
      }
    }));

    component.mySongs.set(songs);

    expect(component.paginatedMySongs().length)
      .toBe(5);

    expect(component.paginatedMySongs()[0].id)
      .toBe(1);

    component.onMySongsPageChange({
      pageIndex: 1,
      pageSize: 5,
      length: 12
    });

    expect(component.mySongsPage())
      .toBe(1);

    expect(component.paginatedMySongs().length)
      .toBe(5);

    expect(component.paginatedMySongs()[0].id)
      .toBe(6);

    component.onMySongsPageChange({
      pageIndex: 2,
      pageSize: 5,
      length: 12
    });

    expect(component.paginatedMySongs().length)
      .toBe(2);

    expect(component.paginatedMySongs()[0].id)
      .toBe(11);
  });

  // Stats

  it('should display the coming soon message in the stats tab', async () => {
    const tabGroup = fixture.debugElement.query(
      By.directive(MatTabGroup)
    ).componentInstance as MatTabGroup;

    tabGroup.selectedIndex = 3;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(element.querySelector('.tbd-container').textContent)
      .toContain('Coming soon');

    expect(element.querySelector('.tbd-container').textContent)
      .toContain("We're working on this feature. Stay tuned!");
  });

  // Template interactions and rendered content

  async function selectTab(label: string): Promise<void> {
    const tabs = Array.from(
      fixture.nativeElement.querySelectorAll('[role="tab"]')
    ) as HTMLElement[];
    const tab = tabs.find(item => item.textContent?.trim() === label);

    expect(tab).toBeDefined();
    tab!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  it('should render all overview detail labels and values', () => {
    const details = fixture.nativeElement.querySelectorAll('.overview-details dl');

    expect(details.length).toBe(4);
    expect(details[0].querySelector('dt').textContent).toContain('Room Code');
    expect(details[0].querySelector('dd').textContent).toContain('ABC123');
    expect(details[1].querySelector('dt').textContent).toContain('Session Date');
    expect(details[1].querySelector('dd').textContent).toContain('2026-01-01');
    expect(details[2].querySelector('dt').textContent).toContain('Host');
    expect(details[2].querySelector('dd').textContent).toContain('Test host');
    expect(details[3].querySelector('dt').textContent).toContain('Participants');
    expect(details[3].querySelector('dd').textContent).toContain('0');
  });

  it('should render the participant input in the child card', () => {
    const card = fixture.debugElement.query(By.directive(ParticipantCardStub))
      .componentInstance as ParticipantCardStub;

    expect(card.participant()).toEqual(participant);
    expect(fixture.nativeElement.querySelector('app-participant-card').textContent)
      .toContain('Test participant');
  });

  it('should update participant cards using the paginator button', () => {
    const secondParticipant: RoomUser = {
      ...participant,
      id: 2,
      username: 'Second test participant'
    };
    component.participantsTotal.set(12);
    roomServiceMock.getParticipants.mockReturnValue(of({
      content: [secondParticipant],
      totalElements: 12,
      totalPages: 3,
      size: 5,
      number: 1
    }));
    fixture.detectChanges();

    const nextButton: HTMLButtonElement = fixture.nativeElement.querySelector(
      '.mat-mdc-paginator-navigation-next'
    );
    expect(nextButton).not.toBeNull();
    expect(nextButton.disabled).toBe(false);
    nextButton.click();
    fixture.detectChanges();

    expect(component.participantsPage()).toBe(1);
    expect(roomServiceMock.getParticipants).toHaveBeenLastCalledWith(1, 1, 5);
    expect(fixture.nativeElement.querySelector('app-participant-card').textContent)
      .toContain('Second test participant');
  });

  it('should render played track inputs when clicking the Played Songs tab', async () => {
    await selectTab('Played Songs');

    const card = fixture.debugElement.query(By.directive(TrackCardStub))
      .componentInstance as TrackCardStub;
    expect(card.track()).toEqual(track);
    expect(card.roomTrack()).toEqual(roomTrack);
    expect(card.mode()).toBe(6);
    expect(fixture.nativeElement.querySelector('app-track-card').textContent)
      .toContain('Test track');
  });

  it('should display an empty played songs message on the selected tab', async () => {
    component.playedSongs.set([]);
    await selectTab('Played Songs');

    expect(fixture.nativeElement.textContent).toContain('No songs played yet');
    expect(fixture.nativeElement.querySelector('app-track-card')).toBeNull();
  });

  it('should change the rendered played songs through the paginator', async () => {
    component.playedSongs.set(Array.from({ length: 7 }, (_, index) => ({
      ...roomTrack,
      id: index + 1,
      track: { ...track, id: index + 1, name: `Played song ${index + 1}` }
    })));
    await selectTab('Played Songs');

    let cards = fixture.nativeElement.querySelectorAll('app-track-card');
    expect(cards.length).toBe(5);
    expect(cards[0].textContent).toContain('Played song 1');

    const nextButton: HTMLButtonElement = fixture.nativeElement.querySelector(
      '.mat-mdc-paginator-navigation-next'
    );
    expect(nextButton.disabled).toBe(false);
    nextButton.click();
    fixture.detectChanges();

    cards = fixture.nativeElement.querySelectorAll('app-track-card');
    expect(component.playedSongsPage()).toBe(1);
    expect(cards.length).toBe(2);
    expect(cards[0].textContent).toContain('Played song 6');
    expect(cards[1].textContent).toContain('Played song 7');
  });

  it('should render personal track inputs when clicking Your Songs', async () => {
    await selectTab('Your Songs');

    const card = fixture.debugElement.query(By.directive(TrackCardStub))
      .componentInstance as TrackCardStub;
    expect(card.track()).toEqual(track);
    expect(card.roomTrack()).toEqual(roomTrack);
    expect(card.mode()).toBe(6);
  });

  it('should display an empty personal songs message on the selected tab', async () => {
    component.mySongs.set([]);
    await selectTab('Your Songs');

    expect(fixture.nativeElement.textContent)
      .toContain("You haven't added any songs");
    expect(fixture.nativeElement.querySelector('app-track-card')).toBeNull();
  });

  it('should change the rendered personal songs through the paginator', async () => {
    component.mySongs.set(Array.from({ length: 7 }, (_, index) => ({
      ...roomTrack,
      id: index + 1,
      track: { ...track, id: index + 1, name: `Personal song ${index + 1}` }
    })));
    await selectTab('Your Songs');

    let cards = fixture.nativeElement.querySelectorAll('app-track-card');
    expect(cards.length).toBe(5);
    expect(cards[0].textContent).toContain('Personal song 1');

    const nextButton: HTMLButtonElement = fixture.nativeElement.querySelector(
      '.mat-mdc-paginator-navigation-next'
    );
    expect(nextButton.disabled).toBe(false);
    nextButton.click();
    fixture.detectChanges();

    cards = fixture.nativeElement.querySelectorAll('app-track-card');
    expect(component.mySongsPage()).toBe(1);
    expect(cards.length).toBe(2);
    expect(cards[0].textContent).toContain('Personal song 6');
    expect(cards[1].textContent).toContain('Personal song 7');
  });

  it('should display the Stats placeholder when its tab is clicked', async () => {
    await selectTab('Stats');

    const placeholder = fixture.nativeElement.querySelector('.tbd-container');
    expect(placeholder).not.toBeNull();
    expect(placeholder.querySelector('h2').textContent).toContain('Coming soon');
    expect(placeholder.textContent)
      .toContain("We're working on this feature. Stay tuned!");
  });

  it('should render only participant tabs and personal songs for non-hosts', async () => {
    fixture.componentRef.setInput('room', { ...room, role: 'PARTICIPANT' });
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const tabs = Array.from(
      fixture.nativeElement.querySelectorAll('[role="tab"]')
    ) as HTMLElement[];
    expect(tabs.map(tab => tab.textContent?.trim()))
      .toEqual(['Participants', 'Your Songs']);

    await selectTab('Your Songs');
    expect(fixture.nativeElement.querySelector('app-track-card')).not.toBeNull();
  });

});
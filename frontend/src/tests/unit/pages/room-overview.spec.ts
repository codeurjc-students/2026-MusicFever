import { Component, input, output } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatRadioButton } from '@angular/material/radio';
import { SafeUrl } from '@angular/platform-browser';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';
import { forwardRef } from '@angular/core';

import { Overview } from '../../../app/pages/rooms/room-overview/overview';
import { PlayerComponent } from '../../../app/components/player-component/player-component';
import { SearchComponent } from '../../../app/components/search-component/search-component';
import { TrackCard } from '../../../app/components/cards/track-card/track-card';
import { QRCodeComponent } from 'angularx-qrcode';
import { RoomService } from '../../../app/services/room.services';
import { Room } from '../../../app/model/room.model';
import { Track } from '../../../app/model/track.model';

@Component({
  selector: 'app-player-component', standalone: true, template: '<p>Room player</p>',
  providers: [{ provide: PlayerComponent, useExisting: forwardRef(() => PlayerComponentStub) }]
})
class PlayerComponentStub {
  mode = input<number>(1);
  roomId = input<number>();
  showControls = input<boolean>(true);
  queueChanged = output<void>();
  loadRoomCurrentTrack = vi.fn();
  refreshRoomControls = vi.fn();
}

@Component({ selector: 'app-search-component', standalone: true, template: '<p>Search music</p>' })
class SearchComponentStub { trackSelected = output<Track>(); }

@Component({ selector: 'app-track-card', standalone: true, template: '<p>{{ track().name }}</p>' })
class TrackCardStub {
  track = input.required<Track>();
  mode = input<number>(1);
}

@Component({ selector: 'qrcode', standalone: true, template: '' })
class QRCodeStub {
  qrdata = input<string>('');
  width = input<number>(0);
  colorDark = input<string>('');
  errorCorrectionLevel = input<string>('M');
  qrCodeURL = output<SafeUrl>();
}

describe('Overview (room-overview page)', () => {
  let fixture: ComponentFixture<Overview>;
  let component: Overview;

  const track: Track = {
    id: 11, name: 'Test track', number: 1, explicit: false,
    album: {
      id: 2, name: 'Test album', totalTracks: 5, releaseDate: '2026-01-01',
      artists: [{ id: 3, name: 'Test artist', smallImage: { width: 20, height: 20, url: 'artist.jpg' } }],
      smallImage: { width: 100, height: 100, url: 'album.jpg' }
    }
  };
  const secondTrack: Track = { ...track, id: 12, name: 'Second track' };
  const room: Room = {
    id: 7, code: 'ABC123', role: 'HOST', hostName: 'Test host',
    numberOfParticipants: 3, createdAt: '2026-01-01',
    defaultPlaylist: {
      id: 1, name: 'Default test playlist', description: 'Description',
      creationDate: '2026-01-01', size: 2,
      image: { width: 100, height: 100, url: 'playlist.jpg' }, tracks: []
    }
  };
  const guestRoom: Room = { ...room, role: 'PARTICIPANT' };
  const routeMock = { snapshot: { paramMap: convertToParamMap({ code: 'ABC123' }) } };
  const routerMock = { navigate: vi.fn() };
  const snackMock = { open: vi.fn() };
  const serviceMock = {
    getRoom: vi.fn(), getRoomQueue: vi.fn(),
    addTrackAsHost: vi.fn(), addTrackAsParticipant: vi.fn(),
    getNextRoomTrack: vi.fn(), getPreviousRoomTrack: vi.fn(),
    leaveRoom: vi.fn(), closeRoom: vi.fn()
  };

  const player = () => fixture.debugElement.query(By.directive(PlayerComponentStub))
    ?.componentInstance as PlayerComponentStub | undefined;
  const setGuest = () => { component.room.set(guestRoom); fixture.detectChanges(); };

  beforeEach(async () => {
    vi.clearAllMocks();
    routeMock.snapshot.paramMap = convertToParamMap({ code: 'ABC123' });
    serviceMock.getRoom.mockReturnValue(of(room));
    serviceMock.getRoomQueue.mockReturnValue(of([track]));
    serviceMock.addTrackAsHost.mockReturnValue(of(undefined));
    serviceMock.addTrackAsParticipant.mockReturnValue(of(undefined));
    serviceMock.leaveRoom.mockReturnValue(of(undefined));
    serviceMock.closeRoom.mockReturnValue(of(undefined));

    await TestBed.configureTestingModule({
      imports: [Overview],
      providers: [
        provideNoopAnimations(),
        { provide: ActivatedRoute, useValue: routeMock },
        { provide: Router, useValue: routerMock },
        { provide: RoomService, useValue: serviceMock },
        { provide: MatSnackBar, useValue: snackMock }
      ]
    }).overrideComponent(Overview, {
      remove: { imports: [QRCodeComponent, PlayerComponent, SearchComponent, TrackCard] },
      add: { imports: [QRCodeStub, PlayerComponentStub, SearchComponentStub, TrackCardStub] }
    }).compileComponents();

    fixture = TestBed.createComponent(Overview);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should load the room from the route and then fetch its queue', () => {
    expect(serviceMock.getRoom).toHaveBeenCalledWith('ABC123');
    expect(serviceMock.getRoomQueue).toHaveBeenCalledWith(7);
    expect(component.room()).toEqual(room);
    expect(component.queue()).toEqual([track]);
  });

  it('should render host header and the participant count', () => {
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.room-header h2')?.textContent).toContain('Room ABC123');
    expect(el.querySelector('.room-header')?.textContent).toContain('You');
    expect(el.querySelector('.room-header')?.textContent).toContain('3');
    expect(el.querySelector('.red-btn')?.textContent).toContain('Close Room');
  });

  it('should render participant header with host name and Leave Room', () => {
    setGuest();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.room-header')?.textContent).toContain('Test host');
    expect(el.querySelector('.red-btn')?.textContent).toContain('Leave Room');
    expect(el.querySelector('.room-sidebar')).toBeNull();
  });

  it('should hide all room markup when no room is available', () => {
    component.room.set(undefined);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.room-header')).toBeNull();
    expect(fixture.nativeElement.querySelector('app-player-component')).toBeNull();
    expect(fixture.nativeElement.querySelector('app-search-component')).toBeNull();
  });

  it('should not fetch a room when the route has no code', () => {
    routeMock.snapshot.paramMap = convertToParamMap({});
    vi.clearAllMocks();
    component.ngOnInit();
    expect(serviceMock.getRoom).not.toHaveBeenCalled();
  });

  it('should report a room-loading error', () => {
    const error = new Error('Room unavailable');
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      serviceMock.getRoom.mockReturnValue(throwError(() => error));
      component.room.set(undefined);
      component.ngOnInit();
      expect(spy).toHaveBeenCalledWith(error);
      expect(component.room()).toBeUndefined();
    } finally { spy.mockRestore(); }
  });

  it('should render host-only sidebar and default playlist information', () => {
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.room-sidebar')).not.toBeNull();
    expect(el.querySelector('.room-code')?.textContent).toContain('ABC123');
    expect(el.querySelector('.default-playlist')?.textContent).toContain('Default test playlist');
    expect(el.querySelector('.default-playlist')?.textContent).toContain('2 songs');
    expect(el.querySelector('.playlist-image')?.getAttribute('src')).toBe('playlist.jpg');
  });

  it('should display the fallback image when default playlist image URL is empty', () => {
    component.room.set({ ...room, defaultPlaylist: {
      ...room.defaultPlaylist, image: { ...room.defaultPlaylist.image, url: '' }
    } });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.playlist-image')?.getAttribute('src'))
      .toBe('/image_not_found.png');
  });

  it('should configure the QR code and its download name', () => {
    const qr = fixture.debugElement.query(By.directive(QRCodeStub))
      .componentInstance as QRCodeStub;
    expect(qr.qrdata()).toBe('http://localhost:4200/rooms/ABC123');
    expect(qr.width()).toBe(170);
    expect(qr.colorDark()).toBe('#48217A');
    expect(qr.errorCorrectionLevel()).toBe('M');
    expect(fixture.nativeElement.querySelector('.qr-actions a')?.getAttribute('download'))
      .toBe('room-ABC123.png');
  });

  it('should update the QR download link from its child output', () => {
    const qr = fixture.debugElement.query(By.directive(QRCodeStub))
      .componentInstance as QRCodeStub;
    qr.qrCodeURL.emit('data:image/png;base64,dGVzdA==');
    fixture.detectChanges();
    expect(component.qrDownloadUrl()).toBe('data:image/png;base64,dGVzdA==');
    expect(fixture.nativeElement.querySelector('.qr-actions a')?.getAttribute('href'))
      .toBe('data:image/png;base64,dGVzdA==');
  });

  it('should copy the room code and display a snackbar', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    const previous = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    try {
      (fixture.nativeElement.querySelector('.copy-btn') as HTMLButtonElement).click();
      await vi.waitFor(() => {
        expect(writeText).toHaveBeenCalledWith('ABC123');
        expect(snackMock.open).toHaveBeenCalledWith('Room code copied to clipboard', 'Close', {
          duration: 3000, horizontalPosition: 'center', verticalPosition: 'bottom'
        });
      });
    } finally {
      if (previous) Object.defineProperty(navigator, 'clipboard', previous);
      else delete (navigator as any).clipboard;
    }
  });

  it('should pass host inputs to the player component', () => {
    expect(player()?.mode()).toBe(2);
    expect(player()?.roomId()).toBe(7);
    expect(player()?.showControls()).toBe(true);
  });

  it('should hide host-only controls and disable player controls for a participant', () => {
    setGuest();
    expect(fixture.nativeElement.querySelector('qrcode')).toBeNull();
    expect(fixture.nativeElement.querySelector('.default-playlist')).toBeNull();
    expect(fixture.nativeElement.querySelector('.add-mode-container')).toBeNull();
    expect(player()?.showControls()).toBe(false);
    expect(player()?.roomId()).toBe(7);
  });

  it('should apply different queue panel heights depending on role', () => {
    const queuePanel = (): HTMLElement => fixture.nativeElement.querySelector('.queue-header')!.parentElement;
    expect(queuePanel().style.maxHeight).toBe('437px');
    setGuest();
    expect(queuePanel().style.maxHeight).toBe('371px');
  });

  it('should render queued tracks as mode 3 cards', () => {
    const card = fixture.debugElement.query(By.directive(TrackCardStub))
      .componentInstance as TrackCardStub;
    expect(card.track()).toEqual(track);
    expect(card.mode()).toBe(3);
    expect(fixture.nativeElement.querySelector('#tab-name')?.textContent).toContain('1 songs');
  });

  it('should render multiple queued tracks and the correct count', () => {
    component.queue.set([track, secondTrack]);
    fixture.detectChanges();
    const cards: NodeListOf<HTMLElement> = fixture.nativeElement.querySelectorAll('app-track-card');
    expect(cards.length).toBe(2);
    expect(cards[0].textContent).toContain('Test track');
    expect(cards[1].textContent).toContain('Second track');
    expect(fixture.nativeElement.querySelector('#tab-name')?.textContent).toContain('2 songs');
  });

  it('should render the empty queue state', () => {
    component.queue.set([]);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.empty-queue')?.textContent).toContain('Empty queue!');
    expect(el.querySelector('.empty-queue')?.textContent).toContain('Default playlist playing');
    expect(el.querySelector('app-track-card')).toBeNull();
    expect(el.querySelector('#tab-name')?.textContent).toContain('0 songs');
  });

  it('should refresh the queue when the player emits queueChanged', () => {
    vi.clearAllMocks();
    player()?.queueChanged.emit();
    expect(serviceMock.getRoomQueue).toHaveBeenCalledWith(7);
    expect(serviceMock.getRoomQueue).toHaveBeenCalledTimes(1);
  });

  it('should refresh room information when the refresh button is clicked', () => {
    vi.clearAllMocks();
    (fixture.nativeElement.querySelector('.queue-header button') as HTMLButtonElement).click();
    expect(serviceMock.getRoomQueue).toHaveBeenCalledWith(7);
    expect(player()?.loadRoomCurrentTrack).toHaveBeenCalledTimes(1);
    expect(player()?.refreshRoomControls).toHaveBeenCalledTimes(1);
  });

  it('should not fetch queue data if the room is absent', () => {
    component.room.set(undefined);
    vi.clearAllMocks();
    component.loadQueue();
    expect(serviceMock.getRoomQueue).not.toHaveBeenCalled();
  });

  it('should report errors from loading the queue', () => {
    const error = new Error('Queue unavailable');
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      serviceMock.getRoomQueue.mockReturnValue(throwError(() => error));
      component.loadQueue();
      expect(spy).toHaveBeenCalledWith(error);
    } finally { spy.mockRestore(); }
  });

  it('should load the newly returned queue contents', () => {
    serviceMock.getRoomQueue.mockReturnValue(of([secondTrack]));
    component.loadQueue();
    fixture.detectChanges();
    expect(component.queue()).toEqual([secondTrack]);
    expect(fixture.nativeElement.querySelector('app-track-card')?.textContent).toContain('Second track');
  });

  it('should render add-mode radios only for the host', () => {
    expect(fixture.nativeElement.querySelector('.add-mode-container')?.textContent).toContain('As host');
    expect(fixture.nativeElement.querySelector('.add-mode-container')?.textContent).toContain('As participant');
    expect(component.addMode()).toBe('HOST');
    setGuest();
    expect(fixture.nativeElement.querySelector('.add-mode-container')).toBeNull();
  });

  it('should update add mode using the radio button in the template', () => {
    const radios = fixture.debugElement.queryAll(By.directive(MatRadioButton));
    expect(radios.length).toBe(2);
    const input: HTMLInputElement = radios[1].nativeElement.querySelector('input');
    input.click();
    fixture.detectChanges();
    expect(component.addMode()).toBe('PARTICIPANT');
  });

  it('should add a track as host and reload the queue', () => {
    vi.clearAllMocks();
    component.addTrackToQueue(track);
    expect(serviceMock.addTrackAsHost).toHaveBeenCalledWith(7, track);
    expect(serviceMock.addTrackAsParticipant).not.toHaveBeenCalled();
    expect(serviceMock.getRoomQueue).toHaveBeenCalledWith(7);
    // The parent also attempts to refresh the child player controls.
  });

  it('should add a track as participant when the host selects that mode', () => {
    component.addMode.set('PARTICIPANT');
    component.addTrackToQueue(track);
    expect(serviceMock.addTrackAsParticipant).toHaveBeenCalledWith(7, track);
    expect(serviceMock.addTrackAsHost).not.toHaveBeenCalled();
  });

  it('should add a track as participant for a participant room', () => {
    setGuest();
    component.addTrackToQueue(track);
    expect(serviceMock.addTrackAsParticipant).toHaveBeenCalledWith(7, track);
    expect(serviceMock.addTrackAsHost).not.toHaveBeenCalled();
  });

  it('should add the selected track emitted by SearchComponent', () => {
    const search = fixture.debugElement.query(By.directive(SearchComponentStub))
      .componentInstance as SearchComponentStub;
    search.trackSelected.emit(track);
    expect(serviceMock.addTrackAsHost).toHaveBeenCalledWith(7, track);
  });

  it('should not add a track without a room', () => {
    component.room.set(undefined);
    component.addTrackToQueue(track);
    expect(serviceMock.addTrackAsHost).not.toHaveBeenCalled();
    expect(serviceMock.addTrackAsParticipant).not.toHaveBeenCalled();
  });

  it('should not refresh the queue until the add-track request completes', () => {
    const response = new Subject<void>();
    serviceMock.addTrackAsHost.mockReturnValue(response.asObservable());
    vi.clearAllMocks();
    component.addTrackToQueue(track);
    expect(serviceMock.getRoomQueue).not.toHaveBeenCalled();
    response.next();
    response.complete();
    expect(serviceMock.getRoomQueue).toHaveBeenCalledTimes(1);
  });

  it('should log add-track errors without refreshing the queue', () => {
    const error = new Error('Adding failed');
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      serviceMock.addTrackAsHost.mockReturnValue(throwError(() => error));
      vi.clearAllMocks();
      component.addTrackToQueue(track);
      expect(spy).toHaveBeenCalledWith(error);
      expect(serviceMock.getRoomQueue).not.toHaveBeenCalled();
    } finally { spy.mockRestore(); }
  });

  it('should close the room from the host button and navigate', () => {
    (fixture.nativeElement.querySelector('.red-btn') as HTMLButtonElement).click();
    expect(serviceMock.closeRoom).toHaveBeenCalledWith('ABC123');
    expect(serviceMock.leaveRoom).not.toHaveBeenCalled();
    expect(routerMock.navigate).toHaveBeenCalledWith(['/rooms']);
  });

  it('should leave the room from the participant button and navigate', () => {
    setGuest();
    (fixture.nativeElement.querySelector('.red-btn') as HTMLButtonElement).click();
    expect(serviceMock.leaveRoom).toHaveBeenCalledWith('ABC123');
    expect(serviceMock.closeRoom).not.toHaveBeenCalled();
    expect(routerMock.navigate).toHaveBeenCalledWith(['/rooms']);
  });

  it('should not close or leave when there is no room', () => {
    component.room.set(undefined);
    component.closeRoom();
    component.leaveRoom();
    expect(serviceMock.closeRoom).not.toHaveBeenCalled();
    expect(serviceMock.leaveRoom).not.toHaveBeenCalled();
  });

  it('should not navigate if closing the room fails', () => {
    const error = new Error('Closing failed');
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      serviceMock.closeRoom.mockReturnValue(throwError(() => error));
      component.closeRoom();
      expect(spy).toHaveBeenCalledWith(error);
      expect(routerMock.navigate).not.toHaveBeenCalled();
    } finally { spy.mockRestore(); }
  });

  it('should not navigate if leaving the room fails', () => {
    const error = new Error('Leaving failed');
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      serviceMock.leaveRoom.mockReturnValue(throwError(() => error));
      setGuest();
      component.leaveRoom();
      expect(spy).toHaveBeenCalledWith(error);
      expect(routerMock.navigate).not.toHaveBeenCalled();
    } finally { spy.mockRestore(); }
  });

  it('should wait for a successful close response before navigating', () => {
    const response = new Subject<void>();
    serviceMock.closeRoom.mockReturnValue(response.asObservable());
    component.closeRoom();
    expect(routerMock.navigate).not.toHaveBeenCalled();
    response.next(); response.complete();
    expect(routerMock.navigate).toHaveBeenCalledWith(['/rooms']);
  });
});
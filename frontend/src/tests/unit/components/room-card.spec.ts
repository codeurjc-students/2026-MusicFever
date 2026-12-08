import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { RoomCard } from '../../../app/components/cards/room-card/room-card';
import { Room } from '../../../app/model/room.model';

describe('RoomCard', () => {
  let fixture: ComponentFixture<RoomCard>;
  let component: RoomCard;

  // Test room to display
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

  beforeEach(async () => {
    vi.clearAllMocks();

    await TestBed.configureTestingModule({
      imports: [RoomCard]
    }).compileComponents();

    fixture = TestBed.createComponent(RoomCard);
    component = fixture.componentInstance;

    fixture.componentRef.setInput('room', room);
    fixture.detectChanges();
  });

  it('should display the room information', () => {
    const element = fixture.nativeElement;

    expect(element.querySelector('#main-name').textContent)
      .toContain('Room ABC123');

    expect(element.querySelector('#secondary-text').textContent)
      .toContain('Test host');

    expect(element.querySelector('#secondary-text').textContent)
      .toContain('2026-01-01');

    expect(element.querySelector('#tab-name').textContent)
      .toContain('HOST');

    expect(element.querySelector('.purple-btn').textContent)
      .toContain('View Details');
  });

  it('should display the participant role', () => {
    fixture.componentRef.setInput('room', {
      ...room,
      role: 'PARTICIPANT'
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('#tab-name').textContent)
      .toContain('PARTICIPANT');
  });

  it('should update the displayed information when the room changes', () => {
    fixture.componentRef.setInput('room', {
      ...room,
      id: 2,
      code: 'XYZ789',
      hostName: 'Second test host',
      createdAt: '2026-02-01',
      role: 'PARTICIPANT'
    });
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(element.querySelector('#main-name').textContent)
      .toContain('Room XYZ789');

    expect(element.querySelector('#secondary-text').textContent)
      .toContain('Second test host');

    expect(element.querySelector('#secondary-text').textContent)
      .toContain('2026-02-01');

    expect(element.querySelector('#tab-name').textContent)
      .toContain('PARTICIPANT');
  });

  it('should emit the room when View Details is clicked', () => {
    const viewDetailsMock = vi.fn();
    component.viewDetails.subscribe(viewDetailsMock);

    const button = fixture.nativeElement.querySelector('.purple-btn');

    button.click();

    expect(viewDetailsMock)
      .toHaveBeenCalledWith(room);

    expect(viewDetailsMock)
      .toHaveBeenCalledTimes(1);
  });

  it('should emit the updated room when View Details is clicked', () => {
    const updatedRoom: Room = {
      ...room,
      id: 2,
      code: 'XYZ789',
      role: 'PARTICIPANT'
    };

    fixture.componentRef.setInput('room', updatedRoom);
    fixture.detectChanges();

    const viewDetailsMock = vi.fn();
    component.viewDetails.subscribe(viewDetailsMock);

    const button = fixture.nativeElement.querySelector('.purple-btn');

    button.click();

    expect(viewDetailsMock)
      .toHaveBeenCalledWith(updatedRoom);

    expect(viewDetailsMock)
      .toHaveBeenCalledTimes(1);
  });
});
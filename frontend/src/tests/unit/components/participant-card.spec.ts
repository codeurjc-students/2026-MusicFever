import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { ParticipantCard } from '../../../app/components/cards/participant-card/participant-card';
import { RoomUser } from '../../../app/model/room.model';

describe('ParticipantCard', () => {
  let fixture: ComponentFixture<ParticipantCard>;
  let component: ParticipantCard;

  // Test participant to display
  const participant: RoomUser = {
    id: 1,
    username: 'Test user',
    userType: 'REGISTERED',
    joinedAt: '2026-01-01T10:30:00',
    leftAt: null
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    await TestBed.configureTestingModule({
      imports: [ParticipantCard]
    }).compileComponents();

    fixture = TestBed.createComponent(ParticipantCard);
    component = fixture.componentInstance;

    fixture.componentRef.setInput('participant', participant);
    fixture.detectChanges();
  });

  it('should display the participant information', () => {
    const element = fixture.nativeElement;

    expect(element.querySelector('#main-name').textContent)
      .toContain('Test user');

    expect(element.querySelector('.participant-picture mat-icon').textContent)
      .toContain('person');

    expect(element.querySelector('#tab-name').textContent)
      .toContain('Registered User');
  });

  it('should display Registered User for registered participants', () => {
    fixture.componentRef.setInput('participant', {
      ...participant,
      userType: 'REGISTERED'
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('#tab-name').textContent)
      .toContain('Registered User');

    expect(fixture.nativeElement.querySelector('#tab-name').textContent)
      .not.toContain('Guest');
  });

  it('should display Guest for invited participants', () => {
    fixture.componentRef.setInput('participant', {
      ...participant,
      userType: 'INVITED'
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('#tab-name').textContent)
      .toContain('Guest');

    expect(fixture.nativeElement.querySelector('#tab-name').textContent)
      .not.toContain('Registered User');
  });

  it('should update the displayed information when the participant changes', () => {
    const secondParticipant: RoomUser = {
      id: 2,
      username: 'Second test user',
      userType: 'INVITED',
      joinedAt: '2026-01-02T12:00:00',
      leftAt: null
    };

    fixture.componentRef.setInput('participant', secondParticipant);
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(element.querySelector('#main-name').textContent)
      .toContain('Second test user');

    expect(element.querySelector('#tab-name').textContent)
      .toContain('Guest');
  });

  it('should display the participant information when they have left the room', () => {
    fixture.componentRef.setInput('participant', {
      ...participant,
      leftAt: '2026-01-01T11:30:00'
    });
    fixture.detectChanges();

    const element = fixture.nativeElement;

    expect(element.querySelector('#main-name').textContent)
      .toContain('Test user');

    expect(element.querySelector('#tab-name').textContent)
      .toContain('Registered User');
  });
});
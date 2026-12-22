
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of, Subject } from 'rxjs';
import { vi } from 'vitest';

import { InboxCard } from '../../../app/components/cards/inbox-card/inbox-card';
import { InboxDialog } from '../../../app/components/dialogs/inbox-dialog/inbox-dialog';
import { InboxMessage } from '../../../app/model/inbox.model';

describe('InboxCard', () => {
  let fixture: ComponentFixture<InboxCard>;
  let component: InboxCard;

  // Test message

  const message = {
    id: 1,
    username: 'Test user',
    email: 'test@example.com',
    category: 'TECHNICAL_SUPPORT',
    message: 'I need help with my account.',
    createdAt: '2026-12-17',
    read: false,
    status: 'NEW'
  } as InboxMessage;

  // MatDialogMock

  const dialogMock = {
    open: vi.fn()
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    dialogMock.open.mockReturnValue({
      afterClosed: vi.fn().mockReturnValue(of(false))
    });

    await TestBed.configureTestingModule({
      imports: [InboxCard],
      providers: [
        provideNoopAnimations(),
        {
          provide: MatDialog,
          useValue: dialogMock
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(InboxCard);
    component = fixture.componentInstance;

    fixture.componentRef.setInput('message', message);
    fixture.detectChanges();
  });

  // Initialization

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should display the message information', () => {
    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelector('#main-name')?.textContent)
      .toContain('Test user');

    expect(element.querySelector('.secondary-text')?.textContent)
      .toContain('test@example.com');

    expect(element.querySelector('.inbox-message')?.textContent)
      .toContain('I need help with my account.');

    expect(element.querySelector('.inbox-date')?.textContent)
      .toContain('2026-12-17');
  });

  it('should update the displayed information when the message changes', () => {
    fixture.componentRef.setInput('message', {
      ...message,
      username: 'Second user',
      email: 'second@example.com',
      message: 'Second test message'
    });

    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelector('#main-name')?.textContent)
      .toContain('Second user');

    expect(element.querySelector('.secondary-text')?.textContent)
      .toContain('second@example.com');

    expect(element.querySelector('.inbox-message')?.textContent)
      .toContain('Second test message');
  });

  // Read status

  it('should display the unread state', () => {
    const element: HTMLElement = fixture.nativeElement;
    const container = element.querySelector('.inbox-display');

    expect(container?.classList.contains('unread')).toBe(true);

    expect(element.querySelector('.unread-dot'))
      .not.toBeNull();

    expect(element.querySelector('.inbox-icon')?.textContent)
      .toContain('mail_outline');
  });

  it('should display the read state', () => {
    fixture.componentRef.setInput('message', {
      ...message,
      read: true
    });

    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;
    const container = element.querySelector('.inbox-display');

    expect(container?.classList.contains('unread')).toBe(false);

    expect(element.querySelector('.unread-dot'))
      .toBeNull();

    expect(element.querySelector('.inbox-icon')?.textContent)
      .toContain('drafts');
  });

  it('should update the read status dynamically', () => {
    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelector('.unread-dot'))
      .not.toBeNull();

    fixture.componentRef.setInput('message', {
      ...message,
      read: true
    });

    fixture.detectChanges();

    expect(element.querySelector('.unread-dot'))
      .toBeNull();

    fixture.componentRef.setInput('message', {
      ...message,
      read: false
    });

    fixture.detectChanges();

    expect(element.querySelector('.unread-dot'))
      .not.toBeNull();
  });

  // Category

  it('should display the message category using title case', () => {
    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelector('.inbox-category')?.textContent?.trim())
      .toBe('Technical Support');
  });

  it('should replace underscores in the category', () => {
    fixture.componentRef.setInput('message', {
      ...message,
      category: 'ACCOUNT_ACCESS_PROBLEM'
    });

    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('.inbox-category')
        ?.textContent?.trim()
    ).toBe('Account Access Problem');
  });

  it('should display Unknown when the category is null', () => {
    fixture.componentRef.setInput('message', {
      ...message,
      category: null
    });

    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('.inbox-category')
        ?.textContent?.trim()
    ).toBe('Unknown');
  });

  // Management status

  it('should display the NEW status class', () => {
    const status = fixture.nativeElement.querySelector('.inbox-status');

    expect(status.classList.contains('new')).toBe(true);
    expect(status.classList.contains('in-progress')).toBe(false);
    expect(status.classList.contains('resolved')).toBe(false);
  });

  it('should display the IN_PROGRESS status class', () => {
    fixture.componentRef.setInput('message', {
      ...message,
      status: 'IN_PROGRESS'
    });

    fixture.detectChanges();

    const status = fixture.nativeElement.querySelector('.inbox-status');

    expect(status.classList.contains('new')).toBe(false);
    expect(status.classList.contains('in-progress')).toBe(true);
    expect(status.classList.contains('resolved')).toBe(false);
  });

  it('should display the RESOLVED status class', () => {
    fixture.componentRef.setInput('message', {
      ...message,
      status: 'RESOLVED'
    });

    fixture.detectChanges();

    const status = fixture.nativeElement.querySelector('.inbox-status');

    expect(status.classList.contains('new')).toBe(false);
    expect(status.classList.contains('in-progress')).toBe(false);
    expect(status.classList.contains('resolved')).toBe(true);
  });

  it('should update status classes when the message changes', () => {
    const status: HTMLElement =
      fixture.nativeElement.querySelector('.inbox-status');

    expect(status.classList.contains('new')).toBe(true);

    fixture.componentRef.setInput('message', {
      ...message,
      status: 'IN_PROGRESS'
    });

    fixture.detectChanges();

    expect(status.classList.contains('new')).toBe(false);
    expect(status.classList.contains('in-progress')).toBe(true);

    fixture.componentRef.setInput('message', {
      ...message,
      status: 'RESOLVED'
    });

    fixture.detectChanges();

    expect(status.classList.contains('in-progress')).toBe(false);
    expect(status.classList.contains('resolved')).toBe(true);
  });

  // Dialog

  it('should display the Open button', () => {
    const button: HTMLButtonElement =
      fixture.nativeElement.querySelector('.inbox-open-button');

    expect(button).not.toBeNull();
    expect(button.type).toBe('button');
    expect(button.textContent).toContain('Open');
  });

  it('should open the inbox dialog when clicked', () => {
    const button: HTMLButtonElement =
      fixture.nativeElement.querySelector('.inbox-open-button');

    button.click();

    expect(dialogMock.open).toHaveBeenCalledExactlyOnceWith(
      InboxDialog,
      {
        width: '600px',
        maxWidth: '95vw',
        disableClose: true,
        data: message
      }
    );
  });

  it('should pass the updated message to the dialog', () => {
    const updatedMessage = {
      ...message,
      id: 2,
      username: 'Second user',
      read: true
    } as InboxMessage;

    fixture.componentRef.setInput('message', updatedMessage);
    fixture.detectChanges();

    component.openMessage();

    expect(dialogMock.open).toHaveBeenCalledExactlyOnceWith(
      InboxDialog,
      {
        width: '600px',
        maxWidth: '95vw',
        disableClose: true,
        data: updatedMessage
      }
    );
  });

  // Dialog result

  it('should emit messageUpdated when the dialog returns true', () => {
    dialogMock.open.mockReturnValue({
      afterClosed: vi.fn().mockReturnValue(of(true))
    });

    const messageUpdatedMock = vi.fn();
    component.messageUpdated.subscribe(messageUpdatedMock);

    component.openMessage();

    expect(messageUpdatedMock).toHaveBeenCalledTimes(1);
  });

  it('should not emit messageUpdated when the dialog returns false', () => {
    dialogMock.open.mockReturnValue({
      afterClosed: vi.fn().mockReturnValue(of(false))
    });

    const messageUpdatedMock = vi.fn();
    component.messageUpdated.subscribe(messageUpdatedMock);

    component.openMessage();

    expect(messageUpdatedMock).not.toHaveBeenCalled();
  });

  it('should not emit messageUpdated when the dialog is cancelled', () => {
    dialogMock.open.mockReturnValue({
      afterClosed: vi.fn().mockReturnValue(of(undefined))
    });

    const messageUpdatedMock = vi.fn();
    component.messageUpdated.subscribe(messageUpdatedMock);

    component.openMessage();

    expect(messageUpdatedMock).not.toHaveBeenCalled();
  });

  it('should wait for the dialog to close before emitting', () => {
    const dialogResult = new Subject<boolean>();

    dialogMock.open.mockReturnValue({
      afterClosed: vi.fn().mockReturnValue(
        dialogResult.asObservable()
      )
    });

    const messageUpdatedMock = vi.fn();
    component.messageUpdated.subscribe(messageUpdatedMock);

    component.openMessage();

    expect(messageUpdatedMock).not.toHaveBeenCalled();

    dialogResult.next(true);
    dialogResult.complete();

    expect(messageUpdatedMock).toHaveBeenCalledTimes(1);
  });

  it('should stop listening to dialog results when destroyed', () => {
    const dialogResult = new Subject<boolean>();

    dialogMock.open.mockReturnValue({
      afterClosed: vi.fn().mockReturnValue(
        dialogResult.asObservable()
      )
    });

    const messageUpdatedMock = vi.fn();
    component.messageUpdated.subscribe(messageUpdatedMock);

    component.openMessage();

    fixture.destroy();

    dialogResult.next(true);
    dialogResult.complete();

    expect(messageUpdatedMock).not.toHaveBeenCalled();
  });
});
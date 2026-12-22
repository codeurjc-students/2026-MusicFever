
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  MAT_DIALOG_DATA,
  MatDialogRef
} from '@angular/material/dialog';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';

import { InboxDialog } from '../../../app/components/dialogs/inbox-dialog/inbox-dialog';
import { AdminService } from '../../../app/services/admin.services';
import { InboxMessage } from '../../../app/model/inbox.model';

describe('InboxDialog', () => {
  let fixture: ComponentFixture<InboxDialog>;
  let component: InboxDialog;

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

  const adminServiceMock = {
    markAsRead: vi.fn(),
    markAsResolved: vi.fn()
  };

  const dialogRefMock = {
    close: vi.fn()
  };

  const getReadButton = (): HTMLButtonElement | null =>
    fixture.nativeElement.querySelector('.read-btn');

  const getResolveButton = (): HTMLButtonElement | null =>
    fixture.nativeElement.querySelector('.purple-btn');

  const getCloseButton = (): HTMLButtonElement =>
    fixture.nativeElement.querySelector('.back-btn');

  const createComponent = (
    data: InboxMessage = message
  ): void => {
    TestBed.overrideProvider(MAT_DIALOG_DATA, {
      useValue: data
    });

    fixture = TestBed.createComponent(InboxDialog);
    component = fixture.componentInstance;
    fixture.detectChanges();
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    adminServiceMock.markAsRead.mockReturnValue(of(undefined));
    adminServiceMock.markAsResolved.mockReturnValue(of(undefined));

    await TestBed.configureTestingModule({
      imports: [InboxDialog],
      providers: [
        provideNoopAnimations(),
        {
          provide: MAT_DIALOG_DATA,
          useValue: message
        },
        {
          provide: MatDialogRef,
          useValue: dialogRefMock
        },
        {
          provide: AdminService,
          useValue: adminServiceMock
        }
      ]
    }).compileComponents();
  });

  // Initialization

  it('should create', () => {
    createComponent();

    expect(component).toBeTruthy();
  });

  it('should receive the message through MAT_DIALOG_DATA', () => {
    createComponent();

    expect(component.message).toEqual(message);
  });

  it('should initialize updating and error as false', () => {
    createComponent();

    expect(component.updating()).toBe(false);
    expect(component.error()).toBe(false);
  });

  // Message information

  it('should display the dialog title', () => {
    createComponent();

    expect(
      fixture.nativeElement.querySelector('.dialog-header h2')
        ?.textContent
    ).toContain('Inbox Message');
  });

  it('should display the message category in title case', () => {
    createComponent();

    expect(
      fixture.nativeElement.querySelector('.category')
        ?.textContent?.trim()
    ).toBe('Technical Support');
  });

  it('should display Unknown when the category is null', () => {
    createComponent({
      ...message,
      category: null
    } as unknown as InboxMessage);

    expect(
      fixture.nativeElement.querySelector('.category')
        ?.textContent?.trim()
    ).toBe('Unknown');
  });

  it('should display the sender information', () => {
    createComponent();

    const details: HTMLElement =
      fixture.nativeElement.querySelector('.message-details');

    expect(details.textContent).toContain('Test user');
    expect(details.textContent).toContain('test@example.com');
    expect(details.textContent).toContain('2026-12-17');
  });

  it('should display the message content', () => {
    createComponent();

    const content: HTMLElement =
      fixture.nativeElement.querySelector('.message-content');

    expect(content.textContent)
      .toContain('I need help with my account.');
  });

  // Message status

  it('should display the NEW status class', () => {
    createComponent();

    const status: HTMLElement =
      fixture.nativeElement.querySelector('.message-status');

    expect(status.classList.contains('new')).toBe(true);
    expect(status.classList.contains('in-progress')).toBe(false);
    expect(status.classList.contains('resolved')).toBe(false);
  });

  it('should display the IN_PROGRESS status class', () => {
    createComponent({
      ...message,
      status: 'IN_PROGRESS'
    } as InboxMessage);

    const status: HTMLElement =
      fixture.nativeElement.querySelector('.message-status');

    expect(status.classList.contains('new')).toBe(false);
    expect(status.classList.contains('in-progress')).toBe(true);
    expect(status.classList.contains('resolved')).toBe(false);
  });

  it('should display the RESOLVED status class', () => {
    createComponent({
      ...message,
      status: 'RESOLVED'
    } as InboxMessage);

    const status: HTMLElement =
      fixture.nativeElement.querySelector('.message-status');

    expect(status.classList.contains('new')).toBe(false);
    expect(status.classList.contains('in-progress')).toBe(false);
    expect(status.classList.contains('resolved')).toBe(true);
  });

  it('should display Unread for unread messages', () => {
    createComponent();

    expect(
      fixture.nativeElement.querySelector('.read-status')
        ?.textContent
    ).toContain('Unread');
  });

  it('should display Read for read messages', () => {
    createComponent({
      ...message,
      read: true
    } as InboxMessage);

    expect(
      fixture.nativeElement.querySelector('.read-status')
        ?.textContent?.trim()
    ).toBe('· Read');
  });

  // Available actions

  it('should display all actions for a new unread message', () => {
    createComponent();

    expect(getCloseButton()).not.toBeNull();
    expect(getReadButton()).not.toBeNull();
    expect(getResolveButton()).not.toBeNull();
  });

  it('should hide Mark as read when the message is already read', () => {
    createComponent({
      ...message,
      read: true
    } as InboxMessage);

    expect(getReadButton()).toBeNull();
    expect(getResolveButton()).not.toBeNull();
  });

  it('should hide Mark as resolved when the message is resolved', () => {
    createComponent({
      ...message,
      status: 'RESOLVED'
    } as InboxMessage);

    expect(getResolveButton()).toBeNull();
    expect(getReadButton()).not.toBeNull();
  });

  it('should only display Close for a read and resolved message', () => {
    createComponent({
      ...message,
      read: true,
      status: 'RESOLVED'
    } as InboxMessage);

    expect(getCloseButton()).not.toBeNull();
    expect(getReadButton()).toBeNull();
    expect(getResolveButton()).toBeNull();
  });

  // Mark as read

  it('should mark an unread message as read', () => {
    createComponent();

    getReadButton()?.click();

    expect(adminServiceMock.markAsRead)
      .toHaveBeenCalledExactlyOnceWith(message.id);

    expect(dialogRefMock.close)
      .toHaveBeenCalledExactlyOnceWith(true);
  });

  it('should not mark an already read message as read', () => {
    createComponent({
      ...message,
      read: true
    } as InboxMessage);

    component.markAsRead();

    expect(adminServiceMock.markAsRead)
      .not.toHaveBeenCalled();

    expect(dialogRefMock.close)
      .not.toHaveBeenCalled();
  });

  it('should keep updating true while marking as read', () => {
    const response = new Subject<void>();

    adminServiceMock.markAsRead.mockReturnValue(
      response.asObservable()
    );

    createComponent();

    getReadButton()?.click();
    fixture.detectChanges();

    expect(component.updating()).toBe(true);

    expect(getReadButton()?.disabled).toBe(true);
    expect(getResolveButton()?.disabled).toBe(true);
    expect(getCloseButton().disabled).toBe(true);

    expect(dialogRefMock.close).not.toHaveBeenCalled();

    response.next();
    response.complete();

    expect(dialogRefMock.close)
      .toHaveBeenCalledExactlyOnceWith(true);

    expect(component.updating()).toBe(false);
  });

  it('should prevent multiple simultaneous mark as read requests', () => {
    const response = new Subject<void>();

    adminServiceMock.markAsRead.mockReturnValue(
      response.asObservable()
    );

    createComponent();

    component.markAsRead();
    component.markAsRead();

    expect(adminServiceMock.markAsRead)
      .toHaveBeenCalledTimes(1);

    response.next();
    response.complete();
  });

  it('should display an error when marking as read fails', () => {
    adminServiceMock.markAsRead.mockReturnValue(
      throwError(() => new Error('Read error'))
    );

    createComponent();

    component.markAsRead();
    fixture.detectChanges();

    expect(component.error()).toBe(true);
    expect(component.updating()).toBe(false);

    expect(dialogRefMock.close).not.toHaveBeenCalled();

    expect(
      fixture.nativeElement.querySelector('.error-message')
        ?.textContent
    ).toContain('Unable to update the message.');
  });

  // Mark as resolved

  it('should mark an unresolved message as resolved', () => {
    createComponent();

    getResolveButton()?.click();

    expect(adminServiceMock.markAsResolved)
      .toHaveBeenCalledExactlyOnceWith(message.id);

    expect(dialogRefMock.close)
      .toHaveBeenCalledExactlyOnceWith(true);
  });

  it('should resolve an IN_PROGRESS message', () => {
    createComponent({
      ...message,
      status: 'IN_PROGRESS'
    } as InboxMessage);

    component.markAsResolved();

    expect(adminServiceMock.markAsResolved)
      .toHaveBeenCalledExactlyOnceWith(message.id);
  });

  it('should not resolve an already resolved message', () => {
    createComponent({
      ...message,
      status: 'RESOLVED'
    } as InboxMessage);

    component.markAsResolved();

    expect(adminServiceMock.markAsResolved)
      .not.toHaveBeenCalled();

    expect(dialogRefMock.close)
      .not.toHaveBeenCalled();
  });

  it('should keep updating true while resolving a message', () => {
    const response = new Subject<void>();

    adminServiceMock.markAsResolved.mockReturnValue(
      response.asObservable()
    );

    createComponent();

    component.markAsResolved();
    fixture.detectChanges();

    expect(component.updating()).toBe(true);

    expect(getReadButton()?.disabled).toBe(true);
    expect(getResolveButton()?.disabled).toBe(true);
    expect(getCloseButton().disabled).toBe(true);

    response.next();
    response.complete();

    expect(component.updating()).toBe(false);

    expect(dialogRefMock.close)
      .toHaveBeenCalledExactlyOnceWith(true);
  });

  it('should prevent multiple simultaneous resolution requests', () => {
    const response = new Subject<void>();

    adminServiceMock.markAsResolved.mockReturnValue(
      response.asObservable()
    );

    createComponent();

    component.markAsResolved();
    component.markAsResolved();

    expect(adminServiceMock.markAsResolved)
      .toHaveBeenCalledTimes(1);

    response.next();
    response.complete();
  });

  it('should display an error when resolving a message fails', () => {
    adminServiceMock.markAsResolved.mockReturnValue(
      throwError(() => new Error('Resolution error'))
    );

    createComponent();

    component.markAsResolved();
    fixture.detectChanges();

    expect(component.error()).toBe(true);
    expect(component.updating()).toBe(false);

    expect(dialogRefMock.close).not.toHaveBeenCalled();

    expect(
      fixture.nativeElement.querySelector('.error-message')
        ?.textContent
    ).toContain('Unable to update the message.');
  });

  // Concurrent actions

  it('should prevent resolving while marking as read', () => {
    const response = new Subject<void>();

    adminServiceMock.markAsRead.mockReturnValue(
      response.asObservable()
    );

    createComponent();

    component.markAsRead();
    component.markAsResolved();

    expect(adminServiceMock.markAsRead)
      .toHaveBeenCalledTimes(1);

    expect(adminServiceMock.markAsResolved)
      .not.toHaveBeenCalled();

    response.next();
    response.complete();
  });

  it('should prevent marking as read while resolving', () => {
    const response = new Subject<void>();

    adminServiceMock.markAsResolved.mockReturnValue(
      response.asObservable()
    );

    createComponent();

    component.markAsResolved();
    component.markAsRead();

    expect(adminServiceMock.markAsResolved)
      .toHaveBeenCalledTimes(1);

    expect(adminServiceMock.markAsRead)
      .not.toHaveBeenCalled();

    response.next();
    response.complete();
  });

  // Error recovery

  it('should clear the previous error when retrying', () => {
    createComponent();

    component.error.set(true);

    component.markAsRead();

    expect(component.error()).toBe(false);

    expect(dialogRefMock.close)
      .toHaveBeenCalledExactlyOnceWith(true);
  });

  it('should allow another action after a failed request', () => {
    adminServiceMock.markAsRead.mockReturnValue(
      throwError(() => new Error('Read error'))
    );

    createComponent();

    component.markAsRead();

    expect(component.error()).toBe(true);
    expect(component.updating()).toBe(false);

    component.markAsResolved();

    expect(adminServiceMock.markAsResolved)
      .toHaveBeenCalledExactlyOnceWith(message.id);

    expect(component.error()).toBe(false);

    expect(dialogRefMock.close)
      .toHaveBeenCalledExactlyOnceWith(true);
  });

  // Cleanup

  it('should unsubscribe from pending requests when destroyed', () => {
    const response = new Subject<void>();

    adminServiceMock.markAsRead.mockReturnValue(
      response.asObservable()
    );

    createComponent();

    component.markAsRead();

    expect(response.observed).toBe(true);

    fixture.destroy();

    expect(response.observed).toBe(false);

    response.next();
    response.complete();

    expect(dialogRefMock.close).not.toHaveBeenCalled();
  });

  it('should reset updating when the request is cancelled on destroy', () => {
    const response = new Subject<void>();

    adminServiceMock.markAsResolved.mockReturnValue(
      response.asObservable()
    );

    createComponent();

    component.markAsResolved();

    expect(component.updating()).toBe(true);

    fixture.destroy();

    expect(component.updating()).toBe(false);
  });
});
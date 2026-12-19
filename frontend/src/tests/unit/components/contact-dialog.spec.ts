
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  MAT_DIALOG_DATA,
  MatDialogRef
} from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';

import { ContactService } from '../../../app/services/contact.services';
import { ContactDialog, ContactUser } from '../../../app/components/dialogs/contact-dialog/contact-dialog';

describe('ContactDialog', () => {
  let fixture: ComponentFixture<ContactDialog>;
  let component: ContactDialog;

  const registeredUser: ContactUser = {
    username: 'Test user',
    email: 'test@example.com'
  };

  const contactServiceMock = {
    sendMessage: vi.fn()
  };

  const dialogRefMock = {
    close: vi.fn()
  };

  const snackBarMock = {
    open: vi.fn()
  };

  const getSendButton = (): HTMLButtonElement =>
    fixture.nativeElement.querySelector('.purple-btn');

  const getCancelButton = (): HTMLButtonElement =>
    fixture.nativeElement.querySelector('.back-btn');

  const getEmailInput = (): HTMLInputElement =>
    fixture.nativeElement.querySelector('input[type="email"]');

  const getMessageInput = (): HTMLTextAreaElement =>
    fixture.nativeElement.querySelector('textarea');

  const fillValidForm = (): void => {
    component.form.patchValue({
      email: 'anonymous@example.com',
      category: 'GENERAL_INQUIRY',
      message: 'I need help with Music Fever.'
    });

    fixture.detectChanges();
  };

  const createComponent = (
    user: ContactUser | null = null
  ): void => {
    TestBed.overrideProvider(MAT_DIALOG_DATA, {
      useValue: user
    });

    fixture = TestBed.createComponent(ContactDialog);
    component = fixture.componentInstance;
    fixture.detectChanges();
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    contactServiceMock.sendMessage.mockReturnValue(of(undefined));

    await TestBed.configureTestingModule({
      imports: [ContactDialog],
      providers: [
        provideNoopAnimations(),
        {
          provide: MAT_DIALOG_DATA,
          useValue: null
        },
        {
          provide: MatDialogRef,
          useValue: dialogRefMock
        },
        {
          provide: ContactService,
          useValue: contactServiceMock
        },
        {
          provide: MatSnackBar,
          useValue: snackBarMock
        }
      ]
    }).compileComponents();
  });

  // Initialization

  it('should create', () => {
    createComponent();

    expect(component).toBeTruthy();
  });

  it('should display the dialog title and subtitle', () => {
    createComponent();

    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelector('h2')?.textContent)
      .toContain('Contact Us');

    expect(element.querySelector('.subtitle')?.textContent)
      .toContain('How can we help you?');
  });

  it('should initialize the form as invalid', () => {
    createComponent();

    expect(component.form.invalid).toBe(true);
    expect(component.form.controls.email.value).toBe('');
    expect(component.form.controls.category.value).toBe('');
    expect(component.form.controls.message.value).toBe('');

    expect(component.sending()).toBe(false);
    expect(component.error()).toBe(false);
  });

  it('should disable Send when the form is invalid', () => {
    createComponent();

    expect(getSendButton().disabled).toBe(true);
  });

  it('should enable Send when the form is valid', () => {
    createComponent();
    fillValidForm();

    expect(component.form.valid).toBe(true);
    expect(getSendButton().disabled).toBe(false);
  });

  // Registered users

  it('should prefill the registered user email', () => {
    createComponent(registeredUser);

    expect(component.user).toEqual(registeredUser);

    expect(component.form.controls.email.value)
      .toBe('test@example.com');

    expect(getEmailInput().value)
      .toBe('test@example.com');
  });

  it('should disable email editing for registered users', () => {
    createComponent(registeredUser);

    expect(component.form.controls.email.disabled).toBe(true);
    expect(getEmailInput().disabled).toBe(true);
  });

  it('should display a lock icon for registered users', () => {
    createComponent(registeredUser);

    expect(
      fixture.nativeElement.querySelector('mat-icon[matSuffix]')
        ?.textContent
    ).toContain('lock_outline');
  });

  it('should allow registered users to submit without editing their email', () => {
    createComponent(registeredUser);

    component.form.patchValue({
      category: 'ACCOUNT_ISSUES',
      message: 'Please help me.'
    });

    fixture.detectChanges();

    expect(component.form.valid).toBe(true);
    expect(getSendButton().disabled).toBe(false);
  });

  // Anonymous users

  it('should allow anonymous users to enter their email', () => {
    createComponent();

    expect(component.user).toBeNull();

    expect(component.form.controls.email.enabled).toBe(true);
    expect(getEmailInput().disabled).toBe(false);
  });

  it('should not display the lock icon for anonymous users', () => {
    createComponent();

    expect(
      fixture.nativeElement.querySelector('mat-icon[matSuffix]')
    ).toBeNull();
  });

  // Email validation

  it('should require an email for anonymous users', () => {
    createComponent();

    component.form.controls.email.setValue('');

    expect(component.form.controls.email.hasError('required'))
      .toBe(true);
  });

  it.each([
    'invalid-email',
    'test@',
    '@example.com'
  ])('should reject invalid email: %s', email => {
    createComponent();

    component.form.controls.email.setValue(email);

    expect(component.form.controls.email.hasError('email'))
      .toBe(true);
  });

  it('should accept a valid email address', () => {
    createComponent();

    component.form.controls.email.setValue('valid@example.com');

    expect(component.form.controls.email.valid).toBe(true);
  });

  // Categories

  it('should provide all ten contact categories', () => {
    createComponent();

    expect(component.categories).toHaveLength(10);

    expect(component.categories.map(category => category.value))
      .toEqual([
        'ACCOUNT_ISSUES',
        'CONNECTION',
        'PLAYBACK_ISSUES',
        'ROOM_ISSUES',
        'PLAYLIST_ISSUES',
        'BUG_REPORT',
        'REPORT_A_USER',
        'FEATURE_REQUEST',
        'PRIVACY_n_SECURITY',
        'GENERAL_INQUIRY'
      ]);
  });

  it('should require a category', () => {
    createComponent();

    component.form.controls.category.setValue('');

    expect(component.form.controls.category.hasError('required'))
      .toBe(true);
  });

  it('should accept a selected category', () => {
    createComponent();

    component.form.controls.category.setValue('BUG_REPORT');

    expect(component.form.controls.category.valid).toBe(true);
  });

  // Message validation

  it('should require a message', () => {
    createComponent();

    component.form.controls.message.setValue('');

    expect(component.form.controls.message.hasError('required'))
      .toBe(true);
  });

  it('should accept a message containing exactly 50 characters', () => {
    createComponent();

    component.form.controls.message.setValue('A'.repeat(50));

    expect(component.form.controls.message.valid).toBe(true);
  });

  it('should reject a message longer than 50 characters', () => {
    createComponent();

    component.form.controls.message.setValue('A'.repeat(51));

    expect(component.form.controls.message.hasError('maxlength'))
      .toBe(true);
  });

  it.each([
    'Hello!',
    'Hello @admin',
    'Issue #123',
    'Price: 10€',
    'Hello 😀'
  ])('should reject disallowed characters: %s', message => {
    createComponent();

    component.form.controls.message.setValue(message);

    expect(component.form.controls.message.hasError('pattern'))
      .toBe(true);
  });

  it.each([
    'Hello world.',
    'Can you help me?',
    '¿Puedes ayudarme?',
    'Error 123',
    'First line\nSecond line'
  ])('should accept valid message: %s', message => {
    createComponent();

    component.form.controls.message.setValue(message);

    expect(component.form.controls.message.valid).toBe(true);
  });

  it('should reject messages containing only spaces', () => {
    createComponent();

    component.form.controls.message.setValue('     ');

    expect(component.form.controls.message.hasError('pattern'))
      .toBe(true);
  });

  it('should display the message character counter', () => {
    createComponent();

    component.form.controls.message.setValue('Hello');
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('mat-hint')
        ?.textContent?.trim()
    ).toBe('5/50');
  });

  // Invalid submission

  it('should not submit an invalid form', () => {
    createComponent();

    component.sendMessage();

    expect(contactServiceMock.sendMessage).not.toHaveBeenCalled();
    expect(dialogRefMock.close).not.toHaveBeenCalled();
  });

  it('should mark all fields as touched when submitting an invalid form', () => {
    createComponent();

    component.sendMessage();

    expect(component.form.controls.email.touched).toBe(true);
    expect(component.form.controls.category.touched).toBe(true);
    expect(component.form.controls.message.touched).toBe(true);
  });

  it('should show email validation feedback after an invalid submission', async () => {
    createComponent();

    component.sendMessage();
    fixture.detectChanges();

    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent)
      .toContain('Email is required');
  });

  // Successful submission

  it('should send a message from an anonymous user', () => {
    createComponent();

    fillValidForm();

    getSendButton().click();

    expect(contactServiceMock.sendMessage)
      .toHaveBeenCalledExactlyOnceWith({
        username: 'ANONYMOUS',
        email: 'anonymous@example.com',
        category: 'GENERAL_INQUIRY',
        message: 'I need help with Music Fever.'
      });
  });

  it('should send a message from a registered user', () => {
    createComponent(registeredUser);

    component.form.patchValue({
      category: 'BUG_REPORT',
      message: 'The application has an issue.'
    });

    component.sendMessage();

    expect(contactServiceMock.sendMessage)
      .toHaveBeenCalledExactlyOnceWith({
        username: 'Test user',
        email: 'test@example.com',
        category: 'BUG_REPORT',
        message: 'The application has an issue.'
      });
  });

  it('should use the registered email even though its control is disabled', () => {
    createComponent(registeredUser);

    component.form.patchValue({
      category: 'GENERAL_INQUIRY',
      message: 'Test message.'
    });

    component.sendMessage();

    expect(contactServiceMock.sendMessage)
      .toHaveBeenCalledWith(
        expect.objectContaining({
          username: 'Test user',
          email: 'test@example.com'
        })
      );
  });

  it('should trim the message before sending', () => {
  createComponent();

  component.form.patchValue({
    email: 'anonymous@example.com',
    category: 'GENERAL_INQUIRY',
    message: '  Hello world.  '
  });

  component.sendMessage();

  expect(contactServiceMock.sendMessage)
    .toHaveBeenCalledExactlyOnceWith({
      username: 'ANONYMOUS',
      email: 'anonymous@example.com',
      category: 'GENERAL_INQUIRY',
      message: 'Hello world.'
    });
  });

  it('should display a success notification after sending', () => {
    createComponent();
    fillValidForm();

    component.sendMessage();

    expect(snackBarMock.open)
      .toHaveBeenCalledExactlyOnceWith(
        'Message sent successfully!',
        'OK',
        { duration: 3000 }
      );
  });

  it('should close the dialog with true after a successful submission', () => {
    createComponent();
    fillValidForm();

    component.sendMessage();

    expect(dialogRefMock.close)
      .toHaveBeenCalledExactlyOnceWith(true);
  });

  // Pending requests

  it('should display Sending while the request is pending', () => {
    const response = new Subject<void>();

    contactServiceMock.sendMessage.mockReturnValue(
      response.asObservable()
    );

    createComponent();
    fillValidForm();

    component.sendMessage();
    fixture.detectChanges();

    expect(component.sending()).toBe(true);

    expect(getSendButton().textContent)
      .toContain('Sending...');

    expect(getSendButton().disabled).toBe(true);
    expect(getCancelButton().disabled).toBe(true);

    response.next();
    response.complete();

    fixture.detectChanges();

    expect(component.sending()).toBe(false);
  });

  it('should prevent multiple simultaneous submissions', () => {
    const response = new Subject<void>();

    contactServiceMock.sendMessage.mockReturnValue(
      response.asObservable()
    );

    createComponent();
    fillValidForm();

    component.sendMessage();
    component.sendMessage();

    expect(contactServiceMock.sendMessage)
      .toHaveBeenCalledTimes(1);

    response.next();
    response.complete();
  });

  it('should not close the dialog before the request succeeds', () => {
    const response = new Subject<void>();

    contactServiceMock.sendMessage.mockReturnValue(
      response.asObservable()
    );

    createComponent();
    fillValidForm();

    component.sendMessage();

    expect(dialogRefMock.close).not.toHaveBeenCalled();
    expect(snackBarMock.open).not.toHaveBeenCalled();

    response.next();
    response.complete();

    expect(dialogRefMock.close)
      .toHaveBeenCalledExactlyOnceWith(true);
  });

  // Errors

  it('should display an error when sending fails', () => {
    contactServiceMock.sendMessage.mockReturnValue(
      throwError(() => new Error('Send error'))
    );

    createComponent();
    fillValidForm();

    component.sendMessage();
    fixture.detectChanges();

    expect(component.error()).toBe(true);
    expect(component.sending()).toBe(false);

    expect(
      fixture.nativeElement.querySelector('.error-message')
        ?.textContent
    ).toContain('Unable to send your message. Please try again.');

    expect(dialogRefMock.close).not.toHaveBeenCalled();
    expect(snackBarMock.open).not.toHaveBeenCalled();
  });

  it('should allow retrying after a failed submission', () => {
    contactServiceMock.sendMessage
      .mockReturnValueOnce(
        throwError(() => new Error('Send error'))
      )
      .mockReturnValueOnce(of(undefined));

    createComponent();
    fillValidForm();

    component.sendMessage();

    expect(component.error()).toBe(true);
    expect(component.sending()).toBe(false);

    component.sendMessage();

    expect(contactServiceMock.sendMessage)
      .toHaveBeenCalledTimes(2);

    expect(component.error()).toBe(false);

    expect(dialogRefMock.close)
      .toHaveBeenCalledExactlyOnceWith(true);
  });

  // Cleanup

  it('should unsubscribe from pending requests when destroyed', () => {
    const response = new Subject<void>();

    contactServiceMock.sendMessage.mockReturnValue(
      response.asObservable()
    );

    createComponent();
    fillValidForm();

    component.sendMessage();

    expect(response.observed).toBe(true);

    fixture.destroy();

    expect(response.observed).toBe(false);

    response.next();
    response.complete();

    expect(dialogRefMock.close).not.toHaveBeenCalled();
    expect(snackBarMock.open).not.toHaveBeenCalled();
  });

  it('should reset sending when the component is destroyed', () => {
    const response = new Subject<void>();

    contactServiceMock.sendMessage.mockReturnValue(
      response.asObservable()
    );

    createComponent();
    fillValidForm();

    component.sendMessage();

    expect(component.sending()).toBe(true);

    fixture.destroy();

    expect(component.sending()).toBe(false);
  });
});

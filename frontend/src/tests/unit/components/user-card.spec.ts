
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { UserCard } from '../../../app/components/cards/user-card/user-card';
import { AdminUserDisplay } from '../../../app/model/user.model';

describe('UserCard', () => {
  let fixture: ComponentFixture<UserCard>;
  let component: UserCard;

  // Test user

  const user = {
    username: 'Test user',
    email: 'test@example.com',
    profilePicture: 'test-user.jpg',
    role: 'USER',
    musicProvider: 'SPOTIFY',
    accountCreatedDate: '2026-01-01',
    status: 'ACTIVE'
  } as AdminUserDisplay;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UserCard]
    }).compileComponents();

    fixture = TestBed.createComponent(UserCard);
    component = fixture.componentInstance;

    fixture.componentRef.setInput('user', user);
    fixture.detectChanges();
  });

  // Initialization

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should display the user information', () => {
    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelector('#main-name')?.textContent)
      .toContain('Test user');

    expect(element.querySelector('#secondary-text')?.textContent)
      .toContain('test@example.com');

    expect(element.querySelector('.user-date')?.textContent)
      .toContain('2026-01-01');

    expect(element.querySelector('.user-picture')?.getAttribute('src'))
      .toBe('test-user.jpg');
  });

  it('should update the displayed information when the user changes', () => {
    fixture.componentRef.setInput('user', {
      ...user,
      username: 'Second user',
      email: 'second@example.com',
      accountCreatedDate: '2026-06-01'
    });

    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelector('#main-name')?.textContent)
      .toContain('Second user');

    expect(element.querySelector('#secondary-text')?.textContent)
      .toContain('second@example.com');

    expect(element.querySelector('.user-date')?.textContent)
      .toContain('2026-06-01');
  });

  // Profile picture

  it('should display the profile picture when available', () => {
    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelector('.user-picture')).not.toBeNull();
    expect(element.querySelector('.participant-picture')).toBeNull();
  });

  it('should display the default avatar when the profile picture is null', () => {
    fixture.componentRef.setInput('user', {
      ...user,
      profilePicture: null
    });

    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelector('.user-picture')).toBeNull();
    expect(element.querySelector('.participant-picture')).not.toBeNull();

    expect(element.querySelector('.participant-picture')?.textContent)
      .toContain('person');
  });

  it('should restore the profile picture when the input changes', () => {
    fixture.componentRef.setInput('user', {
      ...user,
      profilePicture: null
    });

    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.participant-picture'))
      .not.toBeNull();

    fixture.componentRef.setInput('user', user);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.user-picture'))
      .not.toBeNull();

    expect(fixture.nativeElement.querySelector('.participant-picture'))
      .toBeNull();
  });

  // Roles

  it('should display the USER role', () => {
    const role = fixture.nativeElement.querySelector('.role-label');

    expect(role.textContent.trim()).toBe('User');
    expect(role.classList.contains('admin-role')).toBe(false);
  });

  it('should display the ADMIN role', () => {
    fixture.componentRef.setInput('user', {
      ...user,
      role: 'ADMIN'
    });

    fixture.detectChanges();

    const role = fixture.nativeElement.querySelector('.role-label');

    expect(role.textContent.trim()).toBe('Admin');
    expect(role.classList.contains('admin-role')).toBe(true);
  });

  it('should update the displayed role dynamically', () => {
    const role: HTMLElement =
      fixture.nativeElement.querySelector('.role-label');

    expect(role.textContent?.trim()).toBe('User');

    fixture.componentRef.setInput('user', {
      ...user,
      role: 'ADMIN'
    });

    fixture.detectChanges();

    expect(role.textContent?.trim()).toBe('Admin');
    expect(role.classList.contains('admin-role')).toBe(true);

    fixture.componentRef.setInput('user', user);
    fixture.detectChanges();

    expect(role.textContent?.trim()).toBe('User');
    expect(role.classList.contains('admin-role')).toBe(false);
  });

  // Music provider

  it('should display the connected music provider', () => {
    const status = fixture.nativeElement.querySelector('.music-status');

    expect(status.textContent).toContain('SPOTIFY');
    expect(status.classList.contains('connected')).toBe(true);
    expect(status.textContent).toContain('music_note');
  });

  it('should display Not connected when the music provider is null', () => {
    fixture.componentRef.setInput('user', {
      ...user,
      musicProvider: null
    });

    fixture.detectChanges();

    const status = fixture.nativeElement.querySelector('.music-status');

    expect(status.textContent).toContain('Not connected');
    expect(status.classList.contains('connected')).toBe(false);
  });

  it('should update the music connection state dynamically', () => {
    const status: HTMLElement =
      fixture.nativeElement.querySelector('.music-status');

    fixture.componentRef.setInput('user', {
      ...user,
      musicProvider: null
    });

    fixture.detectChanges();

    expect(status.classList.contains('connected')).toBe(false);

    fixture.componentRef.setInput('user', user);
    fixture.detectChanges();

    expect(status.classList.contains('connected')).toBe(true);
    expect(status.textContent).toContain('SPOTIFY');
  });

  // Account status

  it('should display the ACTIVE status', () => {
    const status = fixture.nativeElement.querySelector('.track-status');

    expect(status.textContent).toContain('Active');
    expect(status.classList.contains('available')).toBe(true);
    expect(status.classList.contains('blocked')).toBe(false);
  });

  it('should display the SUSPENDED status', () => {
    fixture.componentRef.setInput('user', {
      ...user,
      status: 'SUSPENDED'
    });

    fixture.detectChanges();

    const status = fixture.nativeElement.querySelector('.track-status');

    expect(status.textContent).toContain('Suspended');
    expect(status.classList.contains('available')).toBe(false);
    expect(status.classList.contains('blocked')).toBe(true);
  });

  it('should update the account status dynamically', () => {
    const status: HTMLElement =
      fixture.nativeElement.querySelector('.track-status');

    expect(status.classList.contains('available')).toBe(true);

    fixture.componentRef.setInput('user', {
      ...user,
      status: 'SUSPENDED'
    });

    fixture.detectChanges();

    expect(status.classList.contains('available')).toBe(false);
    expect(status.classList.contains('blocked')).toBe(true);

    fixture.componentRef.setInput('user', user);
    fixture.detectChanges();

    expect(status.classList.contains('available')).toBe(true);
    expect(status.classList.contains('blocked')).toBe(false);
  });

  // Administrator promotion

  it('should display Make Admin for regular users', () => {
    const button: HTMLButtonElement =
      fixture.nativeElement.querySelector('.make-admin-button');

    expect(button).not.toBeNull();
    expect(button.textContent).toContain('Make Admin');
    expect(button.disabled).toBe(false);
  });

  it('should hide Make Admin for administrators', () => {
    fixture.componentRef.setInput('user', {
      ...user,
      role: 'ADMIN'
    });

    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.make-admin-button'))
      .toBeNull();
  });

  it('should emit roleChanged when Make Admin is clicked', () => {
    const roleChangedMock = vi.fn();
    component.roleChanged.subscribe(roleChangedMock);

    const button: HTMLButtonElement =
      fixture.nativeElement.querySelector('.make-admin-button');

    button.click();

    expect(roleChangedMock)
      .toHaveBeenCalledExactlyOnceWith(user);
  });

  it('should emit the updated user when the input changes', () => {
    const updatedUser = {
      ...user,
      username: 'Second user'
    } as AdminUserDisplay;

    fixture.componentRef.setInput('user', updatedUser);
    fixture.detectChanges();

    const roleChangedMock = vi.fn();
    component.roleChanged.subscribe(roleChangedMock);

    fixture.nativeElement.querySelector('.make-admin-button').click();

    expect(roleChangedMock)
      .toHaveBeenCalledExactlyOnceWith(updatedUser);
  });

  it('should disable Make Admin while updating', () => {
    fixture.componentRef.setInput('updating', true);
    fixture.detectChanges();

    const button: HTMLButtonElement =
      fixture.nativeElement.querySelector('.make-admin-button');

    expect(button.disabled).toBe(true);
  });

  it('should not emit roleChanged while updating', () => {
    fixture.componentRef.setInput('updating', true);
    fixture.detectChanges();

    const roleChangedMock = vi.fn();
    component.roleChanged.subscribe(roleChangedMock);

    const button: HTMLButtonElement =
      fixture.nativeElement.querySelector('.make-admin-button');

    button.click();
    component.emitRoleChange();

    expect(roleChangedMock).not.toHaveBeenCalled();
  });

  it('should enable Make Admin after updating finishes', () => {
    fixture.componentRef.setInput('updating', true);
    fixture.detectChanges();

    const button: HTMLButtonElement =
      fixture.nativeElement.querySelector('.make-admin-button');

    expect(button.disabled).toBe(true);

    fixture.componentRef.setInput('updating', false);
    fixture.detectChanges();

    expect(button.disabled).toBe(false);
  });

  it('should not emit roleChanged for an administrator', () => {
    fixture.componentRef.setInput('user', {
      ...user,
      role: 'ADMIN'
    });

    fixture.detectChanges();

    const roleChangedMock = vi.fn();
    component.roleChanged.subscribe(roleChangedMock);

    component.emitRoleChange();

    expect(roleChangedMock).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('.make-admin-button'))
      .toBeNull();
  });
});
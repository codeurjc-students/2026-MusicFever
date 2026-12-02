import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { vi } from 'vitest';

import { RestrictedAccess } from '../../../app/components/restricted-access/restricted-access';

describe('RestrictedAccess', () => {
  let fixture: ComponentFixture<RestrictedAccess>;
  let component: RestrictedAccess;

  // RouterMock
  const routerMock = {
    url: '/player',
    navigate: vi.fn()
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    await TestBed.configureTestingModule({
      imports: [RestrictedAccess],
      providers: [{
        provide: Router,
        useValue: routerMock
      }]
    }).compileComponents();

    fixture = TestBed.createComponent(RestrictedAccess);
    component = fixture.componentInstance;

    fixture.detectChanges();
  });

  it('should display the restricted access information', () => {
    const element = fixture.nativeElement;

    expect(element.querySelector('.lock-icon').textContent)
      .toContain('lock_outline');

    expect(element.querySelector('h3').textContent)
      .toContain('Unlock this feature');

    expect(element.querySelector('.description').textContent)
      .toContain('Log in or create an account to enjoy the full Music Fever experience.');

    const buttons = element.querySelectorAll('button');

    expect(buttons.length)
      .toBe(2);

    expect(buttons[0].textContent)
      .toContain('Log in');

    expect(buttons[1].textContent)
      .toContain('Create account');
  });

  it('should navigate to login when clicked', () => {
    const button = fixture.nativeElement.querySelectorAll('button')[0];

    button.click();

    expect(routerMock.navigate)
      .toHaveBeenCalledWith(['/login'], {
        queryParams: {
          returnUrl: '/player'
        }
      });

    expect(routerMock.navigate)
      .toHaveBeenCalledTimes(1);
  });

  it('should navigate to registration when clicked', () => {
    const button = fixture.nativeElement.querySelectorAll('button')[1];

    button.click();

    expect(routerMock.navigate)
      .toHaveBeenCalledWith(['/register'], {
        queryParams: {
          returnUrl: '/player'
        }
      });

    expect(routerMock.navigate)
      .toHaveBeenCalledTimes(1);
  });

  it('should preserve the current route when navigating to login', () => {
    routerMock.url = '/create-playlist';

    const button = fixture.nativeElement.querySelectorAll('button')[0];

    button.click();

    expect(routerMock.navigate)
      .toHaveBeenCalledWith(['/login'], {
        queryParams: {
          returnUrl: '/create-playlist'
        }
      });

    routerMock.url = '/player';
  });

  it('should preserve the current route when navigating to registration', () => {
    routerMock.url = '/create-playlist';

    const button = fixture.nativeElement.querySelectorAll('button')[1];

    button.click();

    expect(routerMock.navigate)
      .toHaveBeenCalledWith(['/register'], {
        queryParams: {
          returnUrl: '/create-playlist'
        }
      });

    routerMock.url = '/player';
  });
});
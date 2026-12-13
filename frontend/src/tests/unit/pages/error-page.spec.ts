
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { vi } from 'vitest';

import { ErrorPage } from '../../../app/pages/error/error';

describe('ErrorPage', () => {
  let fixture: ComponentFixture<ErrorPage>;
  let component: ErrorPage;

  // RouterMock
  const routerMock = {
    navigate: vi.fn()
  };

  // ActivatedRouteMock
  const routeMock = {
    snapshot: {
      queryParamMap: convertToParamMap({})
    }
  };

  const createComponent = (error?: string) => {
    routeMock.snapshot.queryParamMap = convertToParamMap(
      error === undefined ? {} : { error }
    );

    fixture = TestBed.createComponent(ErrorPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    routeMock.snapshot.queryParamMap = convertToParamMap({});

    await TestBed.configureTestingModule({
      imports: [ErrorPage],
      providers: [
        {
          provide: Router,
          useValue: routerMock
        },
        {
          provide: ActivatedRoute,
          useValue: routeMock
        }
      ]
    }).compileComponents();
  });

  // General display

  it('should display the error page images', () => {
    createComponent('404');

    const element = fixture.nativeElement;

    expect(element.querySelector('.broken-disc').getAttribute('src'))
      .toBe('/broken_disc_icon.png');

    expect(element.querySelector('.broken-disc').getAttribute('alt'))
      .toBe('vinyl-disc');

    expect(element.querySelector('.logo').getAttribute('src'))
      .toBe('/logo.png');

    expect(element.querySelector('.logo').getAttribute('alt'))
      .toBe('Music Fever logo');
  });

  it('should display the back to home button', () => {
    createComponent('404');

    const button = fixture.nativeElement.querySelector('.purple-btn');

    expect(button).not.toBeNull();

    expect(button.textContent)
      .toContain('Back to home');

    expect(button.querySelector('mat-icon').textContent)
      .toContain('arrow_back');
  });

  // Error responses

  it('should display the 404 error information', () => {
    createComponent('404');

    const element = fixture.nativeElement;

    expect(element.querySelector('#error-number').textContent)
      .toContain('404');

    expect(element.querySelector('#error-name').textContent)
      .toContain('Page Not Found');

    expect(element.querySelector('#error-song').textContent)
      .toContain("I still haven't found what I'm looking for");

    expect(element.querySelector('#error-artist').textContent)
      .toContain('U2');

    expect(element.querySelector('.description').textContent)
      .toContain("The page you're looking for doesn't exist or may have been moved.");
  });

  it('should display the 409 error information', () => {
    createComponent('409');

    const element = fixture.nativeElement;

    expect(element.querySelector('#error-number').textContent)
      .toContain('409');

    expect(element.querySelector('#error-name').textContent)
      .toContain('Conflict');

    expect(element.querySelector('#error-song').textContent)
      .toContain('Bad Blood');

    expect(element.querySelector('#error-artist').textContent)
      .toContain('Taylor Swift');

    expect(element.querySelector('.description').textContent)
      .toContain('Your Spotify account is not connected or needs to be reconnected.');
  });

  it('should display the 500 error information', () => {
    createComponent('500');

    const element = fixture.nativeElement;

    expect(element.querySelector('#error-number').textContent)
      .toContain('500');

    expect(element.querySelector('#error-name').textContent)
      .toContain('Internal Server Error');

    expect(element.querySelector('#error-song').textContent)
      .toContain('Oops!... I did it again');

    expect(element.querySelector('#error-artist').textContent)
      .toContain('Britney Spears');

    expect(element.querySelector('.description').textContent)
      .toContain('Something went wrong on our side. Please try again in a moment.');
  });

  it('should display the 502 error information', () => {
    createComponent('502');

    const element = fixture.nativeElement;

    expect(element.querySelector('#error-number').textContent)
      .toContain('502');

    expect(element.querySelector('#error-name').textContent)
      .toContain('Bad Gateway');

    expect(element.querySelector('#error-song').textContent)
      .toContain('The Sound of Silence');

    expect(element.querySelector('#error-artist').textContent)
      .toContain('Simon & Garfunkel');

    expect(element.querySelector('.description').textContent)
      .toContain("We're having trouble connecting to Spotify. Please try again later.");
  });

  // Default error

  it('should display the 404 error when no error parameter is provided', () => {
    createComponent();

    expect(component.errorNumber)
      .toBe('');

    expect(component.errorResponse().number)
      .toBe('404');

    expect(fixture.nativeElement.querySelector('#error-name').textContent)
      .toContain('Page Not Found');
  });

  it('should display the 404 error for an unknown error code', () => {
    createComponent('999');

    expect(component.errorNumber)
      .toBe('999');

    expect(component.errorResponse().number)
      .toBe('404');

    const element = fixture.nativeElement;

    expect(element.querySelector('#error-number').textContent)
      .toContain('404');

    expect(element.querySelector('#error-name').textContent)
      .toContain('Page Not Found');
  });

  it('should display the 404 error for an empty error parameter', () => {
    createComponent('');

    expect(component.errorNumber)
      .toBe('');

    expect(component.errorResponse().number)
      .toBe('404');
  });

  // Navigation

  it('should navigate to home when the button is clicked', () => {
    createComponent('404');

    const button = fixture.nativeElement.querySelector('.purple-btn');

    button.click();

    expect(routerMock.navigate)
      .toHaveBeenCalledWith(['/home']);

    expect(routerMock.navigate)
      .toHaveBeenCalledTimes(1);
  });

  it('should navigate to home from any error page', () => {
    createComponent('500');

    component.goToHome();

    expect(routerMock.navigate)
      .toHaveBeenCalledWith(['/home']);

    expect(routerMock.navigate)
      .toHaveBeenCalledTimes(1);
  });
});
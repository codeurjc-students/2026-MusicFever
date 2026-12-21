
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { vi } from 'vitest';
import { ContactRequest, ContactService } from '../../app/services/contact.services';


describe('ContactService Integration', () => {
  let service: ContactService;
  let httpMock: HttpTestingController;

  const apiUrl = 'https://127.0.0.1:8443/api/v1/inbox';

  const contactRequest: ContactRequest = {
    username: 'Test user',
    email: 'test@example.com',
    category: 'GENERAL_INQUIRY',
    message: 'I need help with Music Fever.'
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(ContactService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  // Initialization

  it('should create', () => {
    expect(service).toBeTruthy();
  });

  // HTTP request

  it('should send a POST request to the inbox endpoint', () => {
    service.sendMessage(contactRequest).subscribe();

    const request = httpMock.expectOne(apiUrl);

    expect(request.request.method).toBe('POST');

    request.flush(null);
  });

  it('should send the complete contact request in the body', () => {
    service.sendMessage(contactRequest).subscribe();

    const request = httpMock.expectOne(apiUrl);

    expect(request.request.body).toEqual({
      username: 'Test user',
      email: 'test@example.com',
      category: 'GENERAL_INQUIRY',
      message: 'I need help with Music Fever.'
    });

    request.flush(null);
  });

  it('should include credentials in the request', () => {
    service.sendMessage(contactRequest).subscribe();

    const request = httpMock.expectOne(apiUrl);

    expect(request.request.withCredentials).toBe(true);

    request.flush(null);
  });

  it('should send the request as JSON', () => {
    service.sendMessage(contactRequest).subscribe();

    const request = httpMock.expectOne(apiUrl);

    expect(request.request.serializeBody())
      .toBe(JSON.stringify(contactRequest));

    request.flush(null);
  });

  // Registered users

  it('should send a message from a registered user', () => {
    const responseMock = vi.fn();

    service.sendMessage(contactRequest).subscribe(responseMock);

    const request = httpMock.expectOne(apiUrl);

    expect(request.request.body.username).toBe('Test user');
    expect(request.request.body.email).toBe('test@example.com');

    request.flush(null);

    expect(responseMock).toHaveBeenCalledTimes(1);
  });

  // Anonymous users

  it('should send a message from an anonymous user', () => {
    const anonymousRequest: ContactRequest = {
      username: 'ANONYMOUS',
      email: 'anonymous@example.com',
      category: 'BUG_REPORT',
      message: 'The application has an issue.'
    };

    service.sendMessage(anonymousRequest).subscribe();

    const request = httpMock.expectOne(apiUrl);

    expect(request.request.method).toBe('POST');
    expect(request.request.withCredentials).toBe(true);
    expect(request.request.body).toEqual(anonymousRequest);

    request.flush(null);
  });

  // Categories

  it.each([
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
  ])('should send messages with category %s', category => {
    const body: ContactRequest = {
      ...contactRequest,
      category
    };

    service.sendMessage(body).subscribe();

    const request = httpMock.expectOne(apiUrl);

    expect(request.request.body.category).toBe(category);

    request.flush(null);
  });

  // Successful response

  it('should complete successfully when the backend responds with 200', () => {
    const responseMock = vi.fn();
    const completeMock = vi.fn();

    service.sendMessage(contactRequest).subscribe({
      next: responseMock,
      complete: completeMock
    });

    const request = httpMock.expectOne(apiUrl);

    request.flush(null, {
      status: 200,
      statusText: 'OK'
    });

    expect(responseMock).toHaveBeenCalledExactlyOnceWith(null);
    expect(completeMock).toHaveBeenCalledTimes(1);
  });

  it('should complete successfully when the backend responds with 201', () => {
    const responseMock = vi.fn();
    const completeMock = vi.fn();

    service.sendMessage(contactRequest).subscribe({
      next: responseMock,
      complete: completeMock
    });

    const request = httpMock.expectOne(apiUrl);

    request.flush(null, {
      status: 201,
      statusText: 'Created'
    });

    expect(responseMock).toHaveBeenCalledTimes(1);
    expect(completeMock).toHaveBeenCalledTimes(1);
  });

  it('should not send the HTTP request until subscribed', () => {
    const result = service.sendMessage(contactRequest);

    httpMock.expectNone(apiUrl);

    result.subscribe();

    const request = httpMock.expectOne(apiUrl);

    request.flush(null);
  });

  // HTTP errors

  it.each([
    [400, 'Bad Request'],
    [401, 'Unauthorized'],
    [403, 'Forbidden'],
    [500, 'Internal Server Error']
  ])(
    'should propagate HTTP %i errors',
    (status, statusText) => {
      const errorMock = vi.fn();

      service.sendMessage(contactRequest).subscribe({
        error: errorMock
      });

      const request = httpMock.expectOne(apiUrl);

      request.flush(
        { message: statusText },
        { status, statusText }
      );

      expect(errorMock).toHaveBeenCalledTimes(1);

      const error = errorMock.mock.calls[0][0] as HttpErrorResponse;

      expect(error).toBeInstanceOf(HttpErrorResponse);
      expect(error.status).toBe(status);
      expect(error.statusText).toBe(statusText);
    }
  );

  it('should propagate a network error', () => {
    const errorMock = vi.fn();

    service.sendMessage(contactRequest).subscribe({
      error: errorMock
    });

    const request = httpMock.expectOne(apiUrl);

    request.error(new ProgressEvent('error'));

    expect(errorMock).toHaveBeenCalledTimes(1);

    const error = errorMock.mock.calls[0][0] as HttpErrorResponse;

    expect(error.status).toBe(0);
  });

  // Multiple requests

  it('should allow independent contact requests', () => {
    const firstRequest: ContactRequest = {
      ...contactRequest,
      message: 'First message'
    };

    const secondRequest: ContactRequest = {
      ...contactRequest,
      message: 'Second message'
    };

    const firstResponseMock = vi.fn();
    const secondResponseMock = vi.fn();

    service.sendMessage(firstRequest).subscribe(firstResponseMock);
    service.sendMessage(secondRequest).subscribe(secondResponseMock);

    const requests = httpMock.match(apiUrl);

    expect(requests).toHaveLength(2);

    expect(requests[0].request.body).toEqual(firstRequest);
    expect(requests[1].request.body).toEqual(secondRequest);

    requests[0].flush(null);
    requests[1].flush(null);

    expect(firstResponseMock).toHaveBeenCalledTimes(1);
    expect(secondResponseMock).toHaveBeenCalledTimes(1);
  });
});
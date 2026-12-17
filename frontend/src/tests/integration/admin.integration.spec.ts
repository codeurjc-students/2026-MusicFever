
import { TestBed } from '@angular/core/testing';
import {
  provideHttpClient
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { vi } from 'vitest';
import { AdminService } from '../../app/services/admin.services';
import { AdminOverview, UserOverview } from '../../app/model/overview.model';
import { InboxPage } from '../../app/model/inbox.model';
import { UserPage } from '../../app/model/user.model';
import { ModTrackPage } from '../../app/model/track.model';

describe('AdminService Integration', () => {
  let service: AdminService;
  let httpMock: HttpTestingController;

  const apiUrl = 'https://127.0.0.1:8443/api/v1/admin';

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(AdminService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  // Administration overview

  it('should retrieve the administration overview', () => {
    const overview = {
      registeredUsers: 100,
      blockedTracks: 12,
      unreadMessages: 8,
      activeRooms: 5
    } as AdminOverview;

    const responseMock = vi.fn();

    service.getAdminOverview().subscribe(responseMock);

    const request = httpMock.expectOne(`${apiUrl}/overview`);

    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBe(true);

    request.flush(overview);

    expect(responseMock).toHaveBeenCalledExactlyOnceWith(overview);
  });

  // Inbox

  it('should retrieve all inbox messages without sending the ALL filter', () => {
    const response = {
      content: [],
      totalElements: 0
    } as unknown as InboxPage;

    const responseMock = vi.fn();

    service.getInbox({
      filter: 'ALL',
      page: 0,
      size: 10
    }).subscribe(responseMock);

    const request = httpMock.expectOne(
      req => req.url === `${apiUrl}/inbox`
    );

    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBe(true);

    expect(request.request.params.get('page')).toBe('0');
    expect(request.request.params.get('size')).toBe('10');
    expect(request.request.params.has('filter')).toBe(false);

    request.flush(response);

    expect(responseMock).toHaveBeenCalledExactlyOnceWith(response);
  });

  it('should retrieve unread inbox messages', () => {
    service.getInbox({
      filter: 'UNREAD',
      page: 1,
      size: 5
    }).subscribe();

    const request = httpMock.expectOne(
      req => req.url === `${apiUrl}/inbox`
    );

    expect(request.request.params.get('filter')).toBe('UNREAD');
    expect(request.request.params.get('page')).toBe('1');
    expect(request.request.params.get('size')).toBe('5');

    request.flush({
      content: [],
      totalElements: 0
    });
  });

  it('should retrieve resolved inbox messages', () => {
    service.getInbox({
      filter: 'RESOLVED',
      page: 2,
      size: 20
    }).subscribe();

    const request = httpMock.expectOne(
      req => req.url === `${apiUrl}/inbox`
    );

    expect(request.request.params.get('filter')).toBe('RESOLVED');
    expect(request.request.params.get('page')).toBe('2');
    expect(request.request.params.get('size')).toBe('20');

    request.flush({
      content: [],
      totalElements: 0
    });
  });

  // Users overview

  it('should retrieve the users overview', () => {
    const overview = {
      totalUsers: 100,
      activeUsers: 90,
      suspendedUsers: 10,
      administrators: 3
    } as UserOverview;

    const responseMock = vi.fn();

    service.getUsersOverview().subscribe(responseMock);

    const request = httpMock.expectOne(`${apiUrl}/overview/users`);

    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBe(true);

    request.flush(overview);

    expect(responseMock).toHaveBeenCalledExactlyOnceWith(overview);
  });

  // Users

  it('should retrieve all users without optional filters', () => {
    const response = {
      content: [],
      totalElements: 0
    } as unknown as UserPage;

    const responseMock = vi.fn();

    service.getUsers({
      search: '',
      role: 'ALL',
      status: 'ALL',
      page: 0,
      size: 10
    }).subscribe(responseMock);

    const request = httpMock.expectOne(
      req => req.url === `${apiUrl}/users`
    );

    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBe(true);

    expect(request.request.params.get('search')).toBe('');
    expect(request.request.params.get('page')).toBe('0');
    expect(request.request.params.get('size')).toBe('10');

    expect(request.request.params.has('role')).toBe(false);
    expect(request.request.params.has('status')).toBe(false);

    request.flush(response);

    expect(responseMock).toHaveBeenCalledExactlyOnceWith(response);
  });

  it('should retrieve users filtered by role', () => {
    service.getUsers({
      search: '',
      role: 'ADMIN',
      status: 'ALL',
      page: 1,
      size: 5
    }).subscribe();

    const request = httpMock.expectOne(
      req => req.url === `${apiUrl}/users`
    );

    expect(request.request.params.get('role')).toBe('ADMIN');
    expect(request.request.params.has('status')).toBe(false);
    expect(request.request.params.get('page')).toBe('1');
    expect(request.request.params.get('size')).toBe('5');

    request.flush({
      content: [],
      totalElements: 0
    });
  });

  it('should retrieve users filtered by account status', () => {
    service.getUsers({
      search: '',
      role: 'ALL',
      status: 'SUSPENDED',
      page: 0,
      size: 20
    }).subscribe();

    const request = httpMock.expectOne(
      req => req.url === `${apiUrl}/users`
    );

    expect(request.request.params.has('role')).toBe(false);
    expect(request.request.params.get('status')).toBe('SUSPENDED');
    expect(request.request.params.get('size')).toBe('20');

    request.flush({
      content: [],
      totalElements: 0
    });
  });

  it('should combine search, role, status and pagination', () => {
    service.getUsers({
      search: 'test@example.com',
      role: 'USER',
      status: 'ACTIVE',
      page: 3,
      size: 50
    }).subscribe();

    const request = httpMock.expectOne(
      req => req.url === `${apiUrl}/users`
    );

    expect(request.request.params.get('search'))
      .toBe('test@example.com');

    expect(request.request.params.get('role')).toBe('USER');
    expect(request.request.params.get('status')).toBe('ACTIVE');
    expect(request.request.params.get('page')).toBe('3');
    expect(request.request.params.get('size')).toBe('50');

    request.flush({
      content: [],
      totalElements: 0
    });
  });

  // Track moderation

  it('should retrieve all moderation tracks without the ALL filter', () => {
    const response = {
      content: [],
      totalElements: 0
    } as unknown as ModTrackPage;

    const responseMock = vi.fn();

    service.getModerationTracks('', 'ALL', 0, 10)
      .subscribe(responseMock);

    const request = httpMock.expectOne(
      req => req.url === `${apiUrl}/tracks`
    );

    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBe(true);

    expect(request.request.params.get('search')).toBe('');
    expect(request.request.params.get('page')).toBe('0');
    expect(request.request.params.get('size')).toBe('10');
    expect(request.request.params.has('filter')).toBe(false);

    request.flush(response);

    expect(responseMock).toHaveBeenCalledExactlyOnceWith(response);
  });

  it('should retrieve available moderation tracks', () => {
    service.getModerationTracks('Blinding Lights', 'AVAILABLE', 1, 5)
      .subscribe();

    const request = httpMock.expectOne(
      req => req.url === `${apiUrl}/tracks`
    );

    expect(request.request.params.get('search'))
      .toBe('Blinding Lights');

    expect(request.request.params.get('filter')).toBe('AVAILABLE');
    expect(request.request.params.get('page')).toBe('1');
    expect(request.request.params.get('size')).toBe('5');

    request.flush({
      content: [],
      totalElements: 0
    });
  });

  it('should retrieve blocked moderation tracks', () => {
    service.getModerationTracks('', 'BLOCKED', 2, 20)
      .subscribe();

    const request = httpMock.expectOne(
      req => req.url === `${apiUrl}/tracks`
    );

    expect(request.request.params.get('filter')).toBe('BLOCKED');
    expect(request.request.params.get('page')).toBe('2');
    expect(request.request.params.get('size')).toBe('20');

    request.flush({
      content: [],
      totalElements: 0
    });
  });

  // Change track status

  it('should send a POST request to change a track status', () => {
    const responseMock = vi.fn();

    service.changeTrackStatus(15, true).subscribe(responseMock);

    const request = httpMock.expectOne(`${apiUrl}/track/15`);

    expect(request.request.method).toBe('POST');
    expect(request.request.withCredentials).toBe(true);
    expect(request.request.body).toBeNull();

    request.flush(null);

    expect(responseMock).toHaveBeenCalledTimes(1);
  });

  it('should use the same endpoint when unblocking a track', () => {
    service.changeTrackStatus(15, false).subscribe();

    const request = httpMock.expectOne(`${apiUrl}/track/15`);

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toBeNull();

    request.flush(null);
  });

  // Administrator promotion

  it('should send a POST request to promote a user', () => {
    const responseMock = vi.fn();

    service.makeAdmin(25).subscribe(responseMock);

    const request = httpMock.expectOne(`${apiUrl}/user/25`);

    expect(request.request.method).toBe('POST');
    expect(request.request.withCredentials).toBe(true);
    expect(request.request.body).toBeNull();

    request.flush(null);

    expect(responseMock).toHaveBeenCalledTimes(1);
  });

  // Mark message as read

  it('should send a POST request to mark a message as read', () => {
    const responseMock = vi.fn();

    service.markAsRead(8).subscribe(responseMock);

    const request = httpMock.expectOne(`${apiUrl}/inbox/8/read`);

    expect(request.request.method).toBe('POST');
    expect(request.request.withCredentials).toBe(true);
    expect(request.request.body).toBeNull();

    request.flush(null);

    expect(responseMock).toHaveBeenCalledTimes(1);
  });

  // Mark message as resolved

  it('should send a POST request to resolve a message', () => {
    const responseMock = vi.fn();

    service.markAsResolved(8).subscribe(responseMock);

    const request = httpMock.expectOne(`${apiUrl}/inbox/8/resolved`);

    expect(request.request.method).toBe('POST');
    expect(request.request.withCredentials).toBe(true);
    expect(request.request.body).toBeNull();

    request.flush(null);

    expect(responseMock).toHaveBeenCalledTimes(1);
  });

  // HTTP errors

  it('should propagate a 403 error when the user has no admin permissions', () => {
    const errorMock = vi.fn();

    service.getAdminOverview().subscribe({
      error: errorMock
    });

    const request = httpMock.expectOne(`${apiUrl}/overview`);

    request.flush(
      { message: 'Forbidden' },
      {
        status: 403,
        statusText: 'Forbidden'
      }
    );

    expect(errorMock).toHaveBeenCalledTimes(1);
    expect(errorMock.mock.calls[0][0].status).toBe(403);
  });

  it('should propagate a 401 error when unauthenticated', () => {
    const errorMock = vi.fn();

    service.getUsers({
      search: '',
      role: 'ALL',
      status: 'ALL',
      page: 0,
      size: 10
    }).subscribe({
      error: errorMock
    });

    const request = httpMock.expectOne(
      req => req.url === `${apiUrl}/users`
    );

    request.flush(
      { message: 'Unauthorized' },
      {
        status: 401,
        statusText: 'Unauthorized'
      }
    );

    expect(errorMock).toHaveBeenCalledTimes(1);
    expect(errorMock.mock.calls[0][0].status).toBe(401);
  });

  it('should propagate a 500 error from the backend', () => {
    const errorMock = vi.fn();

    service.getModerationTracks('', 'ALL', 0, 10)
      .subscribe({
        error: errorMock
      });

    const request = httpMock.expectOne(
      req => req.url === `${apiUrl}/tracks`
    );

    request.flush(
      { message: 'Internal Server Error' },
      {
        status: 500,
        statusText: 'Internal Server Error'
      }
    );

    expect(errorMock).toHaveBeenCalledTimes(1);
    expect(errorMock.mock.calls[0][0].status).toBe(500);
  });
});
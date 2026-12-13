
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  UrlTree
} from '@angular/router';
import { of, throwError, firstValueFrom } from 'rxjs';
import { vi } from 'vitest';

import { authGuard } from '../../app/guards/auth-guard';
import { AuthService } from '../../app/services/auth.services';

describe('authGuard', () => {
  const routerMock = {
    createUrlTree: vi.fn()
  };

  const authServiceMock = {
    getCurrentUser: vi.fn()
  };

  const route = {} as ActivatedRouteSnapshot;

  const createState = (url: string): RouterStateSnapshot =>
    ({ url } as RouterStateSnapshot);

  const executeGuard = (url: string) =>
    TestBed.runInInjectionContext(() =>
      authGuard(route, createState(url))
    );

  beforeEach(() => {
    vi.clearAllMocks();

    TestBed.configureTestingModule({
      providers: [
        {
          provide: AuthService,
          useValue: authServiceMock
        },
        {
          provide: Router,
          useValue: routerMock
        }
      ]
    });
  });

  it('should allow access when the user is authenticated', async () => {
    const user = {
      username: 'Test user',
      profilePicture: {
        width: 100,
        height: 100,
        url: 'test-user.jpg'
      }
    };

    authServiceMock.getCurrentUser.mockReturnValue(of(user));

    const result = await firstValueFrom(
      executeGuard('/profile') as ReturnType<typeof of>
    );

    expect(result).toBe(true);

    expect(authServiceMock.getCurrentUser)
      .toHaveBeenCalledTimes(1);

    expect(routerMock.createUrlTree)
      .not.toHaveBeenCalled();
  });

  it('should redirect to login when the user is not authenticated', async () => {
    const loginTree = {} as UrlTree;

    authServiceMock.getCurrentUser.mockReturnValue(of(null));
    routerMock.createUrlTree.mockReturnValue(loginTree);

    const result = await firstValueFrom(
      executeGuard('/profile') as ReturnType<typeof of>
    );

    expect(result).toBe(loginTree);

    expect(routerMock.createUrlTree)
      .toHaveBeenCalledWith(['/login'], {
        queryParams: {
          returnUrl: '/profile'
        }
      });

    expect(routerMock.createUrlTree)
      .toHaveBeenCalledTimes(1);
  });

  it('should preserve the requested URL when redirecting to login', async () => {
    const loginTree = {} as UrlTree;

    authServiceMock.getCurrentUser.mockReturnValue(of(null));
    routerMock.createUrlTree.mockReturnValue(loginTree);

    const result = await firstValueFrom(
      executeGuard('/rooms/ABC123?tab=queue') as ReturnType<typeof of>
    );

    expect(result).toBe(loginTree);

    expect(routerMock.createUrlTree)
      .toHaveBeenCalledWith(['/login'], {
        queryParams: {
          returnUrl: '/rooms/ABC123?tab=queue'
        }
      });
  });

  it('should propagate authentication errors', async () => {
    const error = new Error('Authentication error');

    authServiceMock.getCurrentUser.mockReturnValue(
      throwError(() => error)
    );

    await expect(
      firstValueFrom(
        executeGuard('/profile') as ReturnType<typeof of>
      )
    ).rejects.toThrow('Authentication error');

    expect(routerMock.createUrlTree)
      .not.toHaveBeenCalled();
  });
});

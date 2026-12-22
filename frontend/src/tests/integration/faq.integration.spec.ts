import { Component, input, output, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse, HttpInterceptorFn, HttpResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { firstValueFrom, from } from 'rxjs';
import { vi } from 'vitest';

import { Faq, FaqPage } from '../../app/model/faq.model';
import { FaqService } from '../../app/services/faq.services';
import { FaqUI } from '../../app/pages/faq/faq';
import { AuthService } from '../../app/services/auth.services';
import { FaqCard } from '../../app/components/cards/faq-card/faq-card';

// Child component stub
@Component({
  selector: 'app-faq-card',
  standalone: true,
  template: `
    @if (faq(); as item) {
      <p class="question">{{ item.question }}</p>
      <p class="answer">{{ item.answer }}</p>
    }
  `
})
class FaqCardStub {
  faq = input.required<Faq | null>();
  mode = input.required<boolean>();

  saveFaq = output<Omit<Faq, 'id'>>();
  removeFaq = output<number>();
}

describe('FaqService integration test', () => {
  let fixture: ComponentFixture<FaqUI>;
  let component: FaqUI;
  let faqService: FaqService;

  const apiUrl = 'https://127.0.0.1:8443/api/v1';

  // Administrator created by the system profile
  const adminEmail = 'faq-test-admin@example.com';
  const adminPassword = 'FaqTest123!';

  let authCookies = '';
  let xsrfToken = '';

  // AuthServiceMock: only used for rendering the UI
  const authServiceMock = {
    currentUser: signal({
      username: 'Integration admin',
      isAdmin: true
    })
  };

  // Cookie management

  const updateCookies = (response: Response): void => {
    const cookieMap = new Map<string, string>();

    authCookies.split('; ').forEach(cookie => {
        const separator = cookie.indexOf('=');

        if (separator !== -1) {
        cookieMap.set(
            cookie.substring(0, separator),
            cookie.substring(separator + 1)
        );
        }
    });

    response.headers.getSetCookie().forEach(cookie => {
        const pair = cookie.split(';')[0];
        const separator = pair.indexOf('=');

        if (separator === -1) return;

        const name = pair.substring(0, separator);
        const value = pair.substring(separator + 1);

        const expired =
        /Max-Age=0(?:;|$)/i.test(cookie) ||
        value === '';

        if (expired) {
        cookieMap.delete(name);
        } else {
        cookieMap.set(name, value);
        }
    });

    authCookies = Array.from(cookieMap.entries())
        .map(([name, value]) => `${name}=${value}`)
        .join('; ');
  };

  // CSRF token management

  const getCsrfToken = async (): Promise<void> => {
    const response = await fetch(`${apiUrl}/auth/csrf`, {
        method: 'GET',
        headers: authCookies
        ? { Cookie: authCookies }
        : {}
    });

    if (!response.ok) {
        throw new Error(
        `Could not obtain CSRF token: ${response.status}`
        );
    }

    updateCookies(response);

    const body: {
        headerName: string;
        parameterName: string;
        token: string;
    } = await response.json();

    xsrfToken = body.token;

    expect(xsrfToken).toBeTruthy();
  };

  // Forward HttpClient requests to the real REST API

  const apiInterceptor: HttpInterceptorFn = (req, next) => {
    if (!req.url.startsWith(`${apiUrl}/faqs`)) {
      return next(req);
    }

    return from((async () => {
        if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
            await getCsrfToken();
        }

        const headers = new Headers();

      req.headers.keys().forEach(key => {
        const values = req.headers.getAll(key);

        values?.forEach(value => {
          headers.append(key, value);
        });
      });

      if (authCookies) {
        headers.set('Cookie', authCookies);
      }

      if (xsrfToken && req.method !== 'GET') {
        headers.set('X-XSRF-TOKEN', xsrfToken);
      }

      if (req.body !== null) {
        headers.set('Content-Type', 'application/json');
      }

      const response = await fetch(req.urlWithParams, {
        method: req.method,
        headers,
        body: req.body === null
          ? undefined
          : JSON.stringify(req.body)
      });

      updateCookies(response);

      const text = await response.text();

      let body: unknown = null;

      if (text) {
        try {
          body = JSON.parse(text);
        } catch {
          body = text;
        }
      }

      if (!response.ok) {
        throw new HttpErrorResponse({
          error: body,
          status: response.status,
          statusText: response.statusText,
          url: req.urlWithParams
        });
      }

      return new HttpResponse({
        body,
        status: response.status,
        url: req.urlWithParams
      });
    })());
  };

  // Authenticate with the administrator in the test database

  const loginAdmin = async (): Promise<void> => {
    await getCsrfToken();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };

    if (authCookies) {
      headers['Cookie'] = authCookies;
    }

    if (xsrfToken) {
      headers['X-XSRF-TOKEN'] = xsrfToken;
    }

    const response = await fetch(`${apiUrl}/auth/login`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        username: null,
        email: adminEmail,
        password: adminPassword
      })
    });

    if (!response.ok) {
      throw new Error(
        `Administrator login failed: ${response.status}`
      );
    }

    updateCookies(response);

    const cookies = response.headers.getSetCookie();

    const authToken = cookies.find(cookie =>
      cookie.startsWith('AuthToken=')
    );

    expect(authToken).toBeDefined();

    // Refresh CSRF after authentication
    xsrfToken = '';
    await getCsrfToken();

    expect(authCookies).toContain('AuthToken=');
    expect(xsrfToken).not.toBe('');
  };

  // Find a FAQ in the real database

  const findFaq = async (
    id: number
  ): Promise<Faq | undefined> => {
    const firstPage: FaqPage = await firstValueFrom(
      faqService.getFaqPage(0, 100)
    );

    let found = firstPage.content.find(
      faq => faq.id === id
    );

    for (
      let page = 1;
      !found && page < firstPage.totalPages;
      page++
    ) {
      const response: FaqPage = await firstValueFrom(
        faqService.getFaqPage(page, 100)
      );

      found = response.content.find(
        faq => faq.id === id
      );
    }

    return found;
  };

  beforeAll(async () => {
    await loginAdmin();
  });

  beforeEach(async () => {
    vi.clearAllMocks();

    await TestBed.configureTestingModule({
      imports: [FaqUI],
      providers: [
        provideRouter([]),
        provideNoopAnimations(),
        provideHttpClient(
          withInterceptors([apiInterceptor])
        ),
        {
          provide: AuthService,
          useValue: authServiceMock
        }
      ]
    })
    .overrideComponent(FaqUI, {
      remove: {
        imports: [FaqCard]
      },
      add: {
        imports: [FaqCardStub]
      }
    })
    .compileComponents();

    faqService = TestBed.inject(FaqService);
  });

  afterEach(() => {
    fixture?.destroy();
  });

  // GET: FAQs and DOM

  it('should retrieve FAQs from the real API and display them in the DOM', async () => {
    const response: FaqPage = await firstValueFrom(
      faqService.getFaqPage(0, 10)
    );

    expect(Array.isArray(response.content))
      .toBe(true);

    expect(response.totalElements)
      .toBeGreaterThanOrEqual(0);

    fixture = TestBed.createComponent(FaqUI);
    component = fixture.componentInstance;

    fixture.detectChanges();

    await vi.waitFor(() => {
      fixture.detectChanges();

      expect(component.faqs())
        .toEqual(response.content);

      expect(component.totalElements())
        .toBe(response.totalElements);
    });

    const element: HTMLElement = fixture.nativeElement;

    const cards = element.querySelectorAll('app-faq-card');

    expect(cards.length)
      .toBe(response.content.length);

    response.content.forEach((faq, index) => {
      expect(
        cards[index].querySelector('.question')?.textContent
      ).toContain(faq.question);

      expect(
        cards[index].querySelector('.answer')?.textContent
      ).toContain(faq.answer);
    });

    expect(element.querySelector('mat-paginator'))
      .not.toBeNull();

    expect(
      element.querySelector('.faq-header h3')?.textContent
    ).toContain('Frequently Asked Questions');
  });

  // POST, PATCH and DELETE: CRUD

  it('should create, modify and delete a FAQ using the real API', async () => {
    const uniqueId = crypto.randomUUID();

    const dto: Omit<Faq, 'id'> = {
      question: `Integration question ${uniqueId}`,
      answer: 'Original integration answer',
      visible: true
    };

    let createdFaq: Faq | null = null;

    try {
      // CREATE

      createdFaq = await firstValueFrom(
        faqService.addFaq(dto)
      );

      expect(createdFaq.id)
        .toBeDefined();

      expect(createdFaq.question)
        .toBe(dto.question);

      expect(createdFaq.answer)
        .toBe(dto.answer);

      expect(createdFaq.visible)
        .toBe(true);

      // READ

      const savedFaq = await findFaq(createdFaq.id);

      expect(savedFaq)
        .toBeDefined();

      expect(savedFaq?.question)
        .toBe(dto.question);

      // UPDATE

      const updatedFaq = await firstValueFrom(
        faqService.modifyFaq(createdFaq.id, {
          answer: 'Updated integration answer',
          visible: false
        })
      );

      expect(updatedFaq.id)
        .toBe(createdFaq.id);

      expect(updatedFaq.answer)
        .toBe('Updated integration answer');

      expect(updatedFaq.visible)
        .toBe(false);

      // Verify persistence

      const savedUpdate = await findFaq(createdFaq.id);

      expect(savedUpdate)
        .toBeDefined();

      expect(savedUpdate?.answer)
        .toBe('Updated integration answer');

      expect(savedUpdate?.visible)
        .toBe(false);

      // DELETE

      await firstValueFrom(
        faqService.deleteFaq(createdFaq.id)
      );

      const deletedFaq = await findFaq(createdFaq.id);

      expect(deletedFaq)
        .toBeUndefined();

      createdFaq = null;
    } finally {
      if (createdFaq !== null) {
        try {
          await firstValueFrom(
            faqService.deleteFaq(createdFaq.id)
          );
        } catch {
          // Preserve the original test failure
        }
      }
    }
  }, 30000);

  // GET: Pagination

  it('should load the requested FAQ page using the real API', async () => {
    const response: FaqPage = await firstValueFrom(
      faqService.getFaqPage(0, 5)
    );

    expect(Array.isArray(response.content))
      .toBe(true);

    expect(response.content.length)
      .toBeLessThanOrEqual(5);

    expect(response.number)
      .toBe(0);

    expect(response.size)
      .toBe(5);

    expect(response.totalElements)
      .toBeGreaterThanOrEqual(response.content.length);
  });
});
import { TestBed } from '@angular/core/testing';
import { HttpClient, HttpInterceptorFn, HttpRequest, HttpResponse, provideHttpClient, withInterceptors, withNoXsrfProtection } from '@angular/common/http';
import { firstValueFrom, of, tap } from 'rxjs';

import { CsrfService } from '../../app/services/csrf.services';
import { csrfInterceptor } from '../../app/interceptors/csrf.interceptor';

describe('CsrfInterceptor Integration', () => {
    let http: HttpClient;
    let requests: HttpRequest<unknown>[];
    let csrfToken: string | null;

    const backendOrigin = 'https://127.0.0.1:8443';
    const csrfUrl = `${backendOrigin}/api/v1/auth/csrf`;
    const testUrl = `${backendOrigin}/api/v1/test`;
    const csrfHeader = 'X-XSRF-TOKEN';

    const requestInterceptor: HttpInterceptorFn = (req, next) => {
        requests.push(req);

        if (req.url === csrfUrl) {
            return next(req).pipe(
                tap(event => {
                    if (event instanceof HttpResponse) {
                        const body = event.body as { token: string } | null;
                        csrfToken = body?.token ?? null;
                    }
                })
            );
        }

        return of(new HttpResponse({
            status: 200,
            body: {}
        }));
    };

    beforeEach(() => {
        requests = [];
        csrfToken = null;

        TestBed.configureTestingModule({
            providers: [
                CsrfService,
                provideHttpClient(
                    withNoXsrfProtection(),
                    withInterceptors([csrfInterceptor, requestInterceptor])
                )
            ]
        });

        http = TestBed.inject(HttpClient);
    });

    /* Safe HTTP methods */

    it.each(['GET', 'HEAD', 'OPTIONS', 'TRACE'])('should not request a CSRF token for %s requests', async (method) => {
        await firstValueFrom(http.request(method, testUrl));

        expect(requests.length).toBe(1);
        expect(requests[0].method).toBe(method);
        expect(requests[0].url).toBe(testUrl);
        expect(requests[0].headers.has(csrfHeader)).toBe(false);
    });

    it('should preserve credentials for safe requests', async () => {
        await firstValueFrom(http.get(testUrl, { withCredentials: true }));

        expect(requests.length).toBe(1);
        expect(requests[0].withCredentials).toBe(true);
        expect(requests[0].headers.has(csrfHeader)).toBe(false);
    });

    it('should not force credentials for safe requests', async () => {
        await firstValueFrom(http.get(testUrl));

        expect(requests.length).toBe(1);
        expect(requests[0].withCredentials).toBe(false);
    });

    /* Unsafe HTTP methods */

    it.each(['POST', 'PUT', 'PATCH', 'DELETE'])('should include the CSRF token and credentials for %s requests', async (method) => {
        await firstValueFrom(http.request(method, testUrl));

        expect(requests.length).toBe(2);

        expect(requests[0].url).toBe(csrfUrl);
        expect(requests[0].method).toBe('GET');
        expect(requests[0].withCredentials).toBe(true);

        expect(requests[1].url).toBe(testUrl);
        expect(requests[1].method).toBe(method);
        expect(requests[1].withCredentials).toBe(true);

        expect(csrfToken).toBeTruthy();
        expect(requests[1].headers.get(csrfHeader)).toBe(csrfToken);
    });

    it('should retrieve the CSRF token before forwarding the original request', async () => {
        await firstValueFrom(http.post(testUrl, {}));

        expect(requests.length).toBe(2);
        expect(requests[0].url).toBe(csrfUrl);
        expect(requests[1].url).toBe(testUrl);
        expect(requests[1].headers.get(csrfHeader)).toBe(csrfToken);
    });

    it('should preserve the original request body', async () => {
        const body = {
            username: 'Test user',
            password: 'Test password'
        };

        await firstValueFrom(http.post(testUrl, body));

        expect(requests[1].body).toEqual(body);
    });

    it('should preserve existing request headers', async () => {
        await firstValueFrom(http.post(testUrl, {}, {
            headers: {
                'Content-Type': 'application/json',
                'X-Custom-Header': 'test-value'
            }
        }));

        expect(requests[1].headers.get('Content-Type')).toBe('application/json');
        expect(requests[1].headers.get('X-Custom-Header')).toBe('test-value');
        expect(requests[1].headers.get(csrfHeader)).toBe(csrfToken);
    });

    it('should replace an existing CSRF header with the retrieved token', async () => {
        await firstValueFrom(http.post(testUrl, {}, {
            headers: {
                'X-XSRF-TOKEN': 'invalid-token'
            }
        }));

        expect(csrfToken).toBeTruthy();
        expect(requests[1].headers.get(csrfHeader)).toBe(csrfToken);
        expect(requests[1].headers.get(csrfHeader)).not.toBe('invalid-token');
    });

    it('should preserve request query parameters', async () => {
        await firstValueFrom(http.post(testUrl, {}, {
            params: {
                page: 0,
                size: 10
            }
        }));

        expect(requests[1].params.get('page')).toBe('0');
        expect(requests[1].params.get('size')).toBe('10');
    });

    /* External origins */

    it.each([
        'https://api.spotify.com/v1/me',
        'https://accounts.spotify.com/api/token',
        'http://127.0.0.1:8443/api/v1/test',
        'https://127.0.0.1:8080/api/v1/test',
        'https://localhost:8443/api/v1/test',
        'https://example.com/api/v1/test'
    ])('should not modify requests targeting another origin: %s', async (url) => {
        await firstValueFrom(http.post(url, {}));

        expect(requests.length).toBe(1);
        expect(requests[0].url).toBe(url);
        expect(requests[0].headers.has(csrfHeader)).toBe(false);
        expect(requests[0].withCredentials).toBe(false);
    });

    it('should include the CSRF token and credentials for relative API requests', async () => {
        await firstValueFrom(http.post('/api/v1/test', {}));

        expect(requests.length).toBe(2);

        expect(requests[0].url).toBe(csrfUrl);
        expect(requests[0].method).toBe('GET');
        expect(requests[0].withCredentials).toBe(true);

        expect(requests[1].url).toBe('/api/v1/test');
        expect(requests[1].method).toBe('POST');
        expect(requests[1].withCredentials).toBe(true);

        expect(csrfToken).toBeTruthy();
        expect(requests[1].headers.get(csrfHeader)).toBe(csrfToken);
    });

    it('should preserve explicitly configured credentials for external requests', async () => {
        await firstValueFrom(http.post('https://example.com/api/test', {}, {
            withCredentials: true
        }));

        expect(requests.length).toBe(1);
        expect(requests[0].withCredentials).toBe(true);
        expect(requests[0].headers.has(csrfHeader)).toBe(false);
    });

    /* CSRF endpoint */

    it('should not intercept the CSRF token request recursively', async () => {
        await firstValueFrom(http.post(testUrl, {}));

        const csrfRequests = requests.filter(request => request.url === csrfUrl);

        expect(csrfRequests.length).toBe(1);
        expect(csrfRequests[0].method).toBe('GET');
        expect(csrfRequests[0].headers.has(csrfHeader)).toBe(false);
    });

    /* Concurrent requests */

    it('should share a single CSRF request between simultaneous unsafe requests', async () => {
        await Promise.all([
            firstValueFrom(http.post(testUrl, {})),
            firstValueFrom(http.patch(testUrl, {})),
            firstValueFrom(http.delete(testUrl))
        ]);

        const csrfRequests = requests.filter(request => request.url === csrfUrl);
        const unsafeRequests = requests.filter(request => request.url === testUrl);

        expect(csrfRequests.length).toBe(1);
        expect(unsafeRequests.length).toBe(3);
        expect(requests.length).toBe(4);

        expect(csrfToken).toBeTruthy();
        expect(unsafeRequests.every(request => request.headers.get(csrfHeader) === csrfToken)).toBe(true);
        expect(unsafeRequests.every(request => request.withCredentials)).toBe(true);
    });

    it('should retrieve a new CSRF token for subsequent unsafe requests', async () => {
        await firstValueFrom(http.post(testUrl, {}));
        await firstValueFrom(http.patch(testUrl, {}));
        await firstValueFrom(http.delete(testUrl));

        const csrfRequests = requests.filter(request => request.url === csrfUrl);
        const unsafeRequests = requests.filter(request => request.url === testUrl);

        expect(csrfRequests.length).toBe(3);
        expect(unsafeRequests.length).toBe(3);
        expect(requests.length).toBe(6);

        expect(unsafeRequests.every(request => request.headers.has(csrfHeader))).toBe(true);
        expect(unsafeRequests.every(request => request.withCredentials)).toBe(true);
    });

    it('should not request additional tokens for safe requests between unsafe requests', async () => {
        await firstValueFrom(http.post(testUrl, {}));
        await firstValueFrom(http.get(testUrl));
        await firstValueFrom(http.delete(testUrl));

        const csrfRequests = requests.filter(request => request.url === csrfUrl);

        expect(csrfRequests.length).toBe(2);
        expect(requests.length).toBe(5);
        expect(requests[2].method).toBe('GET');
        expect(requests[2].headers.has(csrfHeader)).toBe(false);
    });
});
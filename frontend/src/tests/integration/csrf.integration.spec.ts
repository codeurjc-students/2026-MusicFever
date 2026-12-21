import { TestBed } from '@angular/core/testing';
import { HttpInterceptorFn, HttpRequest, provideHttpClient, withInterceptors } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

import { CsrfService } from '../../app/services/csrf.services';
import { csrfInterceptor } from '../../app/interceptors/csrf.interceptor';

describe('CsrfService Integration', () => {
    let service: CsrfService;

    const csrfUrl = 'https://127.0.0.1:8443/api/v1/auth/csrf';

    let requests: HttpRequest<unknown>[];

    const requestInterceptor: HttpInterceptorFn = (req, next) => {
        requests.push(req);
        return next(req);
    };

    beforeEach(() => {
        requests = [];

        TestBed.configureTestingModule({
            providers: [
                CsrfService,
                provideHttpClient(withInterceptors([csrfInterceptor, requestInterceptor]))
            ]
        });

        service = TestBed.inject(CsrfService);
    });

    /* Token retrieval */

    it('should retrieve a valid CSRF token from the backend', async () => {
        const token = await firstValueFrom(service.getToken());

        expect(typeof token).toBe('string');
        expect(token.trim().length).toBeGreaterThan(0);
    });

    it('should request the CSRF token using the correct endpoint and HTTP method', async () => {
        await firstValueFrom(service.getToken());

        expect(requests.length).toBe(1);
        expect(requests[0].url).toBe(csrfUrl);
        expect(requests[0].method).toBe('GET');
    });

    it('should include credentials when requesting the CSRF token', async () => {
        await firstValueFrom(service.getToken());

        expect(requests.length).toBe(1);
        expect(requests[0].withCredentials).toBe(true);
    });

    it('should not require a CSRF header when requesting the token', async () => {
        await firstValueFrom(service.getToken());

        expect(requests.length).toBe(1);
        expect(requests[0].headers.has('X-XSRF-TOKEN')).toBe(false);
    });

    /* Concurrent requests */

    it('should reuse the pending observable for concurrent token requests', async () => {
        const firstRequest = service.getToken();
        const secondRequest = service.getToken();

        expect(firstRequest).toBe(secondRequest);

        const [firstToken, secondToken] = await Promise.all([
            firstValueFrom(firstRequest),
            firstValueFrom(secondRequest)
        ]);

        expect(firstToken).toBe(secondToken);
        expect(requests.length).toBe(1);
    });

    it('should perform only one HTTP request for multiple simultaneous subscribers', async () => {
        const [firstToken, secondToken, thirdToken] = await Promise.all([
            firstValueFrom(service.getToken()),
            firstValueFrom(service.getToken()),
            firstValueFrom(service.getToken())
        ]);

        expect(firstToken.trim().length).toBeGreaterThan(0);
        expect(firstToken).toBe(secondToken);
        expect(secondToken).toBe(thirdToken);
        expect(requests.length).toBe(1);
    });

    it('should reuse an HTTP request that is already in progress', async () => {
        const firstRequest = service.getToken();
        const firstResult = firstValueFrom(firstRequest);

        const secondRequest = service.getToken();
        const secondResult = firstValueFrom(secondRequest);

        expect(firstRequest).toBe(secondRequest);

        const [firstToken, secondToken] = await Promise.all([
            firstResult,
            secondResult
        ]);

        expect(firstToken).toBe(secondToken);
        expect(requests.length).toBe(1);
    });

    /* Sequential requests */

    it('should create a new observable after the previous request completes', async () => {
        const firstRequest = service.getToken();

        await firstValueFrom(firstRequest);

        const secondRequest = service.getToken();

        expect(secondRequest).not.toBe(firstRequest);

        await firstValueFrom(secondRequest);

        expect(requests.length).toBe(2);
    });

    it('should retrieve the token again for subsequent requests', async () => {
        const firstToken = await firstValueFrom(service.getToken());
        const secondToken = await firstValueFrom(service.getToken());
        const thirdToken = await firstValueFrom(service.getToken());

        expect(firstToken.trim().length).toBeGreaterThan(0);
        expect(secondToken.trim().length).toBeGreaterThan(0);
        expect(thirdToken.trim().length).toBeGreaterThan(0);

        expect(requests.length).toBe(3);
        expect(requests.every(request => request.url === csrfUrl)).toBe(true);
        expect(requests.every(request => request.withCredentials)).toBe(true);
    });

    it('should share concurrent requests again after the previous request completes', async () => {
        await firstValueFrom(service.getToken());

        expect(requests.length).toBe(1);

        const [firstToken, secondToken] = await Promise.all([
            firstValueFrom(service.getToken()),
            firstValueFrom(service.getToken())
        ]);

        expect(firstToken).toBe(secondToken);
        expect(requests.length).toBe(2);
    });
});
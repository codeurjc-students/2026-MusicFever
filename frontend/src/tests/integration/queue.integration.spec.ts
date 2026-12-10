import { Component, input } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpClient, HttpRequest } from '@angular/common/http';
import { Router } from '@angular/router';
import { firstValueFrom, Observable, of } from 'rxjs';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

import { Player } from '../../app/pages/player/player';
import { PlayerComponent } from '../../app/components/player-component/player-component';
import { PlaylistCard } from '../../app/components/cards/playlist-card/playlist-card';
import { TrackCard } from '../../app/components/cards/track-card/track-card';

import { Track, TrackPlayer } from '../../app/model/track.model';
import { Playlist } from '../../app/model/playlist.model';
import { SearchResponse } from '../../app/model/search.model';

import { AuthService } from '../../app/services/auth.services';
import { QueueService } from '../../app/services/queue.services';
import { PlaylistService } from '../../app/services/playlist.services';

import { createAuthTestEnvironment, mockSpotifyPlayback, registerTestUser } from './support/auth-support.spec';

// Child component stubs

@Component({
    selector: 'app-player-component',
    template: ''
})
class PlayerComponentStub {}

@Component({
    selector: 'app-playlist-card',
    template: '<p>{{ playlist().name }}</p>'
})
class PlaylistCardStub {
    playlist = input.required<Playlist>();
}

@Component({
    selector: 'app-track-card',
    template: '<p>{{ track().name }}</p>'
})
class TrackCardStub {
    track = input.required<Track>();
    mode = input(1);
}

describe('QueueService Integration', () => {
    let authService: AuthService;
    let queueService: QueueService;
    let http: HttpClient;

    let environment: ReturnType<typeof createAuthTestEnvironment>;
    let spotify: ReturnType<typeof mockSpotifyPlayback>;

    const apiUrl = 'https://127.0.0.1:8443/api/v1';
    const queueUrl = `${apiUrl}/queues`;
    const csrfUrl = `${apiUrl}/auth/csrf`;

    const invalidTrackId = -1;

    // PlaylistServiceMock

    const playlistServiceMock = {
        getUserPlaylists: vi.fn().mockReturnValue(of({
            content: [],
            totalElements: 0,
            totalPages: 0,
            number: 0,
            size: 10
        }))
    };

    beforeEach(async () => {
        vi.clearAllMocks();

        environment = createAuthTestEnvironment();

        await TestBed.configureTestingModule({
            imports: [Player],
            providers: [
                ...environment.providers,
                {
                    provide: Router,
                    useValue: {
                        ...environment.routerMock,
                        url: '/player'
                    }
                },
                {
                    provide: PlaylistService,
                    useValue: playlistServiceMock
                }
            ]
        }).overrideComponent(Player, {
            remove: {
                imports: [PlayerComponent, PlaylistCard, TrackCard]
            },
            add: {
                imports: [PlayerComponentStub, PlaylistCardStub, TrackCardStub]
            }
        }).compileComponents();

        authService = TestBed.inject(AuthService);
        queueService = TestBed.inject(QueueService);
        http = TestBed.inject(HttpClient);

        spotify = mockSpotifyPlayback();

        await registerTestUser(authService);

        expect(environment.session.cookies.has('AuthToken')).toBe(true);

        environment.session.requests.length = 0;
    });

    afterEach(() => {
        authService.setCurrentUser(null);

        vi.restoreAllMocks();
    });

    // Test helpers

    async function findTrack(search = 'Blinding Lights', excludedIds: number[] = []): Promise<Track> {
        const results = await firstValueFrom(http.get<SearchResponse>(`${apiUrl}/search`, {
            params: { search },
            withCredentials: true
        }));

        const track = results.tracks.find((track: Track) => !excludedIds.includes(track.id));

        expect(track).toBeDefined();

        return track!;
    }

    async function findTwoTracks(): Promise<[Track, Track]> {
        const firstTrack = await findTrack();
        const secondTrack = await findTrack('Save Your Tears', [firstTrack.id]);

        return [firstTrack, secondTrack];
    }

    async function authenticateCurrentUser(): Promise<void> {
        const user = await firstValueFrom(authService.getCurrentUser());

        expect(user).not.toBeNull();

        authService.setCurrentUser(user);

        await vi.waitFor(() => {
            expect(spotify.playback.simulationMode()).toBe(true);
        }, { timeout: 5000 });
    }

    function getRequest(method: string, url: string): HttpRequest<unknown> {
        const request = environment.session.requests.find((request: HttpRequest<unknown>) => request.method === method && request.url === url);

        expect(request).toBeDefined();

        return request!;
    }

    function expectCsrfProtection(request: HttpRequest<unknown>): void {
        const csrfRequest = getRequest('GET', csrfUrl);

        expect(csrfRequest.withCredentials).toBe(true);
        expect(request.withCredentials).toBe(true);
        expect(request.headers.get('X-XSRF-TOKEN')).toBeTruthy();
        expect(environment.session.requests.indexOf(csrfRequest)).toBeLessThan(environment.session.requests.indexOf(request));
    }

    /* Initial queue state */

    it('should retrieve an empty queue for a newly registered user', async () => {
        const queue = await firstValueFrom(queueService.getUserQueue());

        expect(queue).toEqual([]);
    });

    it('should return null when no track is playing', async () => {
        const track = await firstValueFrom(queueService.getTrackPlaying());

        expect(track).toBeNull();
    });

    it('should return false when there is no previous track', async () => {
        const hasPrevious = await firstValueFrom(queueService.hasPrevious());

        expect(hasPrevious).toBe(false);
    });

    /* Queue retrieval */

    it('should retrieve the user queue using GET and credentials', async () => {
        await firstValueFrom(queueService.getUserQueue());

        const request = getRequest('GET', queueUrl);

        expect(request.withCredentials).toBe(true);
        expect(request.headers.has('X-XSRF-TOKEN')).toBe(false);
        expect(environment.session.requests.length).toBe(1);
    });

    /* Play track */

    it('should play a track using the real API', async () => {
        const track = await findTrack();

        const playingTrack = await firstValueFrom(queueService.playTrack(track.id));

        expect(playingTrack).not.toBeNull();
        expect(playingTrack.name).toBe(track.name);
    }, 120000);

    it('should retrieve the currently playing track after playing it', async () => {
        const track = await findTrack();

        const playingTrack = await firstValueFrom(queueService.playTrack(track.id));
        const currentTrack = await firstValueFrom(queueService.getTrackPlaying());

        expect(currentTrack).toEqual(playingTrack);
    }, 120000);

    it('should return the new TrackPlayer model when playing a track', async () => {
        const track = await findTrack();

        const playingTrack: TrackPlayer = await firstValueFrom(queueService.playTrack(track.id));

        expect(playingTrack.name).toBe(track.name);
        expect(playingTrack).toHaveProperty('spotifyId');
        expect(playingTrack).toHaveProperty('duration');
        expect(playingTrack).toHaveProperty('formatDuration');

        expect(typeof playingTrack.duration).toBe('number');
        expect(Number.isInteger(playingTrack.duration)).toBe(true);
        expect(playingTrack.duration).toBeGreaterThan(0);

        const totalSeconds = Math.floor(playingTrack.duration / 1000);
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;

        expect(playingTrack.formatDuration).toBe(`${minutes}:${seconds.toString().padStart(2, '0')}`);

        if (playingTrack.spotifyId !== null) {
            expect(playingTrack.spotifyId).toMatch(/^[a-zA-Z0-9]{22}$/);
        }
    }, 120000);

    it('should send the track ID using POST with CSRF protection', async () => {
        const track = await findTrack();

        environment.session.requests.length = 0;

        await firstValueFrom(queueService.playTrack(track.id));

        const request = getRequest('POST', `${queueUrl}/play`);

        expect(request.body).toBe(track.id);

        expectCsrfProtection(request);
    }, 120000);

    it('should reject playing a nonexistent track', async () => {
        await expect(firstValueFrom(queueService.playTrack(invalidTrackId))).rejects.toMatchObject({
            status: 404
        });
    });

    /* Add tracks to queue */

    it('should add a track to the pending queue', async () => {
        const track = await findTrack();

        await firstValueFrom(queueService.playTrack(track.id));
        await firstValueFrom(queueService.addTrackToQueue(track.id));

        const queue = await firstValueFrom(queueService.getUserQueue());

        expect(queue.some(item => item.id === track.id)).toBe(true);
    }, 120000);

    it('should add tracks to the end of the pending queue in insertion order', async () => {
        const [firstTrack, secondTrack] = await findTwoTracks();
        await firstValueFrom(queueService.playTrack(firstTrack.id));

        await firstValueFrom(queueService.addTrackToQueue(firstTrack.id));
        await firstValueFrom(queueService.addTrackToQueue(secondTrack.id));

        const queue = await firstValueFrom(queueService.getUserQueue());

        expect(queue.map(item => item.id)).toEqual([firstTrack.id, secondTrack.id]);
    }, 120000);

    it('should add a track using POST with CSRF protection', async () => {
        const track = await findTrack();

        environment.session.requests.length = 0;

        await firstValueFrom(queueService.addTrackToQueue(track.id));

        const request = getRequest('POST', `${queueUrl}/add`);

        expect(request.body).toBe(track.id);

        expectCsrfProtection(request);
    }, 120000);

    it('should reject adding a nonexistent track to the queue', async () => {
        await expect(firstValueFrom(queueService.addTrackToQueue(invalidTrackId))).rejects.toMatchObject({
            status: 404
        });
    });

    /* Add next track */

    it('should add a track to the beginning of the pending queue', async () => {
        const [firstTrack, secondTrack] = await findTwoTracks();
        await firstValueFrom(queueService.playTrack(firstTrack.id));

        await firstValueFrom(queueService.addTrackToQueue(firstTrack.id));
        await firstValueFrom(queueService.addNextTrackToQueue(secondTrack.id));

        const queue = await firstValueFrom(queueService.getUserQueue());

        expect(queue.map(item => item.id)).toEqual([secondTrack.id, firstTrack.id]);
    }, 120000);

    it('should set the added track as the current track when the player is empty', async () => {
      const track = await findTrack();

      await firstValueFrom(queueService.addNextTrackToQueue(track.id));

      const queue = await firstValueFrom(queueService.getUserQueue());
      const currentTrack = await firstValueFrom(queueService.getTrackPlaying());

      expect(queue).toEqual([]);
      expect(currentTrack).not.toBeNull();
      expect(currentTrack?.name).toBe(track.name);
  }, 120000);

    it('should add the next track using POST with CSRF protection', async () => {
        const track = await findTrack();

        environment.session.requests.length = 0;

        await firstValueFrom(queueService.addNextTrackToQueue(track.id));

        const request = getRequest('POST', `${queueUrl}/add-first`);

        expect(request.body).toBe(track.id);

        expectCsrfProtection(request);
    }, 120000);

    it('should reject adding a nonexistent track to the beginning of the queue', async () => {
        await expect(firstValueFrom(queueService.addNextTrackToQueue(invalidTrackId))).rejects.toMatchObject({
            status: 404
        });
    });

    /* Next track */

    it('should retrieve the next track from the pending queue', async () => {
        const [firstTrack, secondTrack] = await findTwoTracks();

        await firstValueFrom(queueService.playTrack(firstTrack.id));
        await firstValueFrom(queueService.addTrackToQueue(secondTrack.id));

        const nextTrack = await firstValueFrom(queueService.getNextTrack());

        expect(nextTrack).not.toBeNull();
        expect(nextTrack?.name).toBe(secondTrack.name);

        const currentTrack = await firstValueFrom(queueService.getTrackPlaying());

        expect(currentTrack).toEqual(nextTrack);
    }, 120000);

    it('should remove the next track from the pending queue after playing it', async () => {
        const [firstTrack, secondTrack] = await findTwoTracks();

        await firstValueFrom(queueService.playTrack(firstTrack.id));
        await firstValueFrom(queueService.addTrackToQueue(secondTrack.id));
        await firstValueFrom(queueService.getNextTrack());

        const queue = await firstValueFrom(queueService.getUserQueue());

        expect(queue.some(item => item.id === secondTrack.id)).toBe(false);
    }, 120000);

    it('should return null when there is no next track', async () => {
        const nextTrack = await firstValueFrom(queueService.getNextTrack());

        expect(nextTrack).toBeNull();
    });

    it('should request the next track using POST with CSRF protection', async () => {
        await firstValueFrom(queueService.getNextTrack());

        const request = getRequest('POST', `${queueUrl}/next`);

        expect(request.body).toEqual({});

        expectCsrfProtection(request);
    });

    /* Previous track */

    it('should retrieve the previously played track', async () => {
        const [firstTrack, secondTrack] = await findTwoTracks();

        const firstPlayingTrack = await firstValueFrom(queueService.playTrack(firstTrack.id));

        await firstValueFrom(queueService.addTrackToQueue(secondTrack.id));
        await firstValueFrom(queueService.getNextTrack());

        const previousTrack = await firstValueFrom(queueService.getPreviousTrack());

        expect(previousTrack).toEqual(firstPlayingTrack);

        const currentTrack = await firstValueFrom(queueService.getTrackPlaying());

        expect(currentTrack).toEqual(previousTrack);
    }, 120000);

    it('should return null when there is no previous track', async () => {
        const previousTrack = await firstValueFrom(queueService.getPreviousTrack());

        expect(previousTrack).toBeNull();
    });

    it('should request the previous track using POST with CSRF protection', async () => {
        await firstValueFrom(queueService.getPreviousTrack());

        const request = getRequest('POST', `${queueUrl}/previous`);

        expect(request.body).toEqual({});

        expectCsrfProtection(request);
    });

    /* Navigation controls */

    it('should report that a previous track exists after advancing the queue', async () => {
        const [firstTrack, secondTrack] = await findTwoTracks();

        await firstValueFrom(queueService.playTrack(firstTrack.id));
        await firstValueFrom(queueService.addTrackToQueue(secondTrack.id));
        await firstValueFrom(queueService.getNextTrack());

        const hasPrevious = await firstValueFrom(queueService.hasPrevious());

        expect(hasPrevious).toBe(true);
    }, 120000);

    it('should check previous-track availability using GET and credentials', async () => {
        await firstValueFrom(queueService.hasPrevious());

        const request = getRequest('GET', `${queueUrl}/has-previous`);

        expect(request.withCredentials).toBe(true);
        expect(request.headers.has('X-XSRF-TOKEN')).toBe(false);
        expect(environment.session.requests.length).toBe(1);
    });

    /* Currently playing track */

    it('should retrieve the currently playing track using GET and credentials', async () => {
        await firstValueFrom(queueService.getTrackPlaying());

        const request = getRequest('GET', `${queueUrl}/playing`);

        expect(request.withCredentials).toBe(true);
        expect(request.headers.has('X-XSRF-TOKEN')).toBe(false);
        expect(environment.session.requests.length).toBe(1);
    });

    /* Clear queue */

    it('should clear all pending tracks from the queue', async () => {
        const [firstTrack, secondTrack] = await findTwoTracks();
        await firstValueFrom(queueService.playTrack(firstTrack.id));

        await firstValueFrom(queueService.addTrackToQueue(firstTrack.id));
        await firstValueFrom(queueService.addTrackToQueue(secondTrack.id));

        const initialQueue = await firstValueFrom(queueService.getUserQueue());

        expect(initialQueue.length).toBe(2);

        await firstValueFrom(queueService.clearQueue());

        const queue = await firstValueFrom(queueService.getUserQueue());

        expect(queue).toEqual([]);
    }, 120000);

    it('should preserve the currently playing track when clearing the queue', async () => {
        const [firstTrack, secondTrack] = await findTwoTracks();

        const playingTrack = await firstValueFrom(queueService.playTrack(firstTrack.id));

        await firstValueFrom(queueService.addTrackToQueue(secondTrack.id));
        await firstValueFrom(queueService.clearQueue());

        const queue = await firstValueFrom(queueService.getUserQueue());
        const currentTrack = await firstValueFrom(queueService.getTrackPlaying());

        expect(queue).toEqual([]);
        expect(currentTrack).toEqual(playingTrack);
    }, 120000);

    it('should allow clearing an already empty queue', async () => {
        await firstValueFrom(queueService.clearQueue());

        const queue = await firstValueFrom(queueService.getUserQueue());

        expect(queue).toEqual([]);
    });

    it('should clear the queue using DELETE with CSRF protection', async () => {
        await firstValueFrom(queueService.clearQueue());

        const request = getRequest('DELETE', queueUrl);

        expectCsrfProtection(request);
    });

    /* Authentication restrictions */

    const protectedOperations: [string, (service: QueueService) => Observable<unknown>][] = [
        ['getUserQueue', service => service.getUserQueue()],
        ['playTrack', service => service.playTrack(1)],
        ['getNextTrack', service => service.getNextTrack()],
        ['getPreviousTrack', service => service.getPreviousTrack()],
        ['hasPrevious', service => service.hasPrevious()],
        ['addTrackToQueue', service => service.addTrackToQueue(1)],
        ['addNextTrackToQueue', service => service.addNextTrackToQueue(1)],
        ['getTrackPlaying', service => service.getTrackPlaying()],
        ['clearQueue', service => service.clearQueue()]
    ];

    it.each(protectedOperations)('should reject unauthenticated %s requests', async (_name, operation) => {
        environment.session.clear();

        await expect(firstValueFrom(operation(queueService))).rejects.toMatchObject({
            status: 401
        });
    });

    /* User isolation */

    it('should maintain separate queues for different authenticated users', async () => {
        const track = await findTrack();

        await firstValueFrom(queueService.playTrack(track.id));
        await firstValueFrom(queueService.addTrackToQueue(track.id));

        const firstUserCookies = new Map(environment.session.cookies);

        const firstUserQueue = await firstValueFrom(queueService.getUserQueue());

        expect(firstUserQueue.some(item => item.id === track.id)).toBe(true);

        environment.session.clear();

        await registerTestUser(authService);

        const secondUserQueue = await firstValueFrom(queueService.getUserQueue());

        expect(secondUserQueue).toEqual([]);

        environment.session.clear();

        for (const [name, value] of firstUserCookies) {
            environment.session.cookies.set(name, value);
        }

        const restoredQueue = await firstValueFrom(queueService.getUserQueue());

        expect(restoredQueue).toEqual(firstUserQueue);
    }, 120000);

    /* Player page integration */

    it('should add a track to the queue and display it in Player using the real API', async () => {
        const track = await findTrack();

        await firstValueFrom(queueService.playTrack(track.id));
        await firstValueFrom(queueService.addTrackToQueue(track.id));

        const queue = await firstValueFrom(queueService.getUserQueue());

        expect(queue.some(item => item.id === track.id)).toBe(true);

        await authenticateCurrentUser();

        const fixture: ComponentFixture<Player> = TestBed.createComponent(Player);

        try {
            fixture.detectChanges();

            await vi.waitFor(() => {
                fixture.detectChanges();

                expect(fixture.componentInstance.queue().some((item: Track) => item.id === track.id)).toBe(true);
            }, { timeout: 10000 });

            const element = fixture.nativeElement;
            const tracks: NodeListOf<HTMLElement> = element.querySelectorAll('app-track-card');

            expect(tracks.length).toBeGreaterThan(0);
            expect(Array.from(tracks).some(item => item.textContent?.includes(track.name))).toBe(true);
            expect(element.querySelector('.empty-queue')).toBeNull();
            expect(element.querySelector('.clear-queue-button')).not.toBeNull();
        } finally {
            fixture.destroy();
        }
    }, 120000);

    it('should display an empty queue in Player when no tracks are pending', async () => {
        await authenticateCurrentUser();

        const fixture: ComponentFixture<Player> = TestBed.createComponent(Player);

        try {
            fixture.detectChanges();

            await fixture.whenStable();

            fixture.detectChanges();

            expect(fixture.componentInstance.queue()).toEqual([]);
            expect(fixture.nativeElement.querySelector('.empty-queue')).not.toBeNull();
            expect(fixture.nativeElement.querySelector('.clear-queue-button')).toBeNull();
        } finally {
            fixture.destroy();
        }
    });
});
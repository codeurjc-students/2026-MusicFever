import { Component, Input, input, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpClient, HttpRequest } from '@angular/common/http';
import { Router } from '@angular/router';
import { firstValueFrom, Observable } from 'rxjs';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { By } from '@angular/platform-browser';

import { PlaylistSelector } from '../../app/components/playlist-selector/playlist-selector';
import { Player } from '../../app/pages/player/player';
import { PlayerComponent } from '../../app/components/player-component/player-component';
import { PlaylistCard } from '../../app/components/cards/playlist-card/playlist-card';
import { TrackCard } from '../../app/components/cards/track-card/track-card';

import { Playlist } from '../../app/model/playlist.model';
import { Track } from '../../app/model/track.model';
import { SearchResponse } from '../../app/model/search.model';

import { AuthService } from '../../app/services/auth.services';
import { PlaylistService } from '../../app/services/playlist.services';
import { PlayerStateService } from '../../app/services/player-state.services';
import { QueueService } from '../../app/services/queue.services';

import { createAuthTestEnvironment, mockAutomaticSessionRefresh, mockSpotifyPlayback, registerTestUser } from './support/auth-support';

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
    @Input() selected = false;
    @Input() mode = 0;
}

@Component({
    selector: 'app-track-card',
    template: '<p>{{ track().name }}</p>'
})
class TrackCardStub {
    track = input.required<Track>();
    mode = input(1);
}

describe('PlaylistService Integration', () => {
    let authService: AuthService;
    let playlistService: PlaylistService;
    let queueService: QueueService;
    let http: HttpClient;

    let environment: ReturnType<typeof createAuthTestEnvironment>;
    let spotify: ReturnType<typeof mockSpotifyPlayback>;

    const apiUrl = 'https://127.0.0.1:8443/api/v1';
    const playlistUrl = `${apiUrl}/playlists`;
    const csrfUrl = `${apiUrl}/auth/csrf`;

    // PlayerStateServiceMock

    const playerStateMock = {
        queue: signal<Track[]>([]),
        loadPlayer: vi.fn(),
        clearQueue: vi.fn()
    };

    beforeEach(async () => {
        vi.clearAllMocks();

        environment = createAuthTestEnvironment();

        playerStateMock.queue.set([]);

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
                    provide: PlayerStateService,
                    useValue: playerStateMock
                }
            ]
        }).overrideComponent(Player, {
            remove: {
                imports: [PlayerComponent, TrackCard]
            },
            add: {
                imports: [PlayerComponentStub, TrackCardStub]
            }
        }).overrideComponent(PlaylistSelector, {
            remove: {
                imports: [PlaylistCard]
            },
            add: {
                imports: [PlaylistCardStub]
            }
        }).compileComponents();

        authService = TestBed.inject(AuthService);
        playlistService = TestBed.inject(PlaylistService);
        queueService = TestBed.inject(QueueService);
        http = TestBed.inject(HttpClient);

        mockAutomaticSessionRefresh();
        spotify = mockSpotifyPlayback();

        await registerTestUser(authService);

        expect(environment.session.cookies.has('AuthToken')).toBe(true);

        environment.session.requests.length = 0;
    });

    afterEach(() => {
        try {
            authService?.setCurrentUser(null);
            environment?.session.clear();
            vi.restoreAllMocks();
        } finally {
            TestBed.resetTestingModule();
        }
    });

    // Test helpers

    function generatePlaylist(tracks: Track[] = []): Playlist {
        const uniqueId = crypto.randomUUID().replace(/-/g, '').slice(0, 20);

        return {
            id: 0,
            name: `Test playlist ${uniqueId}`,
            description: 'Integration test playlist',
            creationDate: new Date().toISOString(),
            size: tracks.length,
            image: '',
            tracks
        };
    }

    async function createPlaylist(tracks: Track[] = []): Promise<Playlist> {
        const playlist = generatePlaylist(tracks);

        await firstValueFrom(playlistService.addPlaylist(playlist));

        const page = await firstValueFrom(playlistService.getUserPlaylists(0, 100));

        const savedPlaylist = page.content.find((item: Playlist) => item.name === playlist.name);

        expect(savedPlaylist).toBeDefined();

        return firstValueFrom(playlistService.getPlaylist(savedPlaylist!.id));
    }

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

    /* Personal playlists */

    it('should retrieve an empty personal playlist collection for a new user', async () => {
        const page = await firstValueFrom(playlistService.getUserPlaylists());

        expect(page.content).toEqual([]);
        expect(page.totalElements).toBe(0);
    });

    it('should retrieve the playlists created by the authenticated user', async () => {
        const firstPlaylist = await createPlaylist();
        const secondPlaylist = await createPlaylist();

        const page = await firstValueFrom(playlistService.getUserPlaylists());

        expect(page.content.some((item: Playlist) => item.id === firstPlaylist.id)).toBe(true);
        expect(page.content.some((item: Playlist) => item.id === secondPlaylist.id)).toBe(true);
        expect(page.totalElements).toBe(2);
    });

    it('should retrieve personal playlists using GET with credentials and default pagination', async () => {
        await firstValueFrom(playlistService.getUserPlaylists());

        const request = getRequest('GET', `${playlistUrl}/me`);

        expect(request.withCredentials).toBe(true);
        expect(request.params.get('page')).toBe('0');
        expect(request.params.get('size')).toBe('10');
        expect(request.headers.has('X-XSRF-TOKEN')).toBe(false);
    });

    it('should send custom pagination parameters when retrieving personal playlists', async () => {
        await firstValueFrom(playlistService.getUserPlaylists(2, 5));

        const request = getRequest('GET', `${playlistUrl}/me`);

        expect(request.params.get('page')).toBe('2');
        expect(request.params.get('size')).toBe('5');
    });

    it('should paginate personal playlists using the real API', async () => {
        await createPlaylist();
        await createPlaylist();

        const firstPage = await firstValueFrom(playlistService.getUserPlaylists(0, 1));
        const secondPage = await firstValueFrom(playlistService.getUserPlaylists(1, 1));

        expect(firstPage.content).toHaveLength(1);
        expect(secondPage.content).toHaveLength(1);
        expect(firstPage.totalElements).toBe(2);
        expect(firstPage.totalPages).toBe(2);
        expect(firstPage.content[0].id).not.toBe(secondPage.content[0].id);
    });

    /* Global playlists */

    it('should retrieve global playlists using the real API', async () => {
        const page = await firstValueFrom(playlistService.getGlobalPlaylists());

        expect(Array.isArray(page.content)).toBe(true);
        expect(page.totalElements).toBeGreaterThanOrEqual(0);
    });

    it('should allow anonymous users to retrieve global playlists', async () => {
        environment.session.clear();

        const page = await firstValueFrom(playlistService.getGlobalPlaylists());

        expect(Array.isArray(page.content)).toBe(true);
    });

    it('should retrieve global playlists using GET with default pagination', async () => {
        await firstValueFrom(playlistService.getGlobalPlaylists());

        const request = getRequest('GET', `${playlistUrl}/global`);

        expect(request.params.get('page')).toBe('0');
        expect(request.params.get('size')).toBe('10');
        expect(request.withCredentials).toBe(true);
        expect(request.headers.has('X-XSRF-TOKEN')).toBe(false);
    });

    it('should send custom pagination parameters when retrieving global playlists', async () => {
        await firstValueFrom(playlistService.getGlobalPlaylists(1, 5));

        const request = getRequest('GET', `${playlistUrl}/global`);

        expect(request.params.get('page')).toBe('1');
        expect(request.params.get('size')).toBe('5');
    });

    /* Playlist creation */

    it('should create an empty playlist using the real API', async () => {
        const playlist = await createPlaylist();

        expect(playlist.id).toBeGreaterThan(0);
        expect(playlist.name).toBeTruthy();
        expect(playlist.description).toBe('Integration test playlist');
        expect(playlist.tracks).toEqual([]);
        expect(playlist.size).toBe(0);
    });

    it('should create a playlist containing tracks', async () => {
        const [firstTrack, secondTrack] = await findTwoTracks();

        const playlist = await createPlaylist([firstTrack, secondTrack]);

        expect(playlist.tracks.map((track: Track) => track.id)).toEqual([firstTrack.id, secondTrack.id]);
        expect(playlist.size).toBe(2);
    }, 120000);

    it('should create a playlist using POST with CSRF protection', async () => {
        const playlist = generatePlaylist();

        await firstValueFrom(playlistService.addPlaylist(playlist));

        const request = getRequest('POST', playlistUrl);

        expect(request.body).toEqual(playlist);

        expectCsrfProtection(request);
    });

    /* Playlist retrieval */

    it('should retrieve an existing playlist by ID', async () => {
        const playlist = await createPlaylist();

        const retrievedPlaylist = await firstValueFrom(playlistService.getPlaylist(playlist.id));

        expect(retrievedPlaylist).toEqual(playlist);
    });

    it('should retrieve a playlist using GET with credentials', async () => {
        const playlist = await createPlaylist();

        environment.session.requests.length = 0;

        await firstValueFrom(playlistService.getPlaylist(playlist.id));

        const request = getRequest('GET', `${playlistUrl}/${playlist.id}`);

        expect(request.withCredentials).toBe(true);
        expect(request.headers.has('X-XSRF-TOKEN')).toBe(false);
        expect(environment.session.requests.length).toBe(1);
    });

    it('should reject requests for a nonexistent playlist', async () => {
        await expect(firstValueFrom(playlistService.getPlaylist(-1))).rejects.toMatchObject({
            status: 404
        });
    });

    /* Playlist modification */

    it('should modify the playlist name and description', async () => {
        const playlist = await createPlaylist();

        const modifiedPlaylist: Playlist = {
            ...playlist,
            name: 'Updated playlist',
            description: 'Updated description'
        };

        await firstValueFrom(playlistService.modifyPlaylist(playlist.id, modifiedPlaylist));

        const savedPlaylist = await firstValueFrom(playlistService.getPlaylist(playlist.id));

        expect(savedPlaylist.id).toBe(playlist.id);
        expect(savedPlaylist.name).toBe(modifiedPlaylist.name);
        expect(savedPlaylist.description).toBe(modifiedPlaylist.description);
    });

    it('should preserve playlist tracks when modifying its information', async () => {
        const track = await findTrack();
        const playlist = await createPlaylist([track]);

        const modifiedPlaylist: Playlist = {
            ...playlist,
            name: 'Updated playlist'
        };

        await firstValueFrom(playlistService.modifyPlaylist(playlist.id, modifiedPlaylist));

        const savedPlaylist = await firstValueFrom(playlistService.getPlaylist(playlist.id));

        expect(savedPlaylist.name).toBe(modifiedPlaylist.name);
        expect(savedPlaylist.tracks.map((item: Track) => item.id)).toEqual([track.id]);
        expect(savedPlaylist.size).toBe(1);
    }, 120000);

    it('should modify the tracks contained in a playlist', async () => {
        const [firstTrack, secondTrack] = await findTwoTracks();
        const playlist = await createPlaylist([firstTrack]);

        const modifiedPlaylist: Playlist = {
            ...playlist,
            size: 2,
            tracks: [firstTrack, secondTrack]
        };

        await firstValueFrom(playlistService.modifyPlaylist(playlist.id, modifiedPlaylist));

        const savedPlaylist = await firstValueFrom(playlistService.getPlaylist(playlist.id));

        expect(savedPlaylist.tracks.map((item: Track) => item.id)).toEqual([firstTrack.id, secondTrack.id]);
        expect(savedPlaylist.size).toBe(2);
    }, 120000);

    it('should modify a playlist using PUT with CSRF protection', async () => {
        const playlist = await createPlaylist();

        const modifiedPlaylist: Playlist = {
            ...playlist,
            name: 'Updated playlist'
        };

        environment.session.requests.length = 0;

        await firstValueFrom(playlistService.modifyPlaylist(playlist.id, modifiedPlaylist));

        const request = getRequest('PUT', `${playlistUrl}/${playlist.id}`);

        expect(request.body).toEqual(modifiedPlaylist);

        expectCsrfProtection(request);
    });

    /* Add songs to playlists */

    it('should add a song to an existing playlist', async () => {
        const track = await findTrack();
        const playlist = await createPlaylist();

        await firstValueFrom(playlistService.addSongToPlaylist(playlist.id, track.id));

        const savedPlaylist = await firstValueFrom(playlistService.getPlaylist(playlist.id));

        expect(savedPlaylist.tracks.some((item: Track) => item.id === track.id)).toBe(true);
        expect(savedPlaylist.size).toBe(1);
    }, 120000);

    it('should preserve existing songs when adding another song', async () => {
        const [firstTrack, secondTrack] = await findTwoTracks();
        const playlist = await createPlaylist([firstTrack]);

        await firstValueFrom(playlistService.addSongToPlaylist(playlist.id, secondTrack.id));

        const savedPlaylist = await firstValueFrom(playlistService.getPlaylist(playlist.id));

        expect(savedPlaylist.tracks.map((item: Track) => item.id)).toEqual([firstTrack.id, secondTrack.id]);
        expect(savedPlaylist.size).toBe(2);
    }, 120000);

    it('should add a song using POST with CSRF protection', async () => {
        const track = await findTrack();
        const playlist = await createPlaylist();

        environment.session.requests.length = 0;

        await firstValueFrom(playlistService.addSongToPlaylist(playlist.id, track.id));

        const request = getRequest('POST', `${playlistUrl}/${playlist.id}/add/${track.id}`);

        expect(request.body).toBeNull();

        expectCsrfProtection(request);
    }, 120000);

    /* Playlist playback */

    it('should play a playlist and return its track using the real API', async () => {
        const track = await findTrack();
        const playlist = await createPlaylist([track]);

        const playingTrack = await firstValueFrom(playlistService.playPlaylist(playlist.id));

        expect(playingTrack).not.toBeNull();
        expect(playingTrack?.name).toBe(track.name);
    }, 120000);

    it('should update the currently playing track when playing a playlist', async () => {
        const track = await findTrack();
        const playlist = await createPlaylist([track]);

        const playingTrack = await firstValueFrom(playlistService.playPlaylist(playlist.id));
        const currentTrack = await firstValueFrom(queueService.getTrackPlaying());

        expect(playingTrack).not.toBeNull();
        expect(currentTrack).toEqual(playingTrack);
    }, 120000);

    it('should return the TrackPlayer model when playing a playlist', async () => {
        const track = await findTrack();
        const playlist = await createPlaylist([track]);

        const playingTrack = await firstValueFrom(playlistService.playPlaylist(playlist.id));

        expect(playingTrack).not.toBeNull();
        expect(playingTrack).toHaveProperty('spotifyId');
        expect(playingTrack).toHaveProperty('duration');
        expect(playingTrack).toHaveProperty('formatDuration');
        expect(playingTrack!.duration).toBeGreaterThan(0);
        expect(Number.isInteger(playingTrack!.duration)).toBe(true);

        const totalSeconds = Math.floor(playingTrack!.duration / 1000);
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;

        expect(playingTrack!.formatDuration).toBe(`${minutes}:${seconds.toString().padStart(2, '0')}`);

        if (playingTrack!.spotifyId !== null) {
            expect(playingTrack!.spotifyId).toMatch(/^[a-zA-Z0-9]{22}$/);
        }
    }, 120000);

    it('should play a playlist using POST with CSRF protection', async () => {
        const track = await findTrack();
        const playlist = await createPlaylist([track]);

        environment.session.requests.length = 0;

        await firstValueFrom(playlistService.playPlaylist(playlist.id));

        const request = getRequest('POST', `${playlistUrl}/${playlist.id}/play`);

        expect(request.body).toBeNull();

        expectCsrfProtection(request);
    }, 120000);

    /* Playlist deletion */

    it('should delete a playlist using the real API', async () => {
        const playlist = await createPlaylist();

        await firstValueFrom(playlistService.deletePlaylist(playlist.id));

        const page = await firstValueFrom(playlistService.getUserPlaylists());

        expect(page.content.some((item: Playlist) => item.id === playlist.id)).toBe(false);
        expect(page.totalElements).toBe(0);
    });

    it('should preserve other playlists when deleting a playlist', async () => {
        const firstPlaylist = await createPlaylist();
        const secondPlaylist = await createPlaylist();

        await firstValueFrom(playlistService.deletePlaylist(firstPlaylist.id));

        const page = await firstValueFrom(playlistService.getUserPlaylists());

        expect(page.content.some((item: Playlist) => item.id === firstPlaylist.id)).toBe(false);
        expect(page.content.some((item: Playlist) => item.id === secondPlaylist.id)).toBe(true);
        expect(page.totalElements).toBe(1);
    });

    it('should delete a playlist using DELETE with CSRF protection', async () => {
        const playlist = await createPlaylist();

        environment.session.requests.length = 0;

        await firstValueFrom(playlistService.deletePlaylist(playlist.id));

        const request = getRequest('DELETE', `${playlistUrl}/${playlist.id}`);

        expectCsrfProtection(request);
    });

    /* Authentication restrictions */

    const protectedOperations: [string, (service: PlaylistService, playlist: Playlist) => Observable<unknown>][] = [
        ['getUserPlaylists', service => service.getUserPlaylists()],
        ['getPlaylist', (service, playlist) => service.getPlaylist(playlist.id)],
        ['addPlaylist', service => service.addPlaylist(generatePlaylist())],
        ['playPlaylist', (service, playlist) => service.playPlaylist(playlist.id)],
        ['modifyPlaylist', (service, playlist) => service.modifyPlaylist(playlist.id, playlist)],
        ['deletePlaylist', (service, playlist) => service.deletePlaylist(playlist.id)],
        ['addSongToPlaylist', (service, playlist) => service.addSongToPlaylist(playlist.id, 1)]
    ];

    it.each(protectedOperations)('should reject unauthenticated %s requests', async (_name, operation) => {
        const playlist = await createPlaylist();

        environment.session.clear();

        await expect(firstValueFrom(operation(playlistService, playlist))).rejects.toMatchObject({
            status: 401
        });
    });

    /* User isolation */

    it('should maintain separate personal playlists for different users', async () => {
        const firstPlaylist = await createPlaylist();

        const firstUserCookies = new Map<string, string>(environment.session.cookies);

        environment.session.clear();

        await registerTestUser(authService);

        const initialSecondUserPage = await firstValueFrom(playlistService.getUserPlaylists());

        expect(initialSecondUserPage.content).toEqual([]);

        const secondPlaylist = await createPlaylist();

        const secondUserPage = await firstValueFrom(playlistService.getUserPlaylists());

        expect(secondUserPage.content.some((item: Playlist) => item.id === secondPlaylist.id)).toBe(true);
        expect(secondUserPage.content.some((item: Playlist) => item.id === firstPlaylist.id)).toBe(false);

        environment.session.clear();

        for (const [name, value] of firstUserCookies) {
            environment.session.cookies.set(name, value);
        }

        const firstUserPage = await firstValueFrom(playlistService.getUserPlaylists());

        expect(firstUserPage.content.some((item: Playlist) => item.id === firstPlaylist.id)).toBe(true);
        expect(firstUserPage.content.some((item: Playlist) => item.id === secondPlaylist.id)).toBe(false);
    });

    /* Player and PlaylistSelector integration */

    it('should create, display and delete a playlist using the real API', async () => {
        const playlist = await createPlaylist();

        await authenticateCurrentUser();

        const fixture: ComponentFixture<Player> = TestBed.createComponent(Player);

        try {
            fixture.detectChanges();

            const playlistSelectorElement = fixture.debugElement.query(By.directive(PlaylistSelector));

            expect(playlistSelectorElement).not.toBeNull();

            const playlistSelector: PlaylistSelector = playlistSelectorElement.componentInstance;

            await vi.waitFor(() => {
                fixture.detectChanges();

                expect(playlistSelector.personalPlaylists().some((item: Playlist) => item.id === playlist.id)).toBe(true);
            }, { timeout: 5000 });

            const element: HTMLElement = fixture.nativeElement;
            const displayedPlaylists: NodeListOf<HTMLElement> = element.querySelectorAll('app-playlist-card');

            expect(displayedPlaylists.length).toBeGreaterThan(0);
            expect(Array.from(displayedPlaylists).some(item => item.textContent?.includes(playlist.name))).toBe(true);
            expect(element.querySelector('mat-paginator')).not.toBeNull();

            // Delete the playlist using the real API

            await firstValueFrom(playlistService.deletePlaylist(playlist.id));

            const updatedPage = await firstValueFrom(playlistService.getUserPlaylists(0, 100));

            expect(updatedPage.content.some((item: Playlist) => item.id === playlist.id)).toBe(false);

            // Reload the personal playlists

            playlistSelector.getPersonalPlaylists();

            await vi.waitFor(() => {
                fixture.detectChanges();

                expect(playlistSelector.personalPlaylists().some((item: Playlist) => item.id === playlist.id)).toBe(false);
            }, { timeout: 5000 });

            const updatedPlaylists: NodeListOf<HTMLElement> = element.querySelectorAll('app-playlist-card');

            expect(Array.from(updatedPlaylists).some(item => item.textContent?.includes(playlist.name))).toBe(false);
        } finally {
            fixture.destroy();
        }
    }, 30000);

    it('should display an updated playlist after refreshing the PlaylistSelector', async () => {
        const playlist = await createPlaylist();

        await authenticateCurrentUser();

        const fixture: ComponentFixture<Player> = TestBed.createComponent(Player);

        try {
            fixture.detectChanges();

            const playlistSelector: PlaylistSelector = fixture.debugElement.query(By.directive(PlaylistSelector)).componentInstance;

            await vi.waitFor(() => {
                fixture.detectChanges();

                expect(playlistSelector.personalPlaylists().some((item: Playlist) => item.id === playlist.id)).toBe(true);
            }, { timeout: 5000 });

            const modifiedPlaylist: Playlist = {
                ...playlist,
                name: 'Updated playlist'
            };

            await firstValueFrom(playlistService.modifyPlaylist(playlist.id, modifiedPlaylist));

            playlistSelector.getPersonalPlaylists();

            await vi.waitFor(() => {
                fixture.detectChanges();

                expect(playlistSelector.personalPlaylists().find((item: Playlist) => item.id === playlist.id)?.name).toBe(modifiedPlaylist.name);

                const displayedPlaylists: NodeListOf<HTMLElement> = fixture.nativeElement.querySelectorAll('app-playlist-card');

                expect(Array.from(displayedPlaylists).some(item => item.textContent?.includes(modifiedPlaylist.name))).toBe(true);
            }, { timeout: 5000 });
        } finally {
            fixture.destroy();
        }
    }, 30000);
});
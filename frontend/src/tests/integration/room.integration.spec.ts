import { Component, input, output, forwardRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpClient, HttpRequest } from '@angular/common/http';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { SafeUrl } from '@angular/platform-browser';
import { firstValueFrom, Observable } from 'rxjs';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

import { Overview } from '../../app/pages/rooms/room-overview/overview';
import { PlayerComponent } from '../../app/components/player-component/player-component';
import { SearchComponent } from '../../app/components/search-component/search-component';
import { TrackCard } from '../../app/components/cards/track-card/track-card';
import { QRCodeComponent } from 'angularx-qrcode';

import { Room } from '../../app/model/room.model';
import { Playlist } from '../../app/model/playlist.model';
import { Track, TrackPlayer } from '../../app/model/track.model';
import { SearchResponse } from '../../app/model/search.model';

import { AuthService } from '../../app/services/auth.services';
import { RoomService } from '../../app/services/room.services';
import { PlaylistService } from '../../app/services/playlist.services';

import { createAuthTestEnvironment, mockSpotifyPlayback, registerTestUser } from './support/auth-support';

// Child component stubs

@Component({
    selector: 'app-player-component',
    standalone: true,
    template: '',
    providers: [{
        provide: PlayerComponent,
        useExisting: forwardRef(() => PlayerComponentStub)
    }]
})
class PlayerComponentStub {
    mode = input<number>(1);
    roomId = input<number>();
    showControls = input<boolean>(true);
    queueChanged = output<void>();

    refreshRoomControls = vi.fn();
    loadRoomCurrentTrack = vi.fn();
}

@Component({
    selector: 'app-search-component',
    standalone: true,
    template: ''
})
class SearchComponentStub {
    trackSelected = output<Track>();
    trackMode = input<number>(3);
}

@Component({
    selector: 'app-track-card',
    standalone: true,
    template: '<p>{{ track().name }}</p>'
})
class TrackCardStub {
    track = input.required<Track>();
    mode = input<number>(1);
}

@Component({
    selector: 'qrcode',
    standalone: true,
    template: ''
})
class QRCodeStub {
    qrdata = input<string>('');
    width = input<number>(0);
    colorDark = input<string>('');
    errorCorrectionLevel = input<string>('M');
    qrCodeURL = output<SafeUrl>();
}

describe('RoomService Integration', () => {
    let authService: AuthService;
    let roomService: RoomService;
    let playlistService: PlaylistService;
    let http: HttpClient;

    let environment: ReturnType<typeof createAuthTestEnvironment>;
    let spotify: ReturnType<typeof mockSpotifyPlayback>;

    let createdRoom: Room | null;
    let hostCookies: Map<string, string>;

    const apiUrl = 'https://127.0.0.1:8443/api/v1';
    const roomUrl = `${apiUrl}/rooms`;
    const csrfUrl = `${apiUrl}/auth/csrf`;

    const routeMock = {
        snapshot: {
            paramMap: convertToParamMap({})
        }
    };

    const snackBarMock = {
        open: vi.fn()
    };

    const trackCache = new Map<string, Track[]>();

    beforeEach(async () => {
        vi.clearAllMocks();

        environment = createAuthTestEnvironment();

        createdRoom = null;
        hostCookies = new Map<string, string>();

        routeMock.snapshot.paramMap = convertToParamMap({});

        await TestBed.configureTestingModule({
            imports: [Overview],
            providers: [
                ...environment.providers,
                {
                    provide: ActivatedRoute,
                    useValue: routeMock
                },
                {
                    provide: MatSnackBar,
                    useValue: snackBarMock
                }
            ]
        }).overrideComponent(Overview, {
            remove: {
                imports: [QRCodeComponent, PlayerComponent, SearchComponent, TrackCard]
            },
            add: {
                imports: [QRCodeStub, PlayerComponentStub, SearchComponentStub, TrackCardStub]
            }
        }).compileComponents();

        authService = TestBed.inject(AuthService);
        roomService = TestBed.inject(RoomService);
        playlistService = TestBed.inject(PlaylistService);
        http = TestBed.inject(HttpClient);

        spotify = mockSpotifyPlayback();

        await registerTestUser(authService);

        expect(environment.session.cookies.has('AuthToken')).toBe(true);

        hostCookies = new Map<string, string>(environment.session.cookies);

        environment.session.requests.length = 0;
    });

    afterEach(async () => {
        try {
            if (createdRoom) {
                restoreSession(hostCookies);

                await firstValueFrom(roomService.closeRoom(createdRoom.code));
            }
        } finally {
            authService.setCurrentUser(null);

            spotify.playback.activeRoomId.set(null);
            spotify.playback.activeRoomRole.set(null);

            environment.session.clear();

            vi.restoreAllMocks();
        }
    }, 30000);

    // Test helpers

    function restoreSession(cookies: Map<string, string>): void {
        environment.session.clear();

        for (const [name, value] of cookies) {
            environment.session.cookies.set(name, value);
        }
    }

    async function findTrack(search = 'Blinding Lights', excludedIds: number[] = []): Promise<Track> {
        let tracks = trackCache.get(search);

        if (!tracks) {
            const results = await firstValueFrom(
                http.get<SearchResponse>(`${apiUrl}/search`, {
                    params: { search },
                    withCredentials: true
                })
            );

            tracks = results.tracks;
            trackCache.set(search, tracks);
        }

        const track = tracks.find(
            (track: Track) => !excludedIds.includes(track.id)
        );

        expect(track).toBeDefined();

        return structuredClone(track!);
    }

    async function findTwoTracks(): Promise<[Track, Track]> {
        const firstTrack = await findTrack();
        const secondTrack = await findTrack('Save Your Tears', [firstTrack.id]);

        return [firstTrack, secondTrack];
    }

    async function createPlaylist(tracks: Track[]): Promise<Playlist> {
        const uniqueId = crypto.randomUUID().replace(/-/g, '').slice(0, 20);

        const playlist: Playlist = {
            id: 0,
            name: `Test playlist ${uniqueId}`,
            description: 'Room integration test playlist',
            creationDate: new Date().toISOString(),
            size: tracks.length,
            image: '',
            tracks
        };

        await firstValueFrom(playlistService.addPlaylist(playlist));

        const playlists = await firstValueFrom(playlistService.getUserPlaylists(0, 100));

        const savedPlaylist = playlists.content.find((item: Playlist) => item.name === playlist.name);

        expect(savedPlaylist).toBeDefined();

        return savedPlaylist!;
    }

    async function createTestRoom(tracks?: Track[]): Promise<Room> {
        const playlist = await createPlaylist(tracks ?? [await findTrack()]);

        createdRoom = await firstValueFrom(roomService.createRoom(playlist));

        hostCookies = new Map<string, string>(environment.session.cookies);

        expect(createdRoom).not.toBeNull();
        expect(createdRoom.role).toBe('HOST');

        return createdRoom;
    }

    async function joinAsRegisteredUser(room: Room): Promise<void> {
        environment.session.clear();

        await registerTestUser(authService);

        expect(environment.session.cookies.has('AuthToken')).toBe(true);

        await firstValueFrom(roomService.joinRoom(room.code));
    }

    async function joinAsGuest(room: Room, username?: string): Promise<void> {
        environment.session.clear();

        const guestName = username ?? `guest_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;

        await firstValueFrom(roomService.joinRoom(room.code, guestName));

        expect(environment.session.cookies.has('AuthToken')).toBe(false);
        expect(environment.session.cookies.has('guestToken')).toBe(true);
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

    /* Initial room state */

    it('should return null when the user has no active room', async () => {
        const activeRoom = await firstValueFrom(roomService.getActiveRoomCode());

        expect(activeRoom).toBeNull();
    });

    it('should return null when an anonymous user has no active room', async () => {
        environment.session.clear();

        const activeRoom = await firstValueFrom(roomService.getActiveRoomCode());

        expect(activeRoom).toBeNull();
    });

    /* Room creation */

    it('should create a room using the real API', async () => {
        const room = await createTestRoom();

        expect(room.id).toBeGreaterThan(0);
        expect(room.code).toHaveLength(6);
        expect(room.role).toBe('HOST');
        expect(room.defaultPlaylist).toBeDefined();
    }, 120000);

    it('should associate the selected playlist with the room', async () => {
        const track = await findTrack();
        const playlist = await createPlaylist([track]);

        createdRoom = await firstValueFrom(roomService.createRoom(playlist));

        hostCookies = new Map<string, string>(environment.session.cookies);

        expect(createdRoom.defaultPlaylist.id).toBe(playlist.id);
        expect(createdRoom.defaultPlaylist.name).toBe(playlist.name);
    }, 120000);

    it('should retrieve the active room code after creating a room', async () => {
        const room = await createTestRoom();

        const activeRoom = await firstValueFrom(roomService.getActiveRoomCode());

        expect(activeRoom?.code).toBe(room.code);
    }, 120000);

    it('should create a room using POST with CSRF protection', async () => {
        const room = await createTestRoom();

        const request = getRequest('POST', `${roomUrl}/create`);

        expect(request.body).toEqual({
            playlistId: room.defaultPlaylist.id
        });

        expectCsrfProtection(request);
    }, 120000);

    it('should reject room creation with a nonexistent playlist', async () => {
        const track = await findTrack();
        const playlist = await createPlaylist([track]);

        await expect(firstValueFrom(roomService.createRoom({ ...playlist, id: -1 }))).rejects.toMatchObject({
            status: 404
        });
    }, 120000);

    it('should reject creating another room while already hosting one', async () => {
        const room = await createTestRoom();

        await expect(firstValueFrom(roomService.createRoom(room.defaultPlaylist))).rejects.toMatchObject({
            status: 409
        });
    }, 120000);

    it('should reject room creation for an unauthenticated user', async () => {
        const track = await findTrack();
        const playlist = await createPlaylist([track]);

        environment.session.clear();

        await expect(firstValueFrom(roomService.createRoom(playlist))).rejects.toMatchObject({
            status: 401
        });
    }, 120000);

    /* Room retrieval */

    it('should retrieve the room information as host', async () => {
        const created = await createTestRoom();

        const room = await firstValueFrom(roomService.getRoom(created.code));

        expect(room.id).toBe(created.id);
        expect(room.code).toBe(created.code);
        expect(room.role).toBe('HOST');
        expect(room.defaultPlaylist.id).toBe(created.defaultPlaylist.id);
    }, 120000);

    it('should retrieve room information using GET with credentials', async () => {
        const room = await createTestRoom();

        environment.session.requests.length = 0;

        await firstValueFrom(roomService.getRoom(room.code));

        const request = getRequest('GET', `${roomUrl}/${room.code}`);

        expect(request.withCredentials).toBe(true);
        expect(request.headers.has('X-XSRF-TOKEN')).toBe(false);
        expect(environment.session.requests.length).toBe(1);
    }, 120000);

    /* Registered participants */

    it('should allow a registered user to join a room', async () => {
        const room = await createTestRoom();

        await joinAsRegisteredUser(room);

        const joinedRoom = await firstValueFrom(roomService.getRoom(room.code));

        expect(joinedRoom.id).toBe(room.id);
        expect(joinedRoom.code).toBe(room.code);
        expect(joinedRoom.role).toBe('PARTICIPANT');
    }, 120000);

    it('should retrieve the active room code for a registered participant', async () => {
        const room = await createTestRoom();

        await joinAsRegisteredUser(room);

        const activeRoom = await firstValueFrom(roomService.getActiveRoomCode());

        expect(activeRoom?.code).toBe(room.code);
    }, 120000);

    it('should join a room using POST with CSRF protection', async () => {
        const room = await createTestRoom();

        await joinAsRegisteredUser(room);

        const request = getRequest('POST', `${roomUrl}/join`);

        expect(request.body).toMatchObject({
            code: room.code
        });

        expectCsrfProtection(request);
    }, 120000);

    /* Anonymous participants */

    it('should allow an anonymous user to join a room with a username', async () => {
        const room = await createTestRoom();

        await joinAsGuest(room);

        const joinedRoom = await firstValueFrom(roomService.getRoom(room.code));

        expect(joinedRoom.id).toBe(room.id);
        expect(joinedRoom.role).toBe('PARTICIPANT');
    }, 120000);

    it('should retrieve the active room code for an anonymous participant', async () => {
        const room = await createTestRoom();

        await joinAsGuest(room);

        const activeRoom = await firstValueFrom(roomService.getActiveRoomCode());

        expect(activeRoom?.code).toBe(room.code);
    }, 120000);

    it('should send the guest username when joining a room', async () => {
        const room = await createTestRoom();
        const username = 'TestGuest';

        await joinAsGuest(room, username);

        const request = getRequest('POST', `${roomUrl}/join`);

        expect(request.body).toEqual({
            code: room.code,
            username
        });

        expectCsrfProtection(request);
    }, 120000);

    it('should reject anonymous participants using an existing guest username', async () => {
        const room = await createTestRoom();

        await joinAsGuest(room, 'TestGuest');

        environment.session.clear();

        await expect(firstValueFrom(roomService.joinRoom(room.code, 'TestGuest'))).rejects.toMatchObject({
            status: 409
        });
    }, 120000);

    /* Session isolation */

    it('should maintain separate host and participant sessions', async () => {
        const room = await createTestRoom();

        await joinAsRegisteredUser(room);

        const participantCookies = new Map<string, string>(environment.session.cookies);

        const participantRoom = await firstValueFrom(roomService.getRoom(room.code));

        expect(participantRoom.role).toBe('PARTICIPANT');

        restoreSession(hostCookies);

        const hostRoom = await firstValueFrom(roomService.getRoom(room.code));

        expect(hostRoom.role).toBe('HOST');

        restoreSession(participantCookies);

        const restoredRoom = await firstValueFrom(roomService.getRoom(room.code));

        expect(restoredRoom.role).toBe('PARTICIPANT');
    }, 120000);

    /* Room queue */

    it('should retrieve the room queue using GET and credentials', async () => {
        const room = await createTestRoom();

        environment.session.requests.length = 0;

        const queue = await firstValueFrom(roomService.getRoomQueue(room.id));

        expect(Array.isArray(queue)).toBe(true);

        const request = getRequest('GET', `${roomUrl}/${room.id}/queue`);

        expect(request.withCredentials).toBe(true);
        expect(request.headers.has('X-XSRF-TOKEN')).toBe(false);
    }, 120000);

    it('should add a track to the room queue as host', async () => {
        const track = await findTrack();
        const room = await createTestRoom([track]);

        await firstValueFrom(roomService.addTrackAsHost(room.id, track));

        const queue = await firstValueFrom(roomService.getRoomQueue(room.id));

        expect(queue.some(item => item.id === track.id)).toBe(true);
    }, 120000);

    it('should send the complete track when adding it as host', async () => {
        const track = await findTrack();
        const room = await createTestRoom([track]);

        environment.session.requests.length = 0;

        await firstValueFrom(roomService.addTrackAsHost(room.id, track));

        const request = getRequest('POST', `${roomUrl}/${room.id}/add-as-host`);

        expect(request.body).toEqual(track);

        expectCsrfProtection(request);
    }, 120000);

    it('should allow a registered participant to add tracks to the room queue', async () => {
        const track = await findTrack();
        const room = await createTestRoom([track]);

        await joinAsRegisteredUser(room);

        await firstValueFrom(roomService.addTrackAsParticipant(room.id, track));

        const queue = await firstValueFrom(roomService.getRoomQueue(room.id));

        expect(queue.some(item => item.id === track.id)).toBe(true);
    }, 120000);

    it('should allow an anonymous participant to add tracks to the room queue', async () => {
        const track = await findTrack();
        const room = await createTestRoom([track]);

        await joinAsGuest(room);

        await firstValueFrom(roomService.addTrackAsParticipant(room.id, track));

        const queue = await firstValueFrom(roomService.getRoomQueue(room.id));

        expect(queue.some(item => item.id === track.id)).toBe(true);
    }, 120000);

    it('should send the complete track with CSRF protection when adding it as participant', async () => {
        const track = await findTrack();
        const room = await createTestRoom([track]);

        await joinAsRegisteredUser(room);

        environment.session.requests.length = 0;

        await firstValueFrom(roomService.addTrackAsParticipant(room.id, track));

        const request = getRequest('POST', `${roomUrl}/${room.id}/add-as-participant`);

        expect(request.body).toEqual(track);

        expectCsrfProtection(request);
    }, 120000);

    it('should synchronize the room queue between host and participant sessions', async () => {
        const [firstTrack, secondTrack] = await findTwoTracks();
        const room = await createTestRoom([firstTrack]);

        await firstValueFrom(roomService.addTrackAsHost(room.id, firstTrack));

        hostCookies = new Map<string, string>(environment.session.cookies);

        await joinAsRegisteredUser(room);

        await firstValueFrom(roomService.addTrackAsParticipant(room.id, secondTrack));

        const participantQueue = await firstValueFrom(roomService.getRoomQueue(room.id));

        expect(participantQueue.some(item => item.id === firstTrack.id)).toBe(true);
        expect(participantQueue.some(item => item.id === secondTrack.id)).toBe(true);

        restoreSession(hostCookies);

        const hostQueue = await firstValueFrom(roomService.getRoomQueue(room.id));

        expect(hostQueue).toEqual(participantQueue);
    }, 120000);

    /* Room playback */

    it('should advance to the next room track as host', async () => {
        const track = await findTrack();
        const room = await createTestRoom([track]);

        await firstValueFrom(roomService.addTrackAsHost(room.id, track));

        const nextTrack = await firstValueFrom(roomService.getNextRoomTrack(room.id));

        expect(nextTrack).not.toBeNull();
        expect(nextTrack?.name).toBe(track.name);

        const currentTrack = await firstValueFrom(roomService.getRoomPlayingTrack(room.id));

        expect(currentTrack).toEqual(nextTrack);
    }, 120000);

    it('should return TrackPlayer information when advancing room playback', async () => {
        const track = await findTrack();
        const room = await createTestRoom([track]);

        await firstValueFrom(roomService.addTrackAsHost(room.id, track));

        const playingTrack: TrackPlayer | null = await firstValueFrom(roomService.getNextRoomTrack(room.id));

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

    it('should navigate to the previously played room track', async () => {
        const [firstTrack, secondTrack] = await findTwoTracks();
        const room = await createTestRoom([firstTrack]);

        await firstValueFrom(roomService.addTrackAsHost(room.id, firstTrack));
        await firstValueFrom(roomService.addTrackAsHost(room.id, secondTrack));

        const firstPlayingTrack = await firstValueFrom(roomService.getNextRoomTrack(room.id));
        const secondPlayingTrack = await firstValueFrom(roomService.getNextRoomTrack(room.id));

        expect(firstPlayingTrack).not.toBeNull();
        expect(secondPlayingTrack).not.toBeNull();

        const previousTrack = await firstValueFrom(roomService.getPreviousRoomTrack(room.id));

        expect(previousTrack).toEqual(firstPlayingTrack);

        const currentTrack = await firstValueFrom(roomService.getRoomPlayingTrack(room.id));

        expect(currentTrack).toEqual(previousTrack);
    }, 120000);

    it('should request the next room track using POST with CSRF protection', async () => {
        const room = await createTestRoom();

        environment.session.requests.length = 0;

        await firstValueFrom(roomService.getNextRoomTrack(room.id));

        const request = getRequest('POST', `${roomUrl}/${room.id}/next`);

        expect(request.body).toEqual({});

        expectCsrfProtection(request);
    }, 120000);

    it('should request the previous room track using POST with CSRF protection', async () => {
        const room = await createTestRoom();

        environment.session.requests.length = 0;

        await firstValueFrom(roomService.getPreviousRoomTrack(room.id));

        const request = getRequest('POST', `${roomUrl}/${room.id}/previous`);

        expect(request.body).toEqual({});

        expectCsrfProtection(request);
    }, 120000);

    /* Room navigation controls */

    it('should report that a next track is available after adding a track', async () => {
        const track = await findTrack();
        const room = await createTestRoom([track]);

        await firstValueFrom(roomService.addTrackAsHost(room.id, track));

        const hasNext = await firstValueFrom(roomService.queueHasNext(room.id));

        expect(hasNext).toBe(true);
    }, 120000);

    it('should report that a previous track is available after advancing playback', async () => {
        const [firstTrack, secondTrack] = await findTwoTracks();
        const room = await createTestRoom([firstTrack]);

        await firstValueFrom(roomService.addTrackAsHost(room.id, firstTrack));
        await firstValueFrom(roomService.addTrackAsHost(room.id, secondTrack));

        await firstValueFrom(roomService.getNextRoomTrack(room.id));
        await firstValueFrom(roomService.getNextRoomTrack(room.id));

        const hasPrevious = await firstValueFrom(roomService.queueHasPrevious(room.id));

        expect(hasPrevious).toBe(true);
    }, 120000);

    it('should check next-track availability using GET with credentials', async () => {
        const room = await createTestRoom();

        environment.session.requests.length = 0;

        const hasNext = await firstValueFrom(roomService.queueHasNext(room.id));

        expect(typeof hasNext).toBe('boolean');

        const request = getRequest('GET', `${roomUrl}/${room.id}/has-next`);

        expect(request.withCredentials).toBe(true);
        expect(request.headers.has('X-XSRF-TOKEN')).toBe(false);
    }, 120000);

    it('should check previous-track availability using GET with credentials', async () => {
        const room = await createTestRoom();

        environment.session.requests.length = 0;

        const hasPrevious = await firstValueFrom(roomService.queueHasPrevious(room.id));

        expect(typeof hasPrevious).toBe('boolean');

        const request = getRequest('GET', `${roomUrl}/${room.id}/has-previous`);

        expect(request.withCredentials).toBe(true);
        expect(request.headers.has('X-XSRF-TOKEN')).toBe(false);
    }, 120000);

    /* Currently playing track */

    it('should retrieve the current room track using GET with credentials', async () => {
        const room = await createTestRoom();

        environment.session.requests.length = 0;

        await firstValueFrom(roomService.getRoomPlayingTrack(room.id));

        const request = getRequest('GET', `${roomUrl}/${room.id}/playing`);

        expect(request.withCredentials).toBe(true);
        expect(request.headers.has('X-XSRF-TOKEN')).toBe(false);
    }, 120000);

    it('should retrieve the same playing track for the host and a registered participant', async () => {
        const track = await findTrack();
        const room = await createTestRoom([track]);

        await firstValueFrom(roomService.addTrackAsHost(room.id, track));
        await firstValueFrom(roomService.getNextRoomTrack(room.id));

        const hostTrack = await firstValueFrom(roomService.getRoomPlayingTrack(room.id));

        expect(hostTrack).not.toBeNull();

        await joinAsRegisteredUser(room);

        const participantTrack = await firstValueFrom(roomService.getRoomPlayingTrack(room.id));

        expect(participantTrack).toEqual(hostTrack);
    }, 120000);

    it('should allow an anonymous participant to retrieve the current room track', async () => {
        const track = await findTrack();
        const room = await createTestRoom([track]);

        await firstValueFrom(roomService.addTrackAsHost(room.id, track));

        const playingTrack = await firstValueFrom(roomService.getNextRoomTrack(room.id));

        expect(playingTrack).not.toBeNull();

        await joinAsGuest(room);

        const guestTrack = await firstValueFrom(roomService.getRoomPlayingTrack(room.id));

        expect(guestTrack).toEqual(playingTrack);
    }, 120000);

    /* Host permissions */

    const hostOperations: [string, (service: RoomService, room: Room, track: Track) => Observable<unknown>][] = [
        ['addTrackAsHost', (service, room, track) => service.addTrackAsHost(room.id, track)],
        ['getNextRoomTrack', (service, room) => service.getNextRoomTrack(room.id)],
        ['getPreviousRoomTrack', (service, room) => service.getPreviousRoomTrack(room.id)],
        ['queueHasNext', (service, room) => service.queueHasNext(room.id)],
        ['queueHasPrevious', (service, room) => service.queueHasPrevious(room.id)],
        ['closeRoom', (service, room) => service.closeRoom(room.code)]
    ];

    it.each(hostOperations)('should reject %s requests from a registered participant', async (_name, operation) => {
        const track = await findTrack();
        const room = await createTestRoom([track]);

        await joinAsRegisteredUser(room);

        await expect(firstValueFrom(operation(roomService, room, track))).rejects.toMatchObject({
            status: 403
        });
    }, 120000);

    /* Participants */

    it('should retrieve room participants using the real API', async () => {
        const room = await createTestRoom();

        await joinAsRegisteredUser(room);

        restoreSession(hostCookies);

        const participants = await firstValueFrom(roomService.getParticipants(room.id, 0, 10));

        expect(Array.isArray(participants.content)).toBe(true);
        expect(participants.content.length).toBeGreaterThan(0);
    }, 120000);

    it('should send pagination parameters when retrieving participants', async () => {
        const room = await createTestRoom();

        environment.session.requests.length = 0;

        await firstValueFrom(roomService.getParticipants(room.id, 0, 5));

        const request = getRequest('GET', `${roomUrl}/${room.id}/participants`);

        expect(request.params.get('page')).toBe('0');
        expect(request.params.get('size')).toBe('5');
        expect(request.withCredentials).toBe(true);
        expect(request.headers.has('X-XSRF-TOKEN')).toBe(false);
    }, 120000);

    it('should respect the requested participant page size', async () => {
        const room = await createTestRoom();

        await joinAsRegisteredUser(room);
        await joinAsGuest(room);

        restoreSession(hostCookies);

        const participants = await firstValueFrom(roomService.getParticipants(room.id, 0, 1));

        expect(participants.content.length).toBe(1);
    }, 120000);

    /* Room history */

    it('should retrieve the room playback history', async () => {
        const track = await findTrack();
        const room = await createTestRoom([track]);

        await firstValueFrom(roomService.addTrackAsHost(room.id, track));
        await firstValueFrom(roomService.getNextRoomTrack(room.id));
        await firstValueFrom(roomService.getNextRoomTrack(room.id));

        const playedSongs = await firstValueFrom(roomService.getPlayedSongs(room.id));

        expect(Array.isArray(playedSongs)).toBe(true);
        expect(playedSongs.length).toBeGreaterThan(0);
    }, 120000);

    it('should retrieve the songs added by the current room user', async () => {
        const track = await findTrack();
        const room = await createTestRoom([track]);

        await firstValueFrom(roomService.addTrackAsHost(room.id, track));

        const mySongs = await firstValueFrom(roomService.getMyAddedSongs(room.id));

        expect(Array.isArray(mySongs)).toBe(true);
    }, 120000);

    it('should retrieve room playback history using GET with credentials', async () => {
        const room = await createTestRoom();

        environment.session.requests.length = 0;

        await firstValueFrom(roomService.getPlayedSongs(room.id));

        const request = getRequest('GET', `${roomUrl}/${room.id}/played-songs`);

        expect(request.withCredentials).toBe(true);
        expect(request.headers.has('X-XSRF-TOKEN')).toBe(false);
    }, 120000);

    it('should retrieve personally added songs using GET with credentials', async () => {
        const room = await createTestRoom();

        environment.session.requests.length = 0;

        await firstValueFrom(roomService.getMyAddedSongs(room.id));

        const request = getRequest('GET', `${roomUrl}/${room.id}/my-songs`);

        expect(request.withCredentials).toBe(true);
        expect(request.headers.has('X-XSRF-TOKEN')).toBe(false);
    }, 120000);

    /* Leave room */

    it('should allow a registered participant to leave a room', async () => {
        const room = await createTestRoom();

        await joinAsRegisteredUser(room);

        await firstValueFrom(roomService.leaveRoom(room.code));

        const activeRoom = await firstValueFrom(roomService.getActiveRoomCode());

        expect(activeRoom).toBeNull();
    }, 120000);

    it('should allow an anonymous participant to leave a room', async () => {
        const room = await createTestRoom();

        await joinAsGuest(room);

        await firstValueFrom(roomService.leaveRoom(room.code));

        const activeRoom = await firstValueFrom(roomService.getActiveRoomCode());

        expect(activeRoom).toBeNull();
    }, 120000);

    it('should preserve the active room when a participant leaves', async () => {
        const room = await createTestRoom();

        await joinAsRegisteredUser(room);

        await firstValueFrom(roomService.leaveRoom(room.code));

        restoreSession(hostCookies);

        const activeRoom = await firstValueFrom(roomService.getActiveRoomCode());

        expect(activeRoom?.code).toBe(room.code);
    }, 120000);

    it('should leave a room using POST with CSRF protection', async () => {
        const room = await createTestRoom();

        await joinAsRegisteredUser(room);

        environment.session.requests.length = 0;

        await firstValueFrom(roomService.leaveRoom(room.code));

        const request = getRequest('POST', `${roomUrl}/leave-room`);

        expect(request.body).toEqual({
            code: room.code
        });

        expectCsrfProtection(request);
    }, 120000);

    /* Close room */

    it('should allow the host to close a room', async () => {
        const room = await createTestRoom();

        await firstValueFrom(roomService.closeRoom(room.code));

        createdRoom = null;

        const activeRoom = await firstValueFrom(roomService.getActiveRoomCode());

        expect(activeRoom).toBeNull();
    }, 120000);

    it('should remove the active room from participants when the host closes it', async () => {
        const room = await createTestRoom();

        await joinAsRegisteredUser(room);

        const participantCookies = new Map<string, string>(environment.session.cookies);

        restoreSession(hostCookies);

        await firstValueFrom(roomService.closeRoom(room.code));

        createdRoom = null;

        restoreSession(participantCookies);

        const activeRoom = await firstValueFrom(roomService.getActiveRoomCode());

        expect(activeRoom).toBeNull();
    }, 120000);

    it('should close a room using POST with CSRF protection', async () => {
        const room = await createTestRoom();

        environment.session.requests.length = 0;

        await firstValueFrom(roomService.closeRoom(room.code));

        createdRoom = null;

        const request = getRequest('POST', `${roomUrl}/close-room`);

        expect(request.body).toEqual({
            code: room.code
        });

        expectCsrfProtection(request);
    }, 120000);

    it('should preserve access to room history after closing it', async () => {
        const track = await findTrack();
        const room = await createTestRoom([track]);

        await firstValueFrom(roomService.addTrackAsHost(room.id, track));

        await firstValueFrom(roomService.getNextRoomTrack(room.id));
        await firstValueFrom(roomService.getNextRoomTrack(room.id));

        const initialHistory = await firstValueFrom(roomService.getPlayedSongs(room.id));

        await firstValueFrom(roomService.closeRoom(room.code));

        createdRoom = null;

        const history = await firstValueFrom(roomService.getPlayedSongs(room.id));

        expect(Array.isArray(history)).toBe(true);
        expect(history.length).toBeGreaterThan(0);

        expect(history).toEqual(initialHistory.map(item => ({
            ...item,
            user: {
                ...item.user,
                connected: false,
                leftAt: expect.any(String)
            }
        })));
    }, 120000);

    /* Overview integration */

    it('should create a room, add a track and display its queue using the real API', async () => {
        const track = await findTrack();
        const room = await createTestRoom([track]);

        await firstValueFrom(roomService.addTrackAsHost(room.id, track));

        const queue = await firstValueFrom(roomService.getRoomQueue(room.id));

        expect(queue.some(item => item.id === track.id)).toBe(true);

        const user = await firstValueFrom(authService.getCurrentUser());

        expect(user).not.toBeNull();

        authService.setCurrentUser(user);

        await vi.waitFor(() => {
            expect(spotify.playback.simulationMode()).toBe(true);
        }, { timeout: 5000 });

        routeMock.snapshot.paramMap = convertToParamMap({
            code: room.code
        });

        const fixture: ComponentFixture<Overview> = TestBed.createComponent(Overview);

        try {
            fixture.detectChanges();

            await vi.waitFor(() => {
                fixture.detectChanges();

                expect(fixture.componentInstance.room()?.code).toBe(room.code);
                expect(fixture.componentInstance.queue().some((item: Track) => item.id === track.id)).toBe(true);
            }, { timeout: 10000 });

            const element: HTMLElement = fixture.nativeElement;

            expect(element.querySelector('.room-header h2')?.textContent).toContain(`Room ${room.code}`);
            expect(element.querySelector('.room-code')?.textContent).toContain(room.code);
            expect(element.querySelector('.default-playlist')?.textContent).toContain(room.defaultPlaylist.name);

            const displayedTracks: NodeListOf<HTMLElement> = element.querySelectorAll('app-track-card');

            expect(displayedTracks.length).toBeGreaterThan(0);
            expect(Array.from(displayedTracks).some(item => item.textContent?.includes(track.name))).toBe(true);
            expect(element.querySelector('.empty-queue')).toBeNull();
            expect(element.querySelector('#tab-name')?.textContent).toContain(`${queue.length} songs`);

            expect(spotify.playback.activeRoomId()).toBe(room.id);
            expect(spotify.playback.activeRoomRole()).toBe('HOST');

            const refreshButton: HTMLButtonElement = element.querySelector('.queue-header button')!;

            refreshButton.click();

            await vi.waitFor(() => {
                fixture.detectChanges();

                expect(fixture.componentInstance.queue().some((item: Track) => item.id === track.id)).toBe(true);
            }, { timeout: 5000 });

            const participants = await firstValueFrom(roomService.getParticipants(room.id, 0, 5));

            expect(Array.isArray(participants.content)).toBe(true);
        } finally {
            fixture.destroy();
        }
    }, 120000);

    it('should initialize Overview with participant playback permissions', async () => {
        const room = await createTestRoom();

        await joinAsRegisteredUser(room);

        const user = await firstValueFrom(authService.getCurrentUser());

        expect(user).not.toBeNull();

        authService.setCurrentUser(user);

        await vi.waitFor(() => {
            expect(spotify.playback.simulationMode()).toBe(true);
        }, { timeout: 5000 });

        routeMock.snapshot.paramMap = convertToParamMap({
            code: room.code
        });

        const fixture: ComponentFixture<Overview> = TestBed.createComponent(Overview);

        try {
            fixture.detectChanges();

            await vi.waitFor(() => {
                fixture.detectChanges();

                expect(fixture.componentInstance.room()?.role).toBe('PARTICIPANT');
                expect(spotify.playback.activeRoomId()).toBe(room.id);
                expect(spotify.playback.activeRoomRole()).toBe('PARTICIPANT');
            }, { timeout: 10000 });
        } finally {
            fixture.destroy();
        }
    }, 120000);
});
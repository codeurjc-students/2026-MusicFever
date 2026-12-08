import { Playlist } from "./playlist.model";
import { Track } from "./track.model";

export interface Room {
    id: number;
    defaultPlaylist: Playlist;
    hostName: string;
    code: string;
    role: RoomUserRole;
    numberOfParticipants: number;
    createdAt: string;
}

export type RoomUserRole = 'HOST' | 'PARTICIPANT';

export interface RoomUserPage {
    content: RoomUser[];
    totalElements: number;
    totalPages: number;
    size: number;
    number: number;
}

export interface RoomUser {
    id: number;
    username: string;
    userType: 'REGISTERED' | 'INVITED';
    joinedAt: string;
    leftAt: string | null;
}

export interface RoomUserPage {
    content: RoomUser[];
    totalElements: number;
    totalPages: number;
    size: number;
    number: number;
}

export interface RoomTrack {
    id: number;
    track: Track;
    user: RoomUser | null;
    playedAt: string | null;
    addedAt: string;
    state: string;
}
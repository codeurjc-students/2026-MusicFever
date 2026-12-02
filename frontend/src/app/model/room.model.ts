import { Playlist } from "./playlist.model";

export interface Room {
    id: number;
    defaultPlaylist: Playlist;
    hostName: string;
    code: string;
    role: RoomUserRole;
    numberOfParticipants: number;
}

export type RoomUserRole = 'HOST' | 'PARTICIPANT';
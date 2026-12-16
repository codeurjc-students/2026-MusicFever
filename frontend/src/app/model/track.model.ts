import { Album, AlbumPlayer } from "./album.model";

export interface Track {
    id: number;
    name: string;
    number: number;
    explicit: boolean;
    album: Album;
}

export interface TrackPage {
  content: Track[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export interface TrackPlayer {
  name: string;
  album: AlbumPlayer;
  duration: number;
  formatDuration: string;
  spotifyId: string | null;
}

export type ModerationTrack = Track & {
  blocked: boolean;
};

export interface ModTrackPage{
  content: ModerationTrack[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}
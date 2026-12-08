import { Track } from "./track.model";

export interface Playlist {
    id: number;
    name: string;
    description: string;
    creationDate: string;
    size: number;
    image: string;
    tracks: Track[];
}

export interface PlaylistPage {
content: Playlist[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}
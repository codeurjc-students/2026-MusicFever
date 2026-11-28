import { Track } from "./track.model";
import { Image } from "./image.model";

export interface Playlist {
    id: number;
    name: string;
    description: string;
    creationDate: string;
    size: number;
    image: Image;
    tracks: Track[];
}

export interface PlaylistPage {
content: Playlist[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}
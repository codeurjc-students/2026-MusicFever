import { Artist } from "./artist.model";

export interface Album{
    id: number;
    name: string;
    artists: Artist[];
    totalTracks: number;
    releaseDate: string;
    smallImage: string;
}

export interface AlbumPage {
  content: Album[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export interface AlbumDisplay {
  id: number;
  name: string;
  artists: Artist[];
  totalTracks: number;
  genre: string;
  bigImage: string;
  releaseDate: string;
}

export interface AlbumPlayer {
  bigImage: string;
  name: string;
  artists: Artist[];
}
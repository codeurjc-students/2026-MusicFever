import { Playlist } from "./playlist.model";

export interface Room{
    id: number,
    code: string,
    playlist: Playlist
}
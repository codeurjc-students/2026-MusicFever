export interface Artist{
    id: number;
    name: string;
    smallImage: string;
}

export interface ArtistDisplay{
    id: number;
    name: string;
    bigImage: string;
    genres: string[];
    listeners: number;
}
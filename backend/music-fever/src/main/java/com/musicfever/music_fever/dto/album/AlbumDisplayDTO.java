package com.musicfever.music_fever.dto.album;

import java.util.List;

import com.musicfever.music_fever.dto.artist.ArtistDTO;

public record AlbumDisplayDTO(Long id, String name, List<ArtistDTO> artists, 
    String releaseDate, Integer totalTracks, String genre, String bigImage) {}

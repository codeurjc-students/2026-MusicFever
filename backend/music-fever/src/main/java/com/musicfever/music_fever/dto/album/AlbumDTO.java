package com.musicfever.music_fever.dto.album;

import java.util.List;

import com.musicfever.music_fever.dto.artist.ArtistDTO;

public record AlbumDTO(Long id, String name, List<ArtistDTO> artists, 
    String releaseDate, Integer totalTracks, String smallImage, Boolean explicit
) {}

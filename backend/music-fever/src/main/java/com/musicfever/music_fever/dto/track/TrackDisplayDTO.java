package com.musicfever.music_fever.dto.track;

import com.musicfever.music_fever.dto.album.AlbumDisplayDTO;

public record TrackDisplayDTO(Long id, String name, AlbumDisplayDTO album, 
    String formatDuration, Integer duration, Boolean explicit, String spotifyId
) {}

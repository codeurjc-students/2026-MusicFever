package com.musicfever.music_fever.dto.track;

import com.musicfever.music_fever.dto.album.AlbumDTO;

public record AdminTrackDTO(Long id, String name, Integer number, AlbumDTO album, 
    Integer duration, String formatDuration, Boolean explicit, boolean blocked) {}

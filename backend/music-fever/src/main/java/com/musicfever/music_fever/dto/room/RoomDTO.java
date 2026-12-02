package com.musicfever.music_fever.dto.room;

import com.musicfever.music_fever.dto.playlist.PlaylistDTO;

public record RoomDTO(Long id, PlaylistDTO defaultPlaylist, String code) {
    
}

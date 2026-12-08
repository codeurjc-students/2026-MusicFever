package com.musicfever.music_fever.dto.room;

import java.time.LocalDate;

import com.musicfever.music_fever.dto.playlist.PlaylistDTO;
import com.musicfever.music_fever.enums.RoomUserRole;

public record RoomDTO(Long id, PlaylistDTO defaultPlaylist, String hostName,
    String code, RoomUserRole role, int numberOfParticipants, LocalDate createdAt) {}

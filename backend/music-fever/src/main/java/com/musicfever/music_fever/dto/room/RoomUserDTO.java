package com.musicfever.music_fever.dto.room;

import java.time.LocalDateTime;

import com.musicfever.music_fever.enums.RoomUserRole;
import com.musicfever.music_fever.enums.RoomUserType;

public record RoomUserDTO(
    Long id,
    String username,
    RoomUserType userType,
    RoomUserRole role,
    LocalDateTime joinedAt,
    LocalDateTime leftAt,
    boolean connected
) {}
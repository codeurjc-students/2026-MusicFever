package com.musicfever.music_fever.dto.room;

import java.time.LocalDateTime;

import com.musicfever.music_fever.dto.track.TrackDTO;
import com.musicfever.music_fever.enums.RoomTrackState;

public record RoomTrackDTO(
    Long id,
    TrackDTO track,
    RoomUserDTO user,
    LocalDateTime addedAt,
    LocalDateTime playedAt,
    RoomTrackState state
) {}

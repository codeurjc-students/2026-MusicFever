package com.musicfever.music_fever.dto.playlist;

import java.time.LocalDate;
import java.util.List;

import com.musicfever.music_fever.dto.track.TrackDTO;

public record PlaylistDTO(Long id, String name, String description, 
    LocalDate creationDate, int size, String image, List<TrackDTO> tracks) {}

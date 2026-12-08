package com.musicfever.music_fever.dto.user;

import java.time.LocalDate;

import com.musicfever.music_fever.enums.MusicProvider;

public record UserDTO(String username, String email, LocalDate accountCreatedDate, 
    MusicProvider musicProvider, String profilePicture){}

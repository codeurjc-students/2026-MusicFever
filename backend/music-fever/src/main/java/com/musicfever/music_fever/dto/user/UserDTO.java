package com.musicfever.music_fever.dto.user;

import com.musicfever.music_fever.enums.MusicProvider;

public record UserDTO(String username, String email, String accountCreatedDate, 
    MusicProvider musicProvider, String profilePicture, boolean isAdmin){}

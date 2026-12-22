package com.musicfever.music_fever.dto.user;

import com.musicfever.music_fever.enums.UserStatus;
import com.musicfever.music_fever.enums.MusicProvider;

public record AdminUserDTO(long id, String username, String email, String profilePicture, String accountCreatedDate,
    String role, UserStatus status, MusicProvider musicProvider
) {}
package com.musicfever.music_fever.dto.inbox;

import com.musicfever.music_fever.enums.InboxMessageCategory;
import com.musicfever.music_fever.enums.InboxMessageStatus;

public record InboxMessageDTO(Long id, String username, String email, InboxMessageCategory category, String message,
    String createdAt, boolean read, InboxMessageStatus status
) {
    
}
package com.musicfever.music_fever.mapper.model;

import org.mapstruct.Mapper;

import com.musicfever.music_fever.dto.inbox.InboxMessageDTO;
import com.musicfever.music_fever.model.InboxMessage;

@Mapper(componentModel = "spring")
public interface InboxMapper {
    public InboxMessageDTO toDTO(InboxMessage faq);

    public InboxMessage toDomain(InboxMessageDTO dto);
}

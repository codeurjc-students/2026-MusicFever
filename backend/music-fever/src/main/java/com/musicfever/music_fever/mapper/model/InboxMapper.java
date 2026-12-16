package com.musicfever.music_fever.mapper.model;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import com.musicfever.music_fever.dto.inbox.InboxMessageDTO;
import com.musicfever.music_fever.model.InboxMessage;
import com.musicfever.music_fever.utils.FormatUtils;

@Mapper(componentModel = "spring", imports = {FormatUtils.class})
public interface InboxMapper {
    @Mapping(target = "createdAt", expression = "java(FormatUtils.formatDate(message.getCreatedAt()))")
    public InboxMessageDTO toDTO(InboxMessage message);

    public InboxMessage toDomain(InboxMessageDTO dto);
}

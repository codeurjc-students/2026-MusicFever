package com.musicfever.music_fever.mapper.model;

import org.mapstruct.InjectionStrategy;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import com.musicfever.music_fever.dto.room.RoomDTO;
import com.musicfever.music_fever.enums.RoomUserRole;
import com.musicfever.music_fever.model.Room;

@Mapper(componentModel = "spring", uses = PlaylistMapper.class, injectionStrategy = InjectionStrategy.CONSTRUCTOR)
public interface RoomMapper {
    @Mapping(target = "role", source = "role")
    @Mapping(target = "hostName", source = "hostName")
    @Mapping(target = "numberOfParticipants", source = "size")
    RoomDTO toDTO(Room room, RoomUserRole role, String hostName, int size);
}

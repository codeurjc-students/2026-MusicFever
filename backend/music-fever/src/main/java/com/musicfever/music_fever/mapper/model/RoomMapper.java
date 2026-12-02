package com.musicfever.music_fever.mapper.model;

import org.mapstruct.InjectionStrategy;
import org.mapstruct.Mapper;

import com.musicfever.music_fever.dto.room.RoomDTO;
import com.musicfever.music_fever.model.Room;

@Mapper(componentModel = "spring", uses = PlaylistMapper.class, injectionStrategy = InjectionStrategy.CONSTRUCTOR)
public interface RoomMapper {
    RoomDTO toDTO(Room room);
}

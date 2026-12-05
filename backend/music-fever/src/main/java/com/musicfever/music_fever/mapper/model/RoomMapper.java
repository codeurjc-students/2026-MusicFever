package com.musicfever.music_fever.mapper.model;

import java.util.List;

import org.mapstruct.InjectionStrategy;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import com.musicfever.music_fever.dto.room.RoomDTO;
import com.musicfever.music_fever.dto.room.RoomTrackDTO;
import com.musicfever.music_fever.dto.room.RoomUserDTO;
import com.musicfever.music_fever.enums.RoomUserRole;
import com.musicfever.music_fever.model.Room;
import com.musicfever.music_fever.model.RoomTrack;
import com.musicfever.music_fever.model.RoomUser;

@Mapper(componentModel = "spring", uses = PlaylistMapper.class, injectionStrategy = InjectionStrategy.CONSTRUCTOR)
public interface RoomMapper {
    @Mapping(target = "role", source = "role")
    @Mapping(target = "hostName", source = "hostName")
    @Mapping(target = "numberOfParticipants", source = "size")
    RoomDTO toDTO(Room room, RoomUserRole role, String hostName, int size);

    @Mapping(source = "type", target = "userType")
    RoomUserDTO userToDTO(RoomUser roomUser);

    List<RoomUserDTO> usersToDTOs(List<RoomUser> users);

    RoomTrackDTO trackToDTO(RoomTrack roomTrack);

    List<RoomTrackDTO> tracksToDTOs(List<RoomTrack> tracks);
}

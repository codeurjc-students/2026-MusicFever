package com.musicfever.music_fever.mapper.model;

import org.mapstruct.InjectionStrategy;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import com.musicfever.music_fever.dto.playlist.PlaylistDTO;
import com.musicfever.music_fever.model.Playlist;

@Mapper(componentModel = "spring", uses = TrackMapper.class, injectionStrategy = InjectionStrategy.CONSTRUCTOR)
public interface PlaylistMapper {
    PlaylistDTO toDTO(Playlist playlist);

    @Mapping(target = "user", ignore = true)
    Playlist toDomain(PlaylistDTO dto);
}

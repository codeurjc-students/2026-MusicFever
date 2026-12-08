package com.musicfever.music_fever.mapper.model;

import java.util.Collection;
import java.util.List;

import org.mapstruct.InjectionStrategy;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import com.musicfever.music_fever.dto.album.AlbumDTO;
import com.musicfever.music_fever.dto.album.AlbumDisplayDTO;
import com.musicfever.music_fever.model.Album;

@Mapper(componentModel = "spring", uses = ArtistMapper.class, injectionStrategy = InjectionStrategy.CONSTRUCTOR)
public interface AlbumMapper {
    @Mapping(target = "releaseDate", source = "formatReleaseDate")
    AlbumDTO toDTO(Album album);
    
    List<AlbumDTO> toDTOs(Collection<Album> albums);

    @Mapping(target = "spotifyId", ignore = true)
    @Mapping(target = "spotifyHref", ignore = true)
    @Mapping(target = "tracks", ignore = true)
    @Mapping(target = "ITunesId", ignore = true)
    @Mapping(target = "albumType", ignore = true)
    @Mapping(target = "bigImage", ignore = true)
    @Mapping(target = "genre", ignore = true)
    @Mapping(target = "loaded", ignore = true)
    @Mapping(target = "releaseDate", ignore = true)
    Album toDomain(AlbumDTO albumDTO);

    @Mapping(target = "releaseDate", source = "formatReleaseDate")
    AlbumDisplayDTO toDisplayDTO(Album album);
}

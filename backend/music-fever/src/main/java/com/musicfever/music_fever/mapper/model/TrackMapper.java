package com.musicfever.music_fever.mapper.model;

import java.util.Collection;
import java.util.List;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import com.musicfever.music_fever.dto.track.AdminTrackDTO;
import com.musicfever.music_fever.dto.track.TrackDTO;
import com.musicfever.music_fever.dto.track.TrackDisplayDTO;
import com.musicfever.music_fever.enums.TrackStatus;
import com.musicfever.music_fever.model.Track;
import com.musicfever.music_fever.utils.FormatUtils;

@Mapper(componentModel = "spring", imports = {FormatUtils.class, TrackStatus.class})
public interface TrackMapper {
    TrackDTO toDTO(Track track);

    List<TrackDTO> toDTOs(Collection<Track> tracks);

    @Mapping(target = "spotifyId", ignore = true)
    @Mapping(target = "spotifyHref", ignore = true)
    @Mapping(target = "ITunesId", ignore = true)
    @Mapping(target = "genre", ignore = true)
    @Mapping(target = "discNumber", ignore = true)
    @Mapping(target = "totalDiscCount", ignore = true)
    @Mapping(target = "album", ignore = true)
    @Mapping(target = "status", ignore = true)
    Track toDomain(TrackDTO trackDTO);

    TrackDisplayDTO toDisplayDTO(Track track);

    @Mapping(target = "blocked", expression = "java(track.getStatus() == TrackStatus.BLOCKED)")
    @Mapping(target = "formatDuration", expression = "java(FormatUtils.formatDuration(track.getDuration()))")
    AdminTrackDTO toAdminDisplayDTO(Track track);
}
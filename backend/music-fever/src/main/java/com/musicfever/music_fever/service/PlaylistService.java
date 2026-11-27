package com.musicfever.music_fever.service;

import java.time.LocalDate;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import com.musicfever.music_fever.dto.playlist.PlaylistDTO;
import com.musicfever.music_fever.exception.PlaylistNotFoundException;
import com.musicfever.music_fever.mapper.model.PlaylistMapper;
import com.musicfever.music_fever.model.Image;
import com.musicfever.music_fever.model.Playlist;
import com.musicfever.music_fever.model.UserEntity;
import com.musicfever.music_fever.repository.PlaylistRepository;

@Service 
public class PlaylistService {
    private final PlaylistRepository repository;
    private final PlaylistMapper mapper;
    private final TrackService trackService;

    public PlaylistService(PlaylistRepository playlistRepository, PlaylistMapper playlistMapper, TrackService trackService){
        this.repository = playlistRepository;
        this.mapper = playlistMapper;
        this.trackService = trackService;
    }

    public Page<PlaylistDTO> getUserPlaylists(UserEntity userEntity, Pageable pageable) {
        Page<Playlist> page = this.repository.findByUser_UsernameOrderByCreationDateDesc(userEntity.getUsername(), pageable);
        return page.map(mapper::toDTO);
    }

    public Page<PlaylistDTO> getGlobalPlaylists(Pageable pageable) {
        Page<Playlist> page = this.repository.findByUser_RolesContainingOrderByCreationDateDesc("ADMIN", pageable);
        return page.map(mapper::toDTO);
    }

    public void addPlaylist(UserEntity userEntity, PlaylistDTO dto) {
        Playlist playlist = new Playlist();
        Image image = new Image();

        image.setUrl(dto.image().getUrl());

        playlist.setName(dto.name());
        playlist.setDescription(dto.description());
        playlist.setCreationDate(LocalDate.now());
        playlist.setTracks(this.trackService.getTracksByDTOs(dto.tracks()));
        playlist.setImage(image);
        playlist.setUser(userEntity);

        this.repository.save(playlist);
    }

    public void modifyPlaylist(UserEntity userEntity, Long id, PlaylistDTO dto) {
        Optional<Playlist> op = this.repository.findByIdAndUser_Username(id, userEntity.getUsername());

        if (op.isEmpty()){
            throw new PlaylistNotFoundException();
        }

        Playlist playlist = op.get();

        if (!dto.image().getUrl().equals(playlist.getImage().getUrl())){
            Image image = new Image();
            image.setUrl(dto.image().getUrl());
            playlist.setImage(image);
        }

        playlist.setName(dto.name());
        playlist.setDescription(dto.description());
        playlist.setTracks(this.trackService.getTracksByDTOs(dto.tracks()));
        this.repository.save(playlist);
    }

    public void deletePlaylist(UserEntity userEntity, Long id) {
        Optional<Playlist> op = this.repository.findByIdAndUser_Username(id, userEntity.getUsername());

        if (op.isEmpty()){
            throw new PlaylistNotFoundException();
        }

        this.repository.delete(op.get());
    }

    public PlaylistDTO getPlaylist(UserEntity userEntity, Long id) {
        Optional<Playlist> op = this.repository.findByIdAndUser_Username(id, userEntity.getUsername());

        if (op.isEmpty()){
            throw new PlaylistNotFoundException();
        }

        return this.mapper.toDTO(op.get());
    }
}

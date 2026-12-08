package com.musicfever.music_fever.service;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import com.musicfever.music_fever.dto.playlist.PlaylistDTO;
import com.musicfever.music_fever.dto.track.TrackDisplayDTO;
import com.musicfever.music_fever.exception.PlaylistNotFoundException;
import com.musicfever.music_fever.mapper.model.PlaylistMapper;
import com.musicfever.music_fever.model.Image;
import com.musicfever.music_fever.model.Playlist;
import com.musicfever.music_fever.model.Track;
import com.musicfever.music_fever.model.UserEntity;
import com.musicfever.music_fever.repository.PlaylistRepository;

import jakarta.transaction.Transactional;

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

    public Page<PlaylistDTO> getUserPlaylists(UserEntity activeUser, Pageable pageable) {
        Page<Playlist> page = this.repository.findByUser_UsernameOrderByCreationDateDesc(activeUser.getUsername(), pageable);
        return page.map(mapper::toDTO);
    }

    public Page<PlaylistDTO> getGlobalPlaylists(Pageable pageable) {
        Page<Playlist> page = this.repository.findByUser_RolesContainingOrderByCreationDateDesc("ADMIN", pageable);
        return page.map(mapper::toDTO);
    }

    public void addPlaylist(UserEntity activeUser, PlaylistDTO dto) {
        Playlist playlist = new Playlist();
        Image image = new Image();

        image.setUrl(dto.image().getUrl());

        playlist.setName(dto.name());
        playlist.setDescription(dto.description());
        playlist.setCreationDate(LocalDate.now());
        playlist.setTracks(this.trackService.getTracksByDTOs(dto.tracks()));
        playlist.setImage(image);
        playlist.setUser(activeUser);

        this.repository.save(playlist);
    }

    public void modifyPlaylist(UserEntity activeUser, Long id, PlaylistDTO dto) {
        Optional<Playlist> op = this.repository.findByIdAndUser_Username(id, activeUser.getUsername());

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

    public void deletePlaylist(UserEntity activeUser, Long id) {
        Optional<Playlist> op = this.repository.findByIdAndUser_Username(id, activeUser.getUsername());

        if (op.isEmpty()){
            throw new PlaylistNotFoundException();
        }

        this.repository.delete(op.get());
    }

    private Playlist getUserPlaylist(UserEntity activeUser, Long id){
        Optional<Playlist> op = this.repository.findByIdAndUser_Username(id, activeUser.getUsername());

        if (op.isEmpty()){
            throw new PlaylistNotFoundException();
        }
        return op.get();
    }

    public PlaylistDTO getPlaylist(UserEntity activeUser, Long id) {
        Playlist playlist = this.getUserPlaylist(activeUser, id);
        return this.mapper.toDTO(playlist);
    }

    @Transactional 
    public TrackDisplayDTO playPlaylist(UserEntity activeUser, Long id) {
        Optional<Playlist> op = this.repository.findByIdAndUser_Username(id, activeUser.getUsername());

        if (op.isEmpty()){
            throw new PlaylistNotFoundException();
        }

        if (op.get().getSize() != 0){
            List<Track> tracklist = op.get().getTracks();
            Track firstTrack = tracklist.getFirst();
            activeUser.setUserQueue(tracklist);

            return this.trackService.getTrackDTOById(firstTrack.getId());
        }
        return null;
    }

    public void addSongToPlaylist(UserEntity activeUser, Long id, Long trackId) {
        Playlist playlist = this.getUserPlaylist(activeUser, id);
        Track track = this.trackService.getTrackById(trackId);
        playlist.addTrack(track);
        this.repository.save(playlist);
    }

    public Playlist getPlaylistIfAuthorized(Long id, String username) {
        Optional<Playlist> op = this.repository.findByIdAndOwnerOrAdmin(id, username);

        if (op.isEmpty()){
            throw new PlaylistNotFoundException();
        }
        return op.get();
    }
}
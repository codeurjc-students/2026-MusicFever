package com.musicfever.music_fever.controller;

import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.RequestBody;

import com.musicfever.music_fever.dto.playlist.PlaylistDTO;
import com.musicfever.music_fever.dto.track.TrackDisplayDTO;
import com.musicfever.music_fever.exception.UserNotFoundException;
import com.musicfever.music_fever.model.UserEntity;
import com.musicfever.music_fever.service.PlaylistService;
import com.musicfever.music_fever.service.UserService;

import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;

@RestController
@Tag(name = "Playlists", description = "Endpoints for managing playlists")
@RequestMapping("/api/v1/playlists")
public class PlaylistController {
    private final PlaylistService service;
    private final UserService userService;

    public PlaylistController(PlaylistService playlistService, UserService userService){
        this.service = playlistService;
        this.userService = userService;
    }

    @GetMapping("/me")
    public Page<PlaylistDTO> getUserPlaylist(Authentication auth, Pageable pageable) {
        String username = auth.getName();
        Optional<UserEntity> user = userService.findByUsername(username);

        if (user.isEmpty()) {
            throw new UserNotFoundException();
        }
        return this.service.getUserPlaylists(user.get(), pageable);
    }

    @PostMapping("/{id}/play")
    public TrackDisplayDTO playPlaylist(Authentication auth, @PathVariable Long id) {
        String username = auth.getName();
        Optional<UserEntity> user = userService.findByUsername(username);

        if (user.isEmpty()) {
            throw new UserNotFoundException();
        }

        return this.service.playPlaylist(user.get(), id);
    }

    @PostMapping("/{id}/add/{trackId}")
    public ResponseEntity<Void> addSongToPlaylist(Authentication auth, @PathVariable Long id, @PathVariable Long trackId) {
        String username = auth.getName();
        Optional<UserEntity> user = userService.findByUsername(username);

        if (user.isEmpty()) {
            throw new UserNotFoundException();
        }

        this.service.addSongToPlaylist(user.get(), id, trackId);
        
        return ResponseEntity.ok().build();
    }
    
    

    @GetMapping("/global")
    public Page<PlaylistDTO> getGlobalPlaylist(Pageable pageable) {
        return this.service.getGlobalPlaylists(pageable);
    }

    @GetMapping("/{id}")
    public PlaylistDTO getPlaylist(Authentication auth, @PathVariable Long id){
        String username = auth.getName();
        Optional<UserEntity> user = userService.findByUsername(username);

        if (user.isEmpty()) {
            throw new UserNotFoundException();
        }

        return this.service.getPlaylist(user.get(), id);
    }

    @PostMapping("")
    public ResponseEntity<Void> addPlaylist(Authentication auth, @RequestBody PlaylistDTO dto) {
        String username = auth.getName();
        Optional<UserEntity> user = userService.findByUsername(username);

        if (user.isEmpty()) {
            throw new UserNotFoundException();
        }
        
        this.service.addPlaylist(user.get(), dto);
        return ResponseEntity.status(HttpStatus.CREATED).build();
    }

    @PutMapping("/{id}")
    public ResponseEntity<Void> modifyPlaylist(Authentication auth, @PathVariable Long id, @RequestBody PlaylistDTO dto) {
        String username = auth.getName();
        Optional<UserEntity> user = userService.findByUsername(username);

        if (user.isEmpty()) {
            throw new UserNotFoundException();
        }
        
        this.service.modifyPlaylist(user.get(), id, dto);
        return ResponseEntity.ok().build();
    }
    
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletePlaylist(Authentication auth, @PathVariable Long id) {
        String username = auth.getName();
        Optional<UserEntity> user = userService.findByUsername(username);

        if (user.isEmpty()) {
            throw new UserNotFoundException();
        }
        
        this.service.deletePlaylist(user.get(), id);
        return ResponseEntity.ok().build();
    }
}
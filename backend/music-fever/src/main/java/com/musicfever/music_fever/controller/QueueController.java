package com.musicfever.music_fever.controller;

import com.musicfever.music_fever.dto.track.TrackDTO;
import com.musicfever.music_fever.dto.track.TrackDisplayDTO;
import com.musicfever.music_fever.model.UserEntity;
import com.musicfever.music_fever.service.QueueService;
import com.musicfever.music_fever.service.UserService;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Optional;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

@RestController
@Tag(name = "Queues", description = "Endpoints for managing all queue types of the application")
@RequestMapping("/api/v1/queues")
public class QueueController {
    private final QueueService service;
    private final UserService userService;

    public QueueController(QueueService queueService, UserService userService){
        this.service = queueService;
        this.userService = userService;
    }

    @GetMapping("")
    public ResponseEntity<List<TrackDTO>> getUserQueue(Authentication auth){
        String username = auth.getName();
        Optional<UserEntity> user = userService.findByUsername(username);

        if (user.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(this.service.getActiveUserQueue(user.get()));
    }

    @PostMapping("/play")
    public ResponseEntity<TrackDisplayDTO> playTrack(Authentication auth, @RequestBody Long id) {
        Optional<UserEntity> user = userService.findByUsername(auth.getName());

        if (user.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        TrackDisplayDTO track = this.service.playTrack(user.get(), id);

        if (track == null) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(track);
    }

    @PostMapping("/next")
    public ResponseEntity<TrackDisplayDTO> getNextTrack(Authentication auth){
        String username = auth.getName();
        Optional<UserEntity> user = userService.findByUsername(username);

        if (user.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        TrackDisplayDTO track = this.service.getNextSongForUser(user.get());

        if (track == null) {
            return ResponseEntity.noContent().build();
        }

        return ResponseEntity.ok(track);
    }

    @GetMapping("/has-previous")
    public ResponseEntity<Boolean> hasPrevious(Authentication auth) {
        Optional<UserEntity> user = userService.findByUsername(auth.getName());

        if (user.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(service.hasPrevious(user.get()));
    }

    @PostMapping("/previous")
    public ResponseEntity<TrackDisplayDTO> getPreviousTrack(Authentication auth){
        String username = auth.getName();
        Optional<UserEntity> user = userService.findByUsername(username);

        if (user.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        TrackDisplayDTO track = this.service.getPreviousSongForUser(user.get());

        if (track == null) {
            return ResponseEntity.noContent().build();
        }

        return ResponseEntity.ok(track);
    }

    @PostMapping("/add")
    public ResponseEntity<Void> addTrackToQueue(Authentication auth, @RequestBody Long id) {
        String username = auth.getName();
        Optional<UserEntity> user = userService.findByUsername(username);

        if (user.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        boolean saved = this.service.addTrackToUserQueue(user.get(), id);

        if (!saved) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok().build();
    }

    @PostMapping("/add-first")
    public ResponseEntity<Void> addNextTrackToQueue(Authentication auth, @RequestBody Long id) {
        String username = auth.getName();
        Optional<UserEntity> user = userService.findByUsername(username);

        if (user.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        boolean saved = this.service.addNextTrackToQueue(user.get(), id);

        if (!saved) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok().build();
    }

    @GetMapping("/playing")
    public ResponseEntity<TrackDisplayDTO> getTrackPlaying(Authentication auth) {
        String username = auth.getName();
        Optional<UserEntity> user = userService.findByUsername(username);

        if (user.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        TrackDisplayDTO track = this.service.getTrackPlaying(user.get());

        if (track == null) {
            return ResponseEntity.noContent().build();
        }

        return ResponseEntity.ok(track);
    }

    @DeleteMapping("")
    public ResponseEntity<Void> deleteQueue(Authentication auth){
        String username = auth.getName();
        Optional<UserEntity> user = userService.findByUsername(username);

        if (user.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        this.service.emptyUserQueue(user.get());
        return ResponseEntity.noContent().build();
    }
}

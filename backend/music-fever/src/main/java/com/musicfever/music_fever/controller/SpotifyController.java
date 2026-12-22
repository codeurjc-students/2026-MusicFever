package com.musicfever.music_fever.controller;

import java.net.URI;
import java.security.Principal;
import java.util.Map;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.*;

import com.musicfever.music_fever.dto.api.spotify.SpotifyPlaybackRequest;
import com.musicfever.music_fever.enums.SpotifyConnectionStatus;
import com.musicfever.music_fever.exception.UserNotFoundException;
import com.musicfever.music_fever.model.UserEntity;
import com.musicfever.music_fever.repository.UserRepository;
import com.musicfever.music_fever.service.api.SpotifyPlaybackService;
import com.musicfever.music_fever.service.api.UserTokenService;

import io.swagger.v3.oas.annotations.tags.Tag;

@RestController
@Tag(name = "Spotify", description = "Endpoints for managing Spotify account connections and music playback")
@RequestMapping("/api/v1/spotify")
public class SpotifyController {
    private final UserTokenService userTokenService;
    private final UserRepository userRepository;
    private final SpotifyPlaybackService spotifyPlaybackService;

    @Value("${musicfever.frontend.url:http://localhost:4200}")
    private String frontendUrl = "http://localhost:4200";

    public SpotifyController(UserTokenService userTokenService, UserRepository userRepository, SpotifyPlaybackService spotifyPlaybackService) {
        this.userTokenService = userTokenService;
        this.userRepository = userRepository;
        this.spotifyPlaybackService = spotifyPlaybackService;
    }

    @PostMapping("/connect")
    public ResponseEntity<Map<String, String>> connectSpotify(Principal principal) {
        UserEntity user = userRepository.findByUsername(principal.getName())
            .orElseThrow(() -> new IllegalStateException("User not found"));

        String authorizationUrl = userTokenService.buildUserAuthorizationUrl(user.getId());

        return ResponseEntity.ok()
            .cacheControl(CacheControl.noStore())
            .body(Map.of("authorizationUrl", authorizationUrl));
    }

    @GetMapping("/callback")
    public ResponseEntity<Void> spotifyCallback(Principal principal, @RequestParam(required = false) String code,
            @RequestParam(required = false) String state, @RequestParam(required = false) String error) {

        if (error != null || code == null || state == null) {
            return ResponseEntity.badRequest()
                .cacheControl(CacheControl.noStore())
                .header("Referrer-Policy", "no-referrer")
                .build();
        }

        UserEntity user = userRepository.findByUsername(principal.getName())
            .orElseThrow(() -> new IllegalStateException("User not found"));

        userTokenService.connectSpotify(user, code, state);

        return ResponseEntity.status(HttpStatus.SEE_OTHER)
            .location(URI.create(frontendUrl + "/profile"))
            .cacheControl(CacheControl.noStore())
            .header("Referrer-Policy", "no-referrer")
            .build();
    }

    @GetMapping("/status")
    public ResponseEntity<SpotifyConnectionStatus> getConnectionStatus(Principal principal) {
        UserEntity user = userRepository.findByUsername(principal.getName())
            .orElseThrow(() -> new IllegalStateException("User not found"));

        return ResponseEntity.ok()
            .cacheControl(CacheControl.noStore())
            .body(userTokenService.getConnectionStatus(user.getId()));
    }

    @DeleteMapping("/disconnect")
    public ResponseEntity<Void> disconnectSpotify(Principal principal) {
        UserEntity user = userRepository.findByUsername(principal.getName())
            .orElseThrow(() -> new UserNotFoundException());

        userTokenService.disconnectSpotify(user.getId());

        return ResponseEntity.noContent().build();
    }

    @PostMapping("/token")
    public ResponseEntity<Map<String, String>> getAccessToken(Principal principal) {
        UserEntity user = userRepository.findByUsername(principal.getName())
            .orElseThrow(() -> new UserNotFoundException());

        String accessToken = userTokenService.getUserAccessToken(user.getId());

        return ResponseEntity.ok()
            .cacheControl(CacheControl.noStore())
            .body(Map.of("accessToken", accessToken));
    }

    @PostMapping("/play")
    public ResponseEntity<Void> playTrack(Principal principal, @RequestBody SpotifyPlaybackRequest request) {
        if (request.spotifyId() == null ||
            !request.spotifyId().matches("[a-zA-Z0-9]{22}") ||
            request.deviceId() == null ||
            request.deviceId().isBlank()) {
                
            return ResponseEntity.badRequest().build();
        }

        UserEntity user = userRepository.findByUsername(principal.getName())
            .orElseThrow(UserNotFoundException::new);

        spotifyPlaybackService.playTrack(
            user.getId(),
            request.spotifyId(),
            request.deviceId()
        );

        return ResponseEntity.noContent().build();
    }
}
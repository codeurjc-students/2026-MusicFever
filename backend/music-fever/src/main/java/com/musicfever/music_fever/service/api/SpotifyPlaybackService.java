package com.musicfever.music_fever.service.api;

import java.net.URI;
import java.util.List;
import java.util.Map;

import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;

import com.musicfever.music_fever.exception.SpotifyUnavailableException;

@Service
public class SpotifyPlaybackService {

    private final RestTemplate restTemplate;
    private final UserTokenService userTokenService;

    private static final String PLAY_URL = "https://api.spotify.com/v1/me/player/play";

    public SpotifyPlaybackService(RestTemplate restTemplate, UserTokenService userTokenService) {
        this.restTemplate = restTemplate;
        this.userTokenService = userTokenService;
    }

    public void playTrack(long userId, String spotifyId, String deviceId) {
        if (spotifyId == null || !spotifyId.matches("[a-zA-Z0-9]{22}")) {
            throw new IllegalArgumentException("Invalid Spotify track ID");
        }

        if (deviceId == null || deviceId.isBlank()) {
            throw new IllegalArgumentException("Invalid Spotify device ID");
        }

        String accessToken = userTokenService.getUserAccessToken(userId);

        URI uri = UriComponentsBuilder.fromUriString(PLAY_URL)
            .queryParam("device_id", "{deviceId}")
            .encode()
            .buildAndExpand(deviceId)
            .toUri();

        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(accessToken);
        headers.setContentType(MediaType.APPLICATION_JSON);

        Map<String, Object> body = Map.of(
            "uris", List.of("spotify:track:" + spotifyId),
            "position_ms", 0
        );

        HttpEntity<Map<String, Object>> entity =
            new HttpEntity<>(body, headers);

        try {
            restTemplate.exchange(uri, HttpMethod.PUT, entity, Void.class);
        } catch (RestClientException e) {
            throw new SpotifyUnavailableException();
        }
    }
}
package com.musicfever.music_fever.unit.api;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import java.net.URI;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

import com.musicfever.music_fever.exception.SpotifyNotConnectedException;
import com.musicfever.music_fever.exception.SpotifyReconnectionRequiredException;
import com.musicfever.music_fever.exception.SpotifyUnavailableException;
import com.musicfever.music_fever.service.api.SpotifyPlaybackService;
import com.musicfever.music_fever.service.api.UserTokenService;

@ActiveProfiles("unit")
@ExtendWith(MockitoExtension.class)
public class SpotifyPlaybackServiceTest {

    @Mock
    private RestTemplate restTemplate;

    @Mock
    private UserTokenService userTokenService;

    @InjectMocks
    private SpotifyPlaybackService spotifyPlaybackService;

    private static final long USER_ID = 1L;
    private static final String SPOTIFY_ID = "0123456789ABCDEFGHIJKL";
    private static final String DEVICE_ID = "test-device-id";
    private static final String ACCESS_TOKEN = "test-access-token";

    private static final String PLAY_URL = "https://api.spotify.com/v1/me/player/play";
    private static final URI PLAY_URI = URI.create(PLAY_URL + "?device_id=" + DEVICE_ID);

    @Test
    @DisplayName("Play a Spotify track successfully")
    void playTrack_givenValidTrackAndDevice() {
        // Given
        when(userTokenService.getUserAccessToken(USER_ID)).thenReturn(ACCESS_TOKEN);
        when(restTemplate.exchange(eq(PLAY_URI), eq(HttpMethod.PUT), any(HttpEntity.class), eq(Void.class))).thenReturn(ResponseEntity.noContent().build());

        // When
        spotifyPlaybackService.playTrack(USER_ID, SPOTIFY_ID, DEVICE_ID);

        // Then
        verify(userTokenService).getUserAccessToken(USER_ID);
        verify(restTemplate).exchange(eq(PLAY_URI), eq(HttpMethod.PUT), any(HttpEntity.class), eq(Void.class));
    }

    @Test
    @DisplayName("Send the correct Spotify playback request")
    void playTrack_verifyRequest() {
        // Given
        when(userTokenService.getUserAccessToken(USER_ID)).thenReturn(ACCESS_TOKEN);
        when(restTemplate.exchange(eq(PLAY_URI), eq(HttpMethod.PUT), any(HttpEntity.class), eq(Void.class))).thenReturn(ResponseEntity.noContent().build());

        Map<String, Object> expectedBody = Map.of("uris", List.of("spotify:track:" + SPOTIFY_ID), "position_ms", 0);

        // When
        spotifyPlaybackService.playTrack(USER_ID, SPOTIFY_ID, DEVICE_ID);

        // Then
        verify(restTemplate).exchange(eq(PLAY_URI), eq(HttpMethod.PUT), argThat(entity -> {
            HttpHeaders headers = entity.getHeaders();

            return MediaType.APPLICATION_JSON.equals(headers.getContentType()) && ("Bearer " + ACCESS_TOKEN).equals(headers.getFirst(HttpHeaders.AUTHORIZATION)) && expectedBody.equals(entity.getBody());
        }), eq(Void.class));
    }

    @Test
    @DisplayName("Reject a null Spotify track ID")
    void playTrack_givenNullSpotifyId() {
        // When & Then
        assertThrows(IllegalArgumentException.class, () -> spotifyPlaybackService.playTrack(USER_ID, null, DEVICE_ID));

        verifyNoInteractions(userTokenService, restTemplate);
    }

    @Test
    @DisplayName("Reject a blank Spotify track ID")
    void playTrack_givenBlankSpotifyId() {
        // When & Then
        assertThrows(IllegalArgumentException.class, () -> spotifyPlaybackService.playTrack(USER_ID, "", DEVICE_ID));

        verifyNoInteractions(userTokenService, restTemplate);
    }

    @Test
    @DisplayName("Reject a Spotify track ID with an invalid length")
    void playTrack_givenInvalidSpotifyIdLength() {
        // When & Then
        assertThrows(IllegalArgumentException.class, () -> spotifyPlaybackService.playTrack(USER_ID, "invalidId", DEVICE_ID));

        verifyNoInteractions(userTokenService, restTemplate);
    }

    @Test
    @DisplayName("Reject a Spotify track ID containing invalid characters")
    void playTrack_givenInvalidSpotifyIdCharacters() {
        // Given
        String invalidSpotifyId = "0123456789ABCDEFGHIJK!";

        // When & Then
        assertThrows(IllegalArgumentException.class, () -> spotifyPlaybackService.playTrack(USER_ID, invalidSpotifyId, DEVICE_ID));

        verifyNoInteractions(userTokenService, restTemplate);
    }

    @Test
    @DisplayName("Reject a null Spotify device ID")
    void playTrack_givenNullDeviceId() {
        // When & Then
        assertThrows(IllegalArgumentException.class, () -> spotifyPlaybackService.playTrack(USER_ID, SPOTIFY_ID, null));

        verifyNoInteractions(userTokenService, restTemplate);
    }

    @Test
    @DisplayName("Reject a blank Spotify device ID")
    void playTrack_givenBlankDeviceId() {
        // When & Then
        assertThrows(IllegalArgumentException.class, () -> spotifyPlaybackService.playTrack(USER_ID, SPOTIFY_ID, " "));

        verifyNoInteractions(userTokenService, restTemplate);
    }

    @Test
    @DisplayName("Encode special characters in the Spotify device ID")
    void playTrack_givenDeviceIdWithSpecialCharacters() {
        // Given
        String deviceId = "device+test&id";
        URI expectedUri = URI.create(PLAY_URL + "?device_id=device%2Btest%26id");

        when(userTokenService.getUserAccessToken(USER_ID)).thenReturn(ACCESS_TOKEN);
        when(restTemplate.exchange(eq(expectedUri), eq(HttpMethod.PUT), any(HttpEntity.class), eq(Void.class))).thenReturn(ResponseEntity.noContent().build());

        // When
        spotifyPlaybackService.playTrack(USER_ID, SPOTIFY_ID, deviceId);

        // Then
        verify(restTemplate).exchange(eq(expectedUri), eq(HttpMethod.PUT), any(HttpEntity.class), eq(Void.class));
    }

    @Test
    @DisplayName("Reject playback when Spotify is not connected")
    void playTrack_givenDisconnectedUser() {
        // Given
        when(userTokenService.getUserAccessToken(USER_ID)).thenThrow(new SpotifyNotConnectedException());

        // When & Then
        assertThrows(SpotifyNotConnectedException.class, () -> spotifyPlaybackService.playTrack(USER_ID, SPOTIFY_ID, DEVICE_ID));

        verifyNoInteractions(restTemplate);
    }

    @Test
    @DisplayName("Reject playback when Spotify reconnection is required")
    void playTrack_givenReconnectionRequired() {
        // Given
        when(userTokenService.getUserAccessToken(USER_ID)).thenThrow(new SpotifyReconnectionRequiredException());

        // When & Then
        assertThrows(SpotifyReconnectionRequiredException.class, () -> spotifyPlaybackService.playTrack(USER_ID, SPOTIFY_ID, DEVICE_ID));

        verifyNoInteractions(restTemplate);
    }

    @Test
    @DisplayName("Handle Spotify playback communication errors")
    void playTrack_givenSpotifyUnavailable() {
        // Given
        when(userTokenService.getUserAccessToken(USER_ID)).thenReturn(ACCESS_TOKEN);
        when(restTemplate.exchange(eq(PLAY_URI), eq(HttpMethod.PUT), any(HttpEntity.class), eq(Void.class))).thenThrow(new RestClientException("Spotify unavailable"));

        // When & Then
        assertThrows(SpotifyUnavailableException.class, () -> spotifyPlaybackService.playTrack(USER_ID, SPOTIFY_ID, DEVICE_ID));

        verify(userTokenService).getUserAccessToken(USER_ID);
        verify(restTemplate).exchange(eq(PLAY_URI), eq(HttpMethod.PUT), any(HttpEntity.class), eq(Void.class));
    }
}
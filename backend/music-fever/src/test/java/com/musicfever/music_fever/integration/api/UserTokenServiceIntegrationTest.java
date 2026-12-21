package com.musicfever.music_fever.integration.api;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestConstructor;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

import com.musicfever.music_fever.config.PostgresTestBase;
import com.musicfever.music_fever.dto.api.spotify.SpotifyUserDTO;
import com.musicfever.music_fever.dto.api.spotify.TokenResponse;
import com.musicfever.music_fever.enums.MusicProvider;
import com.musicfever.music_fever.enums.SpotifyConnectionStatus;
import com.musicfever.music_fever.exception.SpotifyNotConnectedException;
import com.musicfever.music_fever.exception.SpotifyReconnectionRequiredException;
import com.musicfever.music_fever.exception.SpotifyUnavailableException;
import com.musicfever.music_fever.model.SpotifyConnection;
import com.musicfever.music_fever.model.UserEntity;
import com.musicfever.music_fever.repository.SpotifyConnectionRepository;
import com.musicfever.music_fever.repository.UserRepository;
import com.musicfever.music_fever.security.SpotifyOAuthStateService;
import com.musicfever.music_fever.security.TokenEncryptionService;
import com.musicfever.music_fever.service.api.UserTokenService;

@ActiveProfiles("test")
@SpringBootTest(properties = {
    "spotify.token-encryption-key=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
    "spotify.client-id=test-client-id",
    "spotify.client-secret=test-client-secret",
    "spotify.redirect-uri=https://127.0.0.1:8443/api/v1/spotify/callback"
})
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
@TestConstructor(autowireMode = TestConstructor.AutowireMode.ALL)
public class UserTokenServiceIntegrationTest extends PostgresTestBase {

    // Services and repositories
    private final UserTokenService service;
    private final UserRepository userRepository;
    private final SpotifyConnectionRepository spotifyConnectionRepository;
    private final TokenEncryptionService tokenEncryptionService;
    private final SpotifyOAuthStateService stateService;

    @MockitoBean
    private RestTemplate restTemplate;

    // Test Objects
    private static final String TOKEN_URL = "https://accounts.spotify.com/api/token";
    private static final String PROFILE_URL = "https://api.spotify.com/v1/me";

    private static final String ACCESS_TOKEN = "test-access-token";
    private static final String REFRESH_TOKEN = "test-refresh-token";
    private static final String SPOTIFY_ACCOUNT_ID = "test-spotify-account";
    private static final String CODE = "test-authorization-code";

    UserEntity userTest;
    long userId;

    public UserTokenServiceIntegrationTest(UserTokenService service, UserRepository userRepository, SpotifyConnectionRepository spotifyConnectionRepository, TokenEncryptionService tokenEncryptionService, SpotifyOAuthStateService stateService) {
        this.service = service;
        this.userRepository = userRepository;
        this.spotifyConnectionRepository = spotifyConnectionRepository;
        this.tokenEncryptionService = tokenEncryptionService;
        this.stateService = stateService;
    }

    @BeforeEach
    void setup() {
        // Given
        String username = "Spotify" + UUID.randomUUID().toString().substring(0, 8);

        userTest = new UserEntity(username, "password", username + "@gmail.com");
        userTest.setMusicProvider(MusicProvider.NONE);

        userTest = userRepository.saveAndFlush(userTest);
        userId = userTest.getId();
    }

    @AfterEach
    void cleanup() {
        if (userTest != null) {
            stateService.invalidateState(userId);
            spotifyConnectionRepository.findByUser_Id(userId).ifPresent(spotifyConnectionRepository::delete);
            userRepository.deleteById(userId);
        }
    }

    private TokenResponse createTokenResponse(String accessToken, String refreshToken, int expiresIn) {
        TokenResponse response = new TokenResponse();

        response.setAccessToken(accessToken);
        response.setRefreshToken(refreshToken);
        response.setTokenType("Bearer");
        response.setExpiresIn(expiresIn);

        return response;
    }

    private SpotifyConnection createConnection() {
        String encryptedRefreshToken = tokenEncryptionService.encrypt(REFRESH_TOKEN, userId);

        SpotifyConnection connection = new SpotifyConnection(userTest, SPOTIFY_ACCOUNT_ID, encryptedRefreshToken);

        userTest.setMusicProvider(MusicProvider.SPOTIFY);
        userRepository.saveAndFlush(userTest);

        return spotifyConnectionRepository.saveAndFlush(connection);
    }

    private void mockTokenRequest(TokenResponse response) {
        when(restTemplate.exchange(eq(TOKEN_URL), eq(HttpMethod.POST), any(HttpEntity.class), eq(TokenResponse.class))).thenReturn(ResponseEntity.ok(response));
    }

    private void mockProfileRequest(String accountId) {
        SpotifyUserDTO spotifyUser = mock(SpotifyUserDTO.class);

        when(spotifyUser.getAccountId()).thenReturn(accountId);
        when(restTemplate.exchange(eq(PROFILE_URL), eq(HttpMethod.GET), any(HttpEntity.class), eq(SpotifyUserDTO.class))).thenReturn(ResponseEntity.ok(spotifyUser));
    }

    @Test
    @DisplayName("Connect a Spotify account and persist its encrypted refresh token")
    void connectSpotifyTest() {
        // Given
        String state = stateService.generateState(userId);
        TokenResponse response = createTokenResponse(ACCESS_TOKEN, REFRESH_TOKEN, 3600);

        mockTokenRequest(response);
        mockProfileRequest(SPOTIFY_ACCOUNT_ID);

        // When
        service.connectSpotify(userTest, CODE, state);

        // Then
        SpotifyConnection connection = spotifyConnectionRepository.findByUser_Id(userId).orElseThrow();
        UserEntity updatedUser = userRepository.findById(userId).orElseThrow();

        assertEquals(SPOTIFY_ACCOUNT_ID, connection.getSpotifyAccountId());
        assertNotNull(connection.getConnectedAt());
        assertNotNull(connection.getEncryptedRefreshToken());
        assertNotEquals(REFRESH_TOKEN, connection.getEncryptedRefreshToken());
        assertEquals(REFRESH_TOKEN, tokenEncryptionService.decrypt(connection.getEncryptedRefreshToken(), userId));

        assertFalse(connection.requiresReconnection());
        assertEquals(MusicProvider.SPOTIFY, updatedUser.getMusicProvider());
        assertEquals(SpotifyConnectionStatus.CONNECTED, service.getConnectionStatus(userId));

        assertFalse(stateService.validateState(userId, state));
    }

    @Test
    @DisplayName("Update an existing Spotify connection without creating a duplicate")
    void connectSpotify_givenExistingConnection() {
        // Given
        SpotifyConnection original = createConnection();

        String state = stateService.generateState(userId);
        String newRefreshToken = "new-refresh-token";
        String newAccountId = "new-spotify-account";

        TokenResponse response = createTokenResponse(ACCESS_TOKEN, newRefreshToken, 3600);

        mockTokenRequest(response);
        mockProfileRequest(newAccountId);

        // When
        service.connectSpotify(userTest, CODE, state);

        // Then
        SpotifyConnection updated = spotifyConnectionRepository.findByUser_Id(userId).orElseThrow();

        assertEquals(original.getId(), updated.getId());
        assertEquals(newAccountId, updated.getSpotifyAccountId());
        assertEquals(newRefreshToken, tokenEncryptionService.decrypt(updated.getEncryptedRefreshToken(), userId));

        assertNotEquals(original.getEncryptedRefreshToken(), updated.getEncryptedRefreshToken());
        assertEquals(SpotifyConnectionStatus.CONNECTED, service.getConnectionStatus(userId));
    }

    @Test
    @DisplayName("Restore an invalidated Spotify connection")
    void connectSpotify_givenReconnectionRequired() {
        // Given
        SpotifyConnection connection = createConnection();

        connection.invalidateAuthorization();
        spotifyConnectionRepository.saveAndFlush(connection);

        userTest.setMusicProvider(MusicProvider.NONE);
        userRepository.saveAndFlush(userTest);

        assertEquals(SpotifyConnectionStatus.RECONNECT_REQUIRED, service.getConnectionStatus(userId));

        String state = stateService.generateState(userId);

        mockTokenRequest(createTokenResponse(ACCESS_TOKEN, REFRESH_TOKEN, 3600));
        mockProfileRequest(SPOTIFY_ACCOUNT_ID);

        // When
        service.connectSpotify(userTest, CODE, state);

        // Then
        SpotifyConnection updated = spotifyConnectionRepository.findByUser_Id(userId).orElseThrow();
        UserEntity updatedUser = userRepository.findById(userId).orElseThrow();

        assertEquals(connection.getId(), updated.getId());
        assertFalse(updated.requiresReconnection());
        assertEquals(MusicProvider.SPOTIFY, updatedUser.getMusicProvider());
        assertEquals(SpotifyConnectionStatus.CONNECTED, service.getConnectionStatus(userId));
    }

    @Test
    @DisplayName("Reject an invalid OAuth state without persisting a connection")
    void connectSpotify_givenInvalidState() {
        // Given
        stateService.generateState(userId);

        // When / Then
        assertThrows(IllegalArgumentException.class, () -> service.connectSpotify(userTest, CODE, "invalid-state"));

        UserEntity updatedUser = userRepository.findById(userId).orElseThrow();

        assertFalse(spotifyConnectionRepository.existsByUser_Id(userId));
        assertEquals(MusicProvider.NONE, updatedUser.getMusicProvider());
        assertEquals(SpotifyConnectionStatus.DISCONNECTED, service.getConnectionStatus(userId));

        verifyNoInteractions(restTemplate);
    }

    @Test
    @DisplayName("Refresh a Spotify access token using the encrypted token stored in PostgreSQL")
    void getUserAccessTokenTest() {
        // Given
        SpotifyConnection connection = createConnection();

        mockTokenRequest(createTokenResponse(ACCESS_TOKEN, null, 3600));

        // When
        String result = service.getUserAccessToken(userId);

        // Then
        SpotifyConnection stored = spotifyConnectionRepository.findByUser_Id(userId).orElseThrow();

        assertEquals(ACCESS_TOKEN, result);
        assertEquals(connection.getEncryptedRefreshToken(), stored.getEncryptedRefreshToken());
        assertEquals(REFRESH_TOKEN, tokenEncryptionService.decrypt(stored.getEncryptedRefreshToken(), userId));

        assertEquals(SpotifyConnectionStatus.CONNECTED, service.getConnectionStatus(userId));

        verify(restTemplate).exchange(eq(TOKEN_URL), eq(HttpMethod.POST), any(HttpEntity.class), eq(TokenResponse.class));
    }

    @Test
    @DisplayName("Persist a rotated refresh token using real encryption")
    void getUserAccessToken_givenNewRefreshToken() {
        // Given
        SpotifyConnection connection = createConnection();

        String newRefreshToken = "rotated-refresh-token";

        mockTokenRequest(createTokenResponse(ACCESS_TOKEN, newRefreshToken, 3600));

        // When
        String result = service.getUserAccessToken(userId);

        // Then
        SpotifyConnection updated = spotifyConnectionRepository.findByUser_Id(userId).orElseThrow();

        assertEquals(ACCESS_TOKEN, result);
        assertEquals(connection.getId(), updated.getId());

        assertNotEquals(newRefreshToken, updated.getEncryptedRefreshToken());
        assertNotEquals(connection.getEncryptedRefreshToken(), updated.getEncryptedRefreshToken());

        assertEquals(newRefreshToken, tokenEncryptionService.decrypt(updated.getEncryptedRefreshToken(), userId));
    }

    @Test
    @DisplayName("Reuse cached access tokens without requesting another Spotify token")
    void getUserAccessToken_givenCachedToken() {
        // Given
        createConnection();

        mockTokenRequest(createTokenResponse(ACCESS_TOKEN, null, 3600));

        // When
        String firstToken = service.getUserAccessToken(userId);
        String secondToken = service.getUserAccessToken(userId);

        // Then
        assertEquals(ACCESS_TOKEN, firstToken);
        assertEquals(firstToken, secondToken);

        verify(restTemplate, times(1)).exchange(eq(TOKEN_URL), eq(HttpMethod.POST), any(HttpEntity.class), eq(TokenResponse.class));
    }

    @Test
    @DisplayName("Persist authorization invalidation when Spotify rejects the refresh token")
    void getUserAccessToken_givenInvalidGrant() {
        // Given
        createConnection();

        HttpClientErrorException exception = mock(HttpClientErrorException.class);

        when(exception.getStatusCode()).thenReturn(HttpStatus.BAD_REQUEST);
        when(exception.getResponseBodyAs(Map.class)).thenReturn(Map.of("error", "invalid_grant"));

        when(restTemplate.exchange(eq(TOKEN_URL), eq(HttpMethod.POST), any(HttpEntity.class), eq(TokenResponse.class))).thenThrow(exception);

        // When / Then
        assertThrows(SpotifyReconnectionRequiredException.class, () -> service.getUserAccessToken(userId));

        SpotifyConnection updated = spotifyConnectionRepository.findByUser_Id(userId).orElseThrow();
        UserEntity updatedUser = userRepository.findById(userId).orElseThrow();

        assertNull(updated.getEncryptedRefreshToken());
        assertTrue(updated.requiresReconnection());
        assertEquals(MusicProvider.NONE, updatedUser.getMusicProvider());
        assertEquals(SpotifyConnectionStatus.RECONNECT_REQUIRED, service.getConnectionStatus(userId));
    }

    @Test
    @DisplayName("Preserve the stored Spotify authorization when Spotify is unavailable")
    void getUserAccessToken_givenSpotifyUnavailable() {
        // Given
        SpotifyConnection original = createConnection();

        when(restTemplate.exchange(eq(TOKEN_URL), eq(HttpMethod.POST), any(HttpEntity.class), eq(TokenResponse.class))).thenThrow(new RestClientException("Spotify unavailable"));

        // When / Then
        assertThrows(SpotifyUnavailableException.class, () -> service.getUserAccessToken(userId));

        SpotifyConnection stored = spotifyConnectionRepository.findByUser_Id(userId).orElseThrow();
        UserEntity updatedUser = userRepository.findById(userId).orElseThrow();

        assertEquals(original.getEncryptedRefreshToken(), stored.getEncryptedRefreshToken());
        assertFalse(stored.requiresReconnection());

        assertEquals(MusicProvider.SPOTIFY, updatedUser.getMusicProvider());
        assertEquals(SpotifyConnectionStatus.CONNECTED, service.getConnectionStatus(userId));
    }

    @Test
    @DisplayName("Disconnect Spotify and remove the persisted connection and cached access token")
    void disconnectSpotifyTest() {
        // Given
        createConnection();

        mockTokenRequest(createTokenResponse(ACCESS_TOKEN, null, 3600));

        service.getUserAccessToken(userId);

        String state = stateService.generateState(userId);

        // When
        service.disconnectSpotify(userId);

        // Then
        UserEntity updatedUser = userRepository.findById(userId).orElseThrow();

        assertFalse(spotifyConnectionRepository.existsByUser_Id(userId));
        assertTrue(spotifyConnectionRepository.findByUser_Id(userId).isEmpty());

        assertEquals(MusicProvider.NONE, updatedUser.getMusicProvider());
        assertEquals(SpotifyConnectionStatus.DISCONNECTED, service.getConnectionStatus(userId));

        assertFalse(stateService.validateState(userId, state));
        assertThrows(SpotifyNotConnectedException.class, () -> service.getUserAccessToken(userId));

        verify(restTemplate, times(1)).exchange(eq(TOKEN_URL), eq(HttpMethod.POST), any(HttpEntity.class), eq(TokenResponse.class));
    }
}
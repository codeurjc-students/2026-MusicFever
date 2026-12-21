package com.musicfever.music_fever.unit.api;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import java.net.URI;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.TransactionStatus;
import org.springframework.transaction.support.SimpleTransactionStatus;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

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

@ActiveProfiles("unit")
@ExtendWith(MockitoExtension.class)
public class UserTokenServiceTest {

    @Mock
    private RestTemplate restTemplate;

    @Mock
    private SpotifyOAuthStateService stateService;

    @Mock
    private SpotifyConnectionRepository spotifyConnectionRepository;

    @Mock
    private TokenEncryptionService tokenEncryptionService;

    @Mock
    private UserRepository userRepository;

    @Mock
    private PlatformTransactionManager transactionManager;

    @InjectMocks
    private UserTokenService userTokenService;

    private static final long USER_ID = 1L;
    private static final long OTHER_USER_ID = 2L;

    private static final String TOKEN_URL = "https://accounts.spotify.com/api/token";
    private static final String PROFILE_URL = "https://api.spotify.com/v1/me";

    private static final String CLIENT_ID = "test-client-id";
    private static final String CLIENT_SECRET = "test-client-secret";
    private static final String REDIRECT_URI = "https://127.0.0.1:8443/api/v1/spotify/callback";

    private static final String ACCESS_TOKEN = "test-access-token";
    private static final String REFRESH_TOKEN = "test-refresh-token";
    private static final String ENCRYPTED_REFRESH_TOKEN = "encrypted-refresh-token";
    private static final String SPOTIFY_ACCOUNT_ID = "test-spotify-account";

    private static final String STATE = "test-state";
    private static final String CODE = "test-authorization-code";

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(userTokenService, "clientId", CLIENT_ID);
        ReflectionTestUtils.setField(userTokenService, "clientSecret", CLIENT_SECRET);
        ReflectionTestUtils.setField(userTokenService, "redirectUri", REDIRECT_URI);
    }

    private void mockTransaction() {
        when(transactionManager.getTransaction(any(TransactionDefinition.class))).thenAnswer(invocation -> new SimpleTransactionStatus());
    }

    private TokenResponse createTokenResponse(String accessToken, String refreshToken, int expiresIn) {
        TokenResponse response = new TokenResponse();
        response.setAccessToken(accessToken);
        response.setRefreshToken(refreshToken);
        response.setTokenType("Bearer");
        response.setExpiresIn(expiresIn);

        return response;
    }

    private UserEntity createUser(long userId) {
        UserEntity user = mock(UserEntity.class);
        when(user.getId()).thenReturn(userId);

        return user;
    }

    private SpotifyConnection mockConnection(long userId) {
        UserEntity user = createUser(userId);
        SpotifyConnection connection = mock(SpotifyConnection.class);

        when(connection.getUser()).thenReturn(user);
        when(connection.getEncryptedRefreshToken()).thenReturn(ENCRYPTED_REFRESH_TOKEN);
        when(spotifyConnectionRepository.findByUser_Id(userId)).thenReturn(Optional.of(connection));
        when(tokenEncryptionService.decrypt(ENCRYPTED_REFRESH_TOKEN, userId)).thenReturn(REFRESH_TOKEN);

        return connection;
    }

    /* Authorization URL */

    @Test
    @DisplayName("Build a valid Spotify authorization URL")
    void buildUserAuthorizationUrl_givenValidUser() {
        // Given
        when(stateService.generateState(USER_ID)).thenReturn(STATE);

        // When
        String authorizationUrl = userTokenService.buildUserAuthorizationUrl(USER_ID);

        // Then
        URI uri = URI.create(authorizationUrl);

        assertEquals("https", uri.getScheme());
        assertEquals("accounts.spotify.com", uri.getHost());
        assertEquals("/authorize", uri.getPath());

        String query = uri.getQuery();

        assertTrue(query.contains("client_id=" + CLIENT_ID));
        assertTrue(query.contains("response_type=code"));
        assertTrue(query.contains("redirect_uri=" + REDIRECT_URI));
        assertTrue(query.contains("state=" + STATE));
        assertTrue(query.contains("streaming"));
        assertTrue(query.contains("user-read-email"));
        assertTrue(query.contains("user-read-private"));
        assertTrue(query.contains("user-read-playback-state"));
        assertTrue(query.contains("user-modify-playback-state"));

        assertFalse(authorizationUrl.contains(CLIENT_SECRET));

        verify(stateService).generateState(USER_ID);
        verifyNoInteractions(restTemplate);
    }

    /* Connection Status */

    @Test
    @DisplayName("Return disconnected when no Spotify connection exists")
    void getConnectionStatus_givenDisconnectedUser() {
        // Given
        when(spotifyConnectionRepository.findByUser_Id(USER_ID)).thenReturn(Optional.empty());

        // When
        SpotifyConnectionStatus status = userTokenService.getConnectionStatus(USER_ID);

        // Then
        assertEquals(SpotifyConnectionStatus.DISCONNECTED, status);
    }

    @Test
    @DisplayName("Return connected when Spotify authorization is valid")
    void getConnectionStatus_givenConnectedUser() {
        // Given
        SpotifyConnection connection = mock(SpotifyConnection.class);

        when(connection.requiresReconnection()).thenReturn(false);
        when(spotifyConnectionRepository.findByUser_Id(USER_ID)).thenReturn(Optional.of(connection));

        // When
        SpotifyConnectionStatus status = userTokenService.getConnectionStatus(USER_ID);

        // Then
        assertEquals(SpotifyConnectionStatus.CONNECTED, status);
    }

    @Test
    @DisplayName("Return reconnect required when Spotify authorization is invalid")
    void getConnectionStatus_givenInvalidAuthorization() {
        // Given
        SpotifyConnection connection = mock(SpotifyConnection.class);

        when(connection.requiresReconnection()).thenReturn(true);
        when(spotifyConnectionRepository.findByUser_Id(USER_ID)).thenReturn(Optional.of(connection));

        // When
        SpotifyConnectionStatus status = userTokenService.getConnectionStatus(USER_ID);

        // Then
        assertEquals(SpotifyConnectionStatus.RECONNECT_REQUIRED, status);
    }

    /* Access Token */

    @Test
    @DisplayName("Get a user access token using the stored refresh token")
    void getUserAccessToken_givenNoCachedToken() {
        // Given
        mockTransaction();
        mockConnection(USER_ID);

        TokenResponse response = createTokenResponse(ACCESS_TOKEN, null, 3600);

        when(restTemplate.exchange(eq(TOKEN_URL), eq(HttpMethod.POST), any(HttpEntity.class), eq(TokenResponse.class))).thenReturn(ResponseEntity.ok(response));

        // When
        String accessToken = userTokenService.getUserAccessToken(USER_ID);

        // Then
        assertEquals(ACCESS_TOKEN, accessToken);

        verify(tokenEncryptionService).decrypt(ENCRYPTED_REFRESH_TOKEN, USER_ID);
        verify(transactionManager).commit(any(TransactionStatus.class));

        verify(restTemplate).exchange(eq(TOKEN_URL), eq(HttpMethod.POST), argThat(entity -> {
            HttpHeaders headers = entity.getHeaders();

            if (!(entity.getBody() instanceof MultiValueMap<?, ?> body)) {
                return false;
            }

            return MediaType.APPLICATION_FORM_URLENCODED.equals(headers.getContentType()) && List.of("refresh_token").equals(body.get("grant_type")) && List.of(REFRESH_TOKEN).equals(body.get("refresh_token"));
        }), eq(TokenResponse.class));
    }

    @Test
    @DisplayName("Reuse a valid cached user access token")
    void getUserAccessToken_givenValidCachedToken() {
        // Given
        mockTransaction();
        mockConnection(USER_ID);

        TokenResponse response = createTokenResponse(ACCESS_TOKEN, null, 3600);

        when(restTemplate.exchange(eq(TOKEN_URL), eq(HttpMethod.POST), any(HttpEntity.class), eq(TokenResponse.class))).thenReturn(ResponseEntity.ok(response));

        // When
        String firstToken = userTokenService.getUserAccessToken(USER_ID);
        String secondToken = userTokenService.getUserAccessToken(USER_ID);

        // Then
        assertEquals(ACCESS_TOKEN, firstToken);
        assertEquals(firstToken, secondToken);

        verify(restTemplate, times(1)).exchange(eq(TOKEN_URL), eq(HttpMethod.POST), any(HttpEntity.class), eq(TokenResponse.class));
        verify(spotifyConnectionRepository, times(1)).findByUser_Id(USER_ID);
    }

    @Test
    @DisplayName("Refresh a user access token that is about to expire")
    void getUserAccessToken_givenTokenAboutToExpire() {
        // Given
        mockTransaction();
        mockConnection(USER_ID);

        TokenResponse firstResponse = createTokenResponse(ACCESS_TOKEN, null, 1);
        TokenResponse secondResponse = createTokenResponse("new-access-token", null, 3600);

        when(restTemplate.exchange(eq(TOKEN_URL), eq(HttpMethod.POST), any(HttpEntity.class), eq(TokenResponse.class))).thenReturn(ResponseEntity.ok(firstResponse)).thenReturn(ResponseEntity.ok(secondResponse));

        // When
        String firstToken = userTokenService.getUserAccessToken(USER_ID);
        String secondToken = userTokenService.getUserAccessToken(USER_ID);

        // Then
        assertEquals(ACCESS_TOKEN, firstToken);
        assertEquals("new-access-token", secondToken);
        assertNotEquals(firstToken, secondToken);

        verify(restTemplate, times(2)).exchange(eq(TOKEN_URL), eq(HttpMethod.POST), any(HttpEntity.class), eq(TokenResponse.class));
    }

    @Test
    @DisplayName("Cache access tokens independently for different users")
    void getUserAccessToken_givenDifferentUsers() {
        // Given
        mockTransaction();
        mockConnection(USER_ID);
        mockConnection(OTHER_USER_ID);

        TokenResponse firstResponse = createTokenResponse(ACCESS_TOKEN, null, 3600);
        TokenResponse secondResponse = createTokenResponse("other-access-token", null, 3600);

        when(restTemplate.exchange(eq(TOKEN_URL), eq(HttpMethod.POST), any(HttpEntity.class), eq(TokenResponse.class))).thenReturn(ResponseEntity.ok(firstResponse)).thenReturn(ResponseEntity.ok(secondResponse));

        // When
        String firstToken = userTokenService.getUserAccessToken(USER_ID);
        String secondToken = userTokenService.getUserAccessToken(OTHER_USER_ID);

        // Then
        assertEquals(ACCESS_TOKEN, firstToken);
        assertEquals("other-access-token", secondToken);

        assertEquals(firstToken, userTokenService.getUserAccessToken(USER_ID));
        assertEquals(secondToken, userTokenService.getUserAccessToken(OTHER_USER_ID));

        verify(restTemplate, times(2)).exchange(eq(TOKEN_URL), eq(HttpMethod.POST), any(HttpEntity.class), eq(TokenResponse.class));
    }

    @Test
    @DisplayName("Encrypt and store a new refresh token returned by Spotify")
    void getUserAccessToken_givenNewRefreshToken() {
        // Given
        mockTransaction();
        SpotifyConnection connection = mockConnection(USER_ID);

        TokenResponse response = createTokenResponse(ACCESS_TOKEN, "new-refresh-token", 3600);

        when(restTemplate.exchange(eq(TOKEN_URL), eq(HttpMethod.POST), any(HttpEntity.class), eq(TokenResponse.class))).thenReturn(ResponseEntity.ok(response));
        when(tokenEncryptionService.encrypt("new-refresh-token", USER_ID)).thenReturn("new-encrypted-refresh-token");

        // When
        String accessToken = userTokenService.getUserAccessToken(USER_ID);

        // Then
        assertEquals(ACCESS_TOKEN, accessToken);

        verify(tokenEncryptionService).encrypt("new-refresh-token", USER_ID);
        verify(connection).updateRefreshToken("new-encrypted-refresh-token");
        verify(spotifyConnectionRepository).save(connection);
    }

    @Test
    @DisplayName("Keep the stored refresh token when Spotify does not return a new one")
    void getUserAccessToken_givenNoNewRefreshToken() {
        // Given
        mockTransaction();
        SpotifyConnection connection = mockConnection(USER_ID);

        TokenResponse response = createTokenResponse(ACCESS_TOKEN, null, 3600);

        when(restTemplate.exchange(eq(TOKEN_URL), eq(HttpMethod.POST), any(HttpEntity.class), eq(TokenResponse.class))).thenReturn(ResponseEntity.ok(response));

        // When
        String accessToken = userTokenService.getUserAccessToken(USER_ID);

        // Then
        assertEquals(ACCESS_TOKEN, accessToken);

        verify(connection, never()).updateRefreshToken(anyString());
        verify(tokenEncryptionService, never()).encrypt(anyString(), anyLong());
        verify(spotifyConnectionRepository, never()).save(any(SpotifyConnection.class));
    }

    @Test
    @DisplayName("Reject access token requests from disconnected users")
    void getUserAccessToken_givenDisconnectedUser() {
        // Given
        mockTransaction();

        when(spotifyConnectionRepository.findByUser_Id(USER_ID)).thenReturn(Optional.empty());

        // When & Then
        assertThrows(SpotifyNotConnectedException.class, () -> userTokenService.getUserAccessToken(USER_ID));

        verifyNoInteractions(restTemplate, tokenEncryptionService);
    }

    @Test
    @DisplayName("Reject access token requests when reconnection is required")
    void getUserAccessToken_givenReconnectionRequired() {
        // Given
        mockTransaction();

        SpotifyConnection connection = mock(SpotifyConnection.class);

        when(connection.requiresReconnection()).thenReturn(true);
        when(spotifyConnectionRepository.findByUser_Id(USER_ID)).thenReturn(Optional.of(connection));

        // When & Then
        assertThrows(SpotifyReconnectionRequiredException.class, () -> userTokenService.getUserAccessToken(USER_ID));

        verifyNoInteractions(restTemplate, tokenEncryptionService);
    }

    @Test
    @DisplayName("Invalidate Spotify authorization when the refresh token is rejected")
    void getUserAccessToken_givenInvalidGrant() {
        // Given
        mockTransaction();
        SpotifyConnection connection = mockConnection(USER_ID);

        HttpClientErrorException exception = mock(HttpClientErrorException.class);

        when(exception.getStatusCode()).thenReturn(HttpStatus.BAD_REQUEST);
        when(exception.getResponseBodyAs(Map.class)).thenReturn(Map.of("error", "invalid_grant"));

        when(restTemplate.exchange(eq(TOKEN_URL), eq(HttpMethod.POST), any(HttpEntity.class), eq(TokenResponse.class))).thenThrow(exception);

        // When & Then
        assertThrows(SpotifyReconnectionRequiredException.class, () -> userTokenService.getUserAccessToken(USER_ID));

        verify(connection).invalidateAuthorization();
        verify(connection.getUser()).setMusicProvider(MusicProvider.NONE);
        verify(transactionManager).commit(any(TransactionStatus.class));
        verify(transactionManager, never()).rollback(any(TransactionStatus.class));
    }

    @Test
    @DisplayName("Reject invalid token responses from Spotify")
    void getUserAccessToken_givenInvalidTokenResponse() {
        // Given
        mockTransaction();
        mockConnection(USER_ID);

        TokenResponse response = createTokenResponse("", null, 3600);

        when(restTemplate.exchange(eq(TOKEN_URL), eq(HttpMethod.POST), any(HttpEntity.class), eq(TokenResponse.class))).thenReturn(ResponseEntity.ok(response));

        // When & Then
        assertThrows(SpotifyUnavailableException.class, () -> userTokenService.getUserAccessToken(USER_ID));

        verify(transactionManager).rollback(any(TransactionStatus.class));
    }

    @Test
    @DisplayName("Handle Spotify communication errors without invalidating authorization")
    void getUserAccessToken_givenSpotifyUnavailable() {
        // Given
        mockTransaction();
        SpotifyConnection connection = mockConnection(USER_ID);

        when(restTemplate.exchange(eq(TOKEN_URL), eq(HttpMethod.POST), any(HttpEntity.class), eq(TokenResponse.class))).thenThrow(new RestClientException("Spotify unavailable"));

        // When & Then
        assertThrows(SpotifyUnavailableException.class, () -> userTokenService.getUserAccessToken(USER_ID));

        verify(connection, never()).invalidateAuthorization();
        verify(transactionManager).rollback(any(TransactionStatus.class));
    }

    /* Connect Spotify */

    @Test
    @DisplayName("Connect a Spotify account successfully")
    void connectSpotify_givenValidAuthorization() {
        // Given
        mockTransaction();

        UserEntity user = createUser(USER_ID);
        TokenResponse response = createTokenResponse(ACCESS_TOKEN, REFRESH_TOKEN, 3600);
        SpotifyUserDTO spotifyUser = mock(SpotifyUserDTO.class);

        when(stateService.validateState(USER_ID, STATE)).thenReturn(true);
        when(spotifyUser.getAccountId()).thenReturn(SPOTIFY_ACCOUNT_ID);

        when(restTemplate.exchange(eq(TOKEN_URL), eq(HttpMethod.POST), any(HttpEntity.class), eq(TokenResponse.class))).thenReturn(ResponseEntity.ok(response));
        when(restTemplate.exchange(eq(PROFILE_URL), eq(HttpMethod.GET), any(HttpEntity.class), eq(SpotifyUserDTO.class))).thenReturn(ResponseEntity.ok(spotifyUser));

        when(tokenEncryptionService.encrypt(REFRESH_TOKEN, USER_ID)).thenReturn(ENCRYPTED_REFRESH_TOKEN);
        when(spotifyConnectionRepository.findByUser_Id(USER_ID)).thenReturn(Optional.empty());
        when(userRepository.findById(USER_ID)).thenReturn(Optional.of(user));

        // When
        userTokenService.connectSpotify(user, CODE, STATE);

        // Then
        verify(stateService).validateState(USER_ID, STATE);
        verify(tokenEncryptionService).encrypt(REFRESH_TOKEN, USER_ID);

        verify(spotifyConnectionRepository).save(argThat(connection -> {
            return connection.getUser() == user && ENCRYPTED_REFRESH_TOKEN.equals(connection.getEncryptedRefreshToken());
        }));

        verify(user).setMusicProvider(MusicProvider.SPOTIFY);
        verify(transactionManager).commit(any(TransactionStatus.class));

        verify(restTemplate).exchange(eq(PROFILE_URL), eq(HttpMethod.GET), argThat(entity -> {
            return ("Bearer " + ACCESS_TOKEN).equals(entity.getHeaders().getFirst(HttpHeaders.AUTHORIZATION));
        }), eq(SpotifyUserDTO.class));
    }

    @Test
    @DisplayName("Reject Spotify connection when the OAuth state is invalid")
    void connectSpotify_givenInvalidState() {
        // Given
        mockTransaction();

        UserEntity user = createUser(USER_ID);

        when(userRepository.findById(USER_ID)).thenReturn(Optional.of(user));
        when(stateService.validateState(USER_ID, STATE)).thenReturn(false);

        // When & Then
        assertThrows(IllegalArgumentException.class, () -> userTokenService.connectSpotify(user, CODE, STATE));

        verifyNoInteractions(restTemplate, tokenEncryptionService, spotifyConnectionRepository);
    }

    @Test
    @DisplayName("Reject Spotify connection when the authorization code is blank")
    void connectSpotify_givenBlankCode() {
        // Given
        mockTransaction();

        UserEntity user = createUser(USER_ID);

        when(userRepository.findById(USER_ID)).thenReturn(Optional.of(user));

        // When & Then
        assertThrows(IllegalArgumentException.class, () -> userTokenService.connectSpotify(user, "", STATE));

        verifyNoInteractions(stateService, restTemplate, tokenEncryptionService, spotifyConnectionRepository);
    }

    @Test
    @DisplayName("Reject Spotify connection when no refresh token is returned")
    void connectSpotify_givenMissingRefreshToken() {
        // Given
        mockTransaction();

        UserEntity user = createUser(USER_ID);
        TokenResponse response = createTokenResponse(ACCESS_TOKEN, null, 3600);

        when(userRepository.findById(USER_ID)).thenReturn(Optional.of(user));
        when(stateService.validateState(USER_ID, STATE)).thenReturn(true);
        when(restTemplate.exchange(eq(TOKEN_URL), eq(HttpMethod.POST), any(HttpEntity.class), eq(TokenResponse.class))).thenReturn(ResponseEntity.ok(response));

        // When & Then
        assertThrows(SpotifyUnavailableException.class, () -> userTokenService.connectSpotify(user, CODE, STATE));

        verifyNoInteractions(tokenEncryptionService, spotifyConnectionRepository);
        verify(userRepository).findById(USER_ID);
        verify(transactionManager).rollback(any(TransactionStatus.class));
    }

    /* Disconnect Spotify */
    @Test
    @DisplayName("Disconnect a Spotify account successfully")
    void disconnectSpotify_givenConnectedUser() {
        // Given
        mockTransaction();

        UserEntity user = mock(UserEntity.class);

        when(userRepository.findById(USER_ID)).thenReturn(Optional.of(user));

        // When
        userTokenService.disconnectSpotify(USER_ID);

        // Then
        verify(spotifyConnectionRepository).deleteByUser_Id(USER_ID);
        verify(user).setMusicProvider(MusicProvider.NONE);
        verify(stateService).invalidateState(USER_ID);
        verify(transactionManager).commit(any(TransactionStatus.class));
    }

    @Test
    @DisplayName("Remove cached access tokens when disconnecting Spotify")
    void disconnectSpotify_givenCachedAccessToken() {
        // Given
        mockTransaction();
        mockConnection(USER_ID);

        UserEntity user = mock(UserEntity.class);
        TokenResponse response = createTokenResponse(ACCESS_TOKEN, null, 3600);

        when(userRepository.findById(USER_ID)).thenReturn(Optional.of(user));
        when(restTemplate.exchange(eq(TOKEN_URL), eq(HttpMethod.POST), any(HttpEntity.class), eq(TokenResponse.class))).thenReturn(ResponseEntity.ok(response));

        assertEquals(ACCESS_TOKEN, userTokenService.getUserAccessToken(USER_ID));

        // When
        userTokenService.disconnectSpotify(USER_ID);

        when(spotifyConnectionRepository.findByUser_Id(USER_ID)).thenReturn(Optional.empty());

        // Then
        assertThrows(SpotifyNotConnectedException.class, () -> userTokenService.getUserAccessToken(USER_ID));

        verify(spotifyConnectionRepository).deleteByUser_Id(USER_ID);
        verify(stateService).invalidateState(USER_ID);
        verify(restTemplate, times(1)).exchange(eq(TOKEN_URL), eq(HttpMethod.POST), any(HttpEntity.class), eq(TokenResponse.class));
    }

    @Test
    @DisplayName("Reject disconnection when the user does not exist")
    void disconnectSpotify_givenNonExistingUser() {
        // Given
        mockTransaction();

        when(userRepository.findById(USER_ID)).thenReturn(Optional.empty());

        // When & Then
        assertThrows(IllegalStateException.class, () -> userTokenService.disconnectSpotify(USER_ID));

        verify(spotifyConnectionRepository, never()).deleteByUser_Id(anyLong());
        verifyNoInteractions(stateService);
    }
}
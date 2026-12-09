package com.musicfever.music_fever.unit.api;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import java.util.Base64;
import java.util.List;
import java.nio.charset.StandardCharsets;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;

import com.musicfever.music_fever.dto.api.spotify.TokenResponse;
import com.musicfever.music_fever.service.api.AppTokenService;

@ActiveProfiles("unit")
@ExtendWith(MockitoExtension.class)
public class AppTokenServiceTest {

    @Mock
    private RestTemplate restTemplate;

    @InjectMocks
    private AppTokenService appTokenService;

    private static final String TOKEN_URL = "https://accounts.spotify.com/api/token";
    private static final String CLIENT_ID = "test-client-id";
    private static final String CLIENT_SECRET = "test-client-secret";
    private static final String ACCESS_TOKEN = "test-access-token";
    private static final String TOKEN_TYPE = "Bearer";

    private TokenResponse tokenResponse;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(appTokenService, "clientId", CLIENT_ID);
        ReflectionTestUtils.setField(appTokenService, "clientSecret", CLIENT_SECRET);

        tokenResponse = new TokenResponse();
        tokenResponse.setAccessToken(ACCESS_TOKEN);
        tokenResponse.setTokenType(TOKEN_TYPE);
        tokenResponse.setExpiresIn(3600);
    }

    @Test
    @DisplayName("Get an application access token successfully")
    void getAccessToken_givenNoCachedToken() {
        // Given
        when(restTemplate.exchange(eq(TOKEN_URL), eq(HttpMethod.POST), any(HttpEntity.class), eq(TokenResponse.class))).thenReturn(ResponseEntity.ok(tokenResponse));

        // When
        String accessToken = appTokenService.getAccessToken();

        // Then
        assertEquals(ACCESS_TOKEN, accessToken);
        verify(restTemplate, times(1)).exchange(eq(TOKEN_URL), eq(HttpMethod.POST), any(HttpEntity.class), eq(TokenResponse.class));
    }

    @Test
    @DisplayName("Reuse a valid cached access token")
    void getAccessToken_givenValidCachedToken() {
        // Given
        when(restTemplate.exchange(eq(TOKEN_URL), eq(HttpMethod.POST), any(HttpEntity.class), eq(TokenResponse.class))).thenReturn(ResponseEntity.ok(tokenResponse));

        // When
        String firstToken = appTokenService.getAccessToken();
        String secondToken = appTokenService.getAccessToken();

        // Then
        assertEquals(ACCESS_TOKEN, firstToken);
        assertEquals(firstToken, secondToken);

        verify(restTemplate, times(1)).exchange(eq(TOKEN_URL), eq(HttpMethod.POST), any(HttpEntity.class), eq(TokenResponse.class));
    }

    @Test
    @DisplayName("Refresh an expired access token")
    void getAccessToken_givenExpiredToken() {
        // Given
        TokenResponse newTokenResponse = new TokenResponse();
        newTokenResponse.setAccessToken("new-access-token");
        newTokenResponse.setTokenType(TOKEN_TYPE);
        newTokenResponse.setExpiresIn(3600);

        when(restTemplate.exchange(eq(TOKEN_URL), eq(HttpMethod.POST), any(HttpEntity.class), eq(TokenResponse.class)))
            .thenReturn(ResponseEntity.ok(tokenResponse)).thenReturn(ResponseEntity.ok(newTokenResponse));

        String firstToken = appTokenService.getAccessToken();

        ReflectionTestUtils.setField(appTokenService, "expiresAt", System.currentTimeMillis() - 1000);

        // When
        String refreshedToken = appTokenService.getAccessToken();

        // Then
        assertEquals(ACCESS_TOKEN, firstToken);
        assertEquals("new-access-token", refreshedToken);
        assertNotEquals(firstToken, refreshedToken);

        verify(restTemplate, times(2)).exchange(eq(TOKEN_URL), eq(HttpMethod.POST), any(HttpEntity.class), eq(TokenResponse.class));
    }

    @Test
    @DisplayName("Get the token type successfully")
    void getTokenType_givenNoCachedToken() {
        // Given
        when(restTemplate.exchange(eq(TOKEN_URL), eq(HttpMethod.POST), any(HttpEntity.class), eq(TokenResponse.class))).thenReturn(ResponseEntity.ok(tokenResponse));

        // When
        String tokenType = appTokenService.getTokenType();

        // Then
        assertEquals(TOKEN_TYPE, tokenType);

        verify(restTemplate, times(1)).exchange(eq(TOKEN_URL), eq(HttpMethod.POST), any(HttpEntity.class), eq(TokenResponse.class));
    }

    @Test
    @DisplayName("Reuse the cached token type")
    void getTokenType_givenValidCachedToken() {
        // Given
        when(restTemplate.exchange(eq(TOKEN_URL), eq(HttpMethod.POST), any(HttpEntity.class), eq(TokenResponse.class))).thenReturn(ResponseEntity.ok(tokenResponse));

        appTokenService.getAccessToken();

        // When
        String tokenType = appTokenService.getTokenType();

        // Then
        assertEquals(TOKEN_TYPE, tokenType);

        verify(restTemplate, times(1)).exchange(eq(TOKEN_URL), eq(HttpMethod.POST), any(HttpEntity.class), eq(TokenResponse.class));
    }

    @Test
    @DisplayName("Refresh the token type when the access token expires")
    void getTokenType_givenExpiredToken() {
        // Given
        when(restTemplate.exchange(eq(TOKEN_URL), eq(HttpMethod.POST), any(HttpEntity.class), eq(TokenResponse.class))).thenReturn(ResponseEntity.ok(tokenResponse));

        appTokenService.getTokenType();

        ReflectionTestUtils.setField(appTokenService, "expiresAt", System.currentTimeMillis() - 1000);

        // When
        String tokenType = appTokenService.getTokenType();

        // Then
        assertEquals(TOKEN_TYPE, tokenType);

        verify(restTemplate, times(2)).exchange(eq(TOKEN_URL), eq(HttpMethod.POST), any(HttpEntity.class), eq(TokenResponse.class));
    }

    @Test
    @DisplayName("Send the correct client credentials request")
    void getAccessToken_verifyRequest() {
        // Given
        when(restTemplate.exchange(eq(TOKEN_URL), eq(HttpMethod.POST), any(HttpEntity.class), eq(TokenResponse.class))).thenReturn(ResponseEntity.ok(tokenResponse));

        String credentials = CLIENT_ID + ":" + CLIENT_SECRET;
        String encodedCredentials = Base64.getEncoder().encodeToString(credentials.getBytes(StandardCharsets.UTF_8));

        // When
        appTokenService.getAccessToken();

        // Then
        verify(restTemplate).exchange(eq(TOKEN_URL), eq(HttpMethod.POST), argThat(entity -> {
            HttpHeaders headers = entity.getHeaders();

            if (!(entity.getBody() instanceof MultiValueMap<?, ?> body)) {
                return false;
            }

            return MediaType.APPLICATION_FORM_URLENCODED
            .equals(headers.getContentType()) && ("Basic " + encodedCredentials)
            .equals(headers.getFirst(HttpHeaders.AUTHORIZATION)) && List.of("client_credentials")
            .equals(body.get("grant_type"));
        }), eq(TokenResponse.class));
    }
}
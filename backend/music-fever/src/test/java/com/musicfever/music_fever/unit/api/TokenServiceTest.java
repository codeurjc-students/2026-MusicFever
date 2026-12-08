package com.musicfever.music_fever.unit.api;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;

import com.musicfever.music_fever.dto.api.spotify.TokenResponse;
import com.musicfever.music_fever.service.api.AppTokenService;

import static org.mockito.Mockito.mock;

@ActiveProfiles("unit")
public class TokenServiceTest {

    // Mocks and tools
    AppTokenService service;
    RestTemplate restTemplate;

    // Test Objects
    private static final String TOKEN_URL = "https://accounts.spotify.com/api/token";
    private static final String CLIENT_ID = "test+client";
    private static final String CLIENT_SECRET = "test-secret";
    private static final String REFRESH_TOKEN = "test-refresh-token";

    HttpHeaders headers;
    TokenResponse appTokenTest;
    TokenResponse userTokenTest;

    @BeforeEach
    void setup() {
        // Given
        restTemplate = mock(RestTemplate.class);
        service = new AppTokenService(restTemplate);
        ReflectionTestUtils.setField(service, "clientId", CLIENT_ID);
        ReflectionTestUtils.setField(service, "clientSecret", CLIENT_SECRET);

        headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);
        headers.setBasicAuth(CLIENT_ID, CLIENT_SECRET);

        appTokenTest = createToken("app-token", "Bearer", null);
        userTokenTest = createToken("user-token", "Bearer", REFRESH_TOKEN);
    }

    @Test
    @DisplayName("Request an app token and reuse it while it is valid")
    void getAccessToken_givenNoAppToken() {
        // Given
        HttpEntity<MultiValueMap<String, String>> request = appTokenRequest();

        // When
        when(restTemplate.exchange(TOKEN_URL, HttpMethod.POST, request, TokenResponse.class))
            .thenReturn(ResponseEntity.ok(appTokenTest));

        String accessToken = this.service.getAccessToken();
        String tokenType = this.service.getTokenType();
        String cachedToken = this.service.getAccessToken();

        // Then
        assertEquals("app-token", accessToken);
        assertEquals("Bearer", tokenType);
        assertEquals(accessToken, cachedToken);
        verify(restTemplate).exchange(TOKEN_URL, HttpMethod.POST, request, TokenResponse.class);
        verifyNoMoreInteractions(restTemplate);
    }

    @ParameterizedTest(name = "Read token type first: {0}")
    @ValueSource(booleans = {false, true})
    @DisplayName("Refresh an expired app token from either getter")
    void getAppToken_givenAnExpiredToken(boolean readTypeFirst) {
        // Given
        HttpEntity<MultiValueMap<String, String>> request = appTokenRequest();
        TokenResponse renewedToken = createToken("new-app-token", "NewType", null);

        // When
        when(restTemplate.exchange(TOKEN_URL, HttpMethod.POST, request, TokenResponse.class))
            .thenReturn(ResponseEntity.ok(appTokenTest))
            .thenReturn(ResponseEntity.ok(renewedToken));

        this.service.getAccessToken();
        ReflectionTestUtils.setField(service, "expiresAt", 0L);

        String firstResult = readTypeFirst
            ? this.service.getTokenType()
            : this.service.getAccessToken();

        // Then
        assertEquals(readTypeFirst ? "NewType" : "new-app-token", firstResult);
        assertEquals("new-app-token", this.service.getAccessToken());
        assertEquals("NewType", this.service.getTokenType());
        verify(restTemplate, times(2))
            .exchange(TOKEN_URL, HttpMethod.POST, request, TokenResponse.class);
        verifyNoMoreInteractions(restTemplate);
    }

    private TokenResponse createToken(String accessToken, String tokenType, String refreshToken) {
        TokenResponse token = new TokenResponse();
        token.setAccessToken(accessToken);
        token.setTokenType(tokenType);
        token.setRefreshToken(refreshToken);
        token.setExpiresIn(3600L);
        return token;
    }

    private HttpEntity<MultiValueMap<String, String>> appTokenRequest() {
        MultiValueMap<String, String> body = new LinkedMultiValueMap<>();
        body.add("grant_type", "client_credentials");
        return new HttpEntity<>(body, headers);
    }
}
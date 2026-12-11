package com.musicfever.music_fever.service.api;

import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;
import org.springframework.beans.factory.annotation.Value;

import com.musicfever.music_fever.dto.api.spotify.TokenResponse;

@Service 
public class AppTokenService {
    private final RestTemplate restTemplate;

    // app client tokens
    @Value("${spotify.client-id}")
    private String clientId;

    @Value("${spotify.client-secret}")
    private String clientSecret;

    private String accessToken;
    private String tokenType;

    private long expiresAt = 0; // timestamp
    private static final String GET_TOKEN_URL = "https://accounts.spotify.com/api/token";

    public AppTokenService(RestTemplate restTemplate) {
        this.restTemplate = restTemplate;
    }

    public String getAccessToken() {
        if (this.accessToken == null || this.isExpired()) {
            this.refreshToken();
        }
        return this.accessToken;
    }

    public String getTokenType() {
        if (this.accessToken == null || this.isExpired()) {
            this.refreshToken();
        }
        return this.tokenType;
    }

    private boolean isExpired() {
        return System.currentTimeMillis() > expiresAt;
    }

    private void refreshToken() {
        // headers
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);
        headers.setBasicAuth(clientId, clientSecret);

        // body
        MultiValueMap<String, String> body = new LinkedMultiValueMap<>();
        body.add("grant_type", "client_credentials");

        HttpEntity<MultiValueMap<String, String>> entity = new HttpEntity<>(body, headers);

        ResponseEntity<TokenResponse> response = restTemplate.exchange(GET_TOKEN_URL, HttpMethod.POST, entity,
                TokenResponse.class);
        this.accessToken = response.getBody().getAccessToken();
        this.tokenType = response.getBody().getTokenType();
        this.expiresAt = System.currentTimeMillis() + (response.getBody().getExpiresIn() * 1000);
    }
}

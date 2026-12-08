package com.musicfever.music_fever.service.api;

import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.IntStream;
import java.time.Instant;

import org.springframework.transaction.annotation.Transactional;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;

import com.musicfever.music_fever.dto.api.spotify.SpotifyUserDTO;
import com.musicfever.music_fever.dto.api.spotify.TokenResponse;
import com.musicfever.music_fever.enums.MusicProvider;
import com.musicfever.music_fever.enums.SpotifyConnectionStatus;
import com.musicfever.music_fever.exception.SpotifyReconnectionRequiredException;
import com.musicfever.music_fever.model.SpotifyConnection;
import com.musicfever.music_fever.model.UserEntity;
import com.musicfever.music_fever.repository.SpotifyConnectionRepository;
import com.musicfever.music_fever.repository.UserRepository;
import com.musicfever.music_fever.security.SpotifyOAuthStateService;
import com.musicfever.music_fever.security.TokenEncryptionService;

@Service
public class UserTokenService {
    private final SpotifyOAuthStateService stateService;
    private final SpotifyConnectionRepository spotifyConnectionRepository;
    private final TokenEncryptionService tokenEncryptionService;
    private final UserRepository userRepository;

    private static final String PROFILE_URL = "https://api.spotify.com/v1/me";
    private static final String TOKEN_URL = "https://accounts.spotify.com/api/token";
    private static final String AUTHORIZE_URL = "https://accounts.spotify.com/authorize";
    private static final long EXPIRATION_MARGIN = 30;

    @Value("${spotify.client-id}")
    private String clientId;

    @Value("${spotify.redirect-uri}")
    private String redirectUri;

    private final RestTemplate restTemplate;
    private final TransactionTemplate transactionTemplate;

    @Value("${spotify.client-secret}")
    private String clientSecret;

    private static final String SCOPES = String.join(" ",
        "streaming",
        "user-read-email",
        "user-read-private",
        "user-read-playback-state",
        "user-modify-playback-state"
    );

    private final Map<Long, CachedAccessToken> accessTokens = new ConcurrentHashMap<>();

    private record CachedAccessToken(String token, Instant expiresAt) {
        @Override
        public String toString() {
            return "CachedAccessToken[REDACTED]";
        }
    }

    private final List<Object> tokenLocks = IntStream.range(0, 64)
        .mapToObj(i -> new Object())
        .toList();

    private Object getTokenLock(long userId) {
        return tokenLocks.get(Math.floorMod(userId, tokenLocks.size()));
    }

    public UserTokenService(RestTemplate restTemplate, SpotifyOAuthStateService stateService,
        SpotifyConnectionRepository spotifyConnectionRepository, TokenEncryptionService tokenEncryptionService,
        UserRepository userRepository, PlatformTransactionManager transactionManager) {

        this.restTemplate = restTemplate;
        this.stateService = stateService;
        this.spotifyConnectionRepository = spotifyConnectionRepository;
        this.tokenEncryptionService = tokenEncryptionService;
        this.userRepository = userRepository;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
        this.transactionTemplate.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    public String buildUserAuthorizationUrl(long userId) {
        synchronized (getTokenLock(userId)) {
            String state = stateService.generateState(userId);

            return UriComponentsBuilder.fromUriString(AUTHORIZE_URL)
                .queryParam("response_type", "code")
                .queryParam("client_id", "{clientId}")
                .queryParam("scope", "{scope}")
                .queryParam("redirect_uri", "{redirectUri}")
                .queryParam("state", "{state}")
                .encode()
                .buildAndExpand(clientId, SCOPES, redirectUri, state)
                .toUriString();
        }
    }

    public String getUserAccessToken(long userId) {
        synchronized (getTokenLock(userId)) {
            String cachedToken = getCachedAccessToken(userId);

            if (cachedToken != null) {
                return cachedToken;
            }

            CachedAccessToken refreshed = transactionTemplate.execute(status -> {
                SpotifyConnection connection = spotifyConnectionRepository
                    .findByUser_Id(userId)
                    .orElseThrow(() ->
                        new IllegalStateException("Spotify account not connected")
                    );

                if (connection.requiresReconnection()) {
                    return null;
                }

                try {
                    Instant requestedAt = Instant.now();
                    TokenResponse token = refreshUserTokens(connection);

                    return new CachedAccessToken(
                        token.getAccessToken(),
                        requestedAt.plusSeconds(token.getExpiresIn())
                    );

                } catch (SpotifyReconnectionRequiredException e) {
                    connection.invalidateAuthorization();
                    connection.getUser().setMusicProvider(MusicProvider.NONE);
                    return null;
                }
            });

            if (refreshed == null) {
                accessTokens.remove(userId);
                throw new SpotifyReconnectionRequiredException();
            }

            cacheAccessToken(userId, refreshed.token(), refreshed.expiresAt());
            return refreshed.token();
        }
    }

    public void connectSpotify(UserEntity user, String code, String state) {
        synchronized (getTokenLock(user.getId())) {
            accessTokens.remove(user.getId());
            transactionTemplate.executeWithoutResult(status ->
                connectSpotifyInternal(user, code, state)
            );
        }
    }

    public void disconnectSpotify(long userId) {
        synchronized (getTokenLock(userId)) {
            transactionTemplate.executeWithoutResult(status -> {
                UserEntity user = userRepository.findById(userId)
                    .orElseThrow(() ->
                        new IllegalStateException("User not found")
                    );
                spotifyConnectionRepository.deleteByUser_Id(userId);
                user.setMusicProvider(MusicProvider.NONE);
            });
            stateService.invalidateState(userId);
            accessTokens.remove(userId);
        }
    }

    @Transactional(readOnly = true)
    public SpotifyConnectionStatus getConnectionStatus(long userId) {
        return spotifyConnectionRepository.findByUser_Id(userId)
            .map(connection -> connection.requiresReconnection()
                ? SpotifyConnectionStatus.RECONNECT_REQUIRED
                : SpotifyConnectionStatus.CONNECTED)
            .orElse(SpotifyConnectionStatus.DISCONNECTED);
    }

    private void connectSpotifyInternal(UserEntity user, String code, String state) {
        long userId = user.getId();
        UserEntity currentUser = userRepository.findById(userId)
            .orElseThrow(() -> new IllegalStateException("User not found"));

        TokenResponse token = exchangeCodeForUserTokens(userId, code, state);

        if (token.getRefreshToken() == null ||
            token.getRefreshToken().isBlank()) {
            throw new IllegalStateException("Missing Spotify refresh token");
        }

        String spotifyAccountId = getSpotifyAccountId(token.getAccessToken());
        String encryptedRefreshToken = tokenEncryptionService.encrypt(token.getRefreshToken(), userId);

        SpotifyConnection connection = spotifyConnectionRepository
            .findByUser_Id(userId)
            .orElseGet(() -> new SpotifyConnection(currentUser, spotifyAccountId, encryptedRefreshToken));

        connection.updateAuthorization(spotifyAccountId, encryptedRefreshToken);
        spotifyConnectionRepository.save(connection);
        currentUser.setMusicProvider(MusicProvider.SPOTIFY);
    }

    @Scheduled(fixedDelay = 60000)
    public void cleanExpiredAccessTokens() {
        Instant now = Instant.now();

        accessTokens.forEach((userId, cached) -> {
            if (!now.isBefore(cached.expiresAt())) {
                accessTokens.remove(userId, cached);
            }
        });
    }

    private TokenResponse exchangeCodeForUserTokens(long userId, String code, String state) {
        if (code == null || code.isBlank()) {
            throw new IllegalArgumentException("Invalid authorization code");
        }

        if (!stateService.validateState(userId, state)) {
            throw new IllegalArgumentException("Invalid OAuth state");
        }

        MultiValueMap<String, String> body = new LinkedMultiValueMap<>();

        body.add("grant_type", "authorization_code");
        body.add("code", code);
        body.add("redirect_uri", redirectUri);

        return requestTokens(body);
    }

    private TokenResponse requestTokens(MultiValueMap<String, String> body) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);
        headers.setBasicAuth(clientId, clientSecret);

        HttpEntity<MultiValueMap<String, String>> entity =
            new HttpEntity<>(body, headers);

        TokenResponse token;

        try {
            token = restTemplate.exchange(
                TOKEN_URL,
                HttpMethod.POST,
                entity,
                TokenResponse.class
            ).getBody();

        } catch (HttpClientErrorException e) {
            if ("refresh_token".equals(body.getFirst("grant_type")) && e.getStatusCode().value() == 400 && isInvalidGrant(e)) {
                throw new SpotifyReconnectionRequiredException();
            }
            throw new IllegalStateException("Spotify token request failed");
        } catch (RestClientException e) {
            throw new IllegalStateException("Spotify token request failed");
        }

        if (token == null || token.getAccessToken() == null || token.getAccessToken().isBlank() ||
            token.getExpiresIn() <= 0 || !"Bearer".equalsIgnoreCase(token.getTokenType())) {

            throw new IllegalStateException("Invalid Spotify token response");
        }

        return token;
    }

    private String getSpotifyAccountId(String accessToken) {
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(accessToken);
        HttpEntity<Void> entity = new HttpEntity<>(headers);
        SpotifyUserDTO user;

        try {
            user = restTemplate.exchange(
                PROFILE_URL,
                HttpMethod.GET,
                entity,
                SpotifyUserDTO.class
            ).getBody();

        } catch (RestClientException e) {
            throw new IllegalStateException("Spotify profile request failed");
        }

        if (user == null || user.getAccountId() == null || user.getAccountId().isBlank()) {
            throw new IllegalStateException("Invalid Spotify account ID");
        }

        return user.getAccountId();
    }

    private String getCachedAccessToken(long userId) {
        CachedAccessToken cached = accessTokens.get(userId);

        if (cached == null) {
            return null;
        }

        if (!Instant.now().plusSeconds(EXPIRATION_MARGIN)
                .isBefore(cached.expiresAt())) {

            accessTokens.remove(userId, cached);
            return null;
        }

        return cached.token();
    }

    private void cacheAccessToken(long userId, String token, Instant expiresAt) {
        accessTokens.put(userId, new CachedAccessToken(token, expiresAt));
    }

    private TokenResponse refreshUserTokens(SpotifyConnection connection) {
        long userId = connection.getUser().getId();
        String refreshToken = tokenEncryptionService.decrypt(connection.getEncryptedRefreshToken(), userId);
        MultiValueMap<String, String> body = new LinkedMultiValueMap<>();

        body.add("grant_type", "refresh_token");
        body.add("refresh_token", refreshToken);

        TokenResponse token = requestTokens(body);

        if (token.getRefreshToken() != null &&
            !token.getRefreshToken().isBlank()) {
            String encryptedRefreshToken = tokenEncryptionService.encrypt(token.getRefreshToken(), userId);
            connection.updateRefreshToken(encryptedRefreshToken);
            spotifyConnectionRepository.save(connection);
        }

        return token;
    }

    private boolean isInvalidGrant(HttpClientErrorException e) {
        try {
            Map<?, ?> error = e.getResponseBodyAs(Map.class);
            return error != null && "invalid_grant".equals(error.get("error"));
        } catch (RuntimeException ex) {
            return false;
        }
    }
}
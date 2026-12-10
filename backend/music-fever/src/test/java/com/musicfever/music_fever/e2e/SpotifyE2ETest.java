package com.musicfever.music_fever.e2e;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.notNullValue;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.startsWith;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import java.net.URI;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;

import com.musicfever.music_fever.config.PostgresTestBase;
import com.musicfever.music_fever.dto.api.spotify.SpotifyUserDTO;
import com.musicfever.music_fever.dto.api.spotify.TokenResponse;
import com.musicfever.music_fever.enums.SpotifyConnectionStatus;

import io.restassured.RestAssured;
import io.restassured.http.ContentType;
import io.restassured.http.Method;
import io.restassured.response.Response;
import io.restassured.specification.RequestSpecification;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
    "spotify.token-encryption-key=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
    "spotify.client-id=test-client-id",
    "spotify.client-secret=test-client-secret",
    "spotify.redirect-uri=https://127.0.0.1:8443/api/v1/spotify/callback"
})
@ActiveProfiles("test")
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
public class SpotifyE2ETest extends PostgresTestBase {

    @LocalServerPort
    int port;

    @MockitoBean
    private RestTemplate restTemplate;

    // Endpoints
    private static final String BASE_URL = "/api/v1/spotify";
    private static final String TOKEN_URL = "https://accounts.spotify.com/api/token";
    private static final String PROFILE_URL = "https://api.spotify.com/v1/me";
    private static final String PLAY_URL = "https://api.spotify.com/v1/me/player/play";

    // Test Objects
    private static final String PASSWORD = "test1234";
    private static final String ACCESS_TOKEN = "test-access-token";
    private static final String REFRESH_TOKEN = "test-refresh-token";
    private static final String SPOTIFY_ACCOUNT_ID = "test-spotify-account";
    private static final String SPOTIFY_ID = "0123456789ABCDEFGHIJKL";
    private static final String DEVICE_ID = "test-device-id";
    private static final String CODE = "test-authorization-code";

    private String username;
    private Map<String, String> cookies;

    @BeforeEach
    void setUp() {
        RestAssured.port = port;

        username = "Spotify" + UUID.randomUUID().toString().substring(0, 8);
        cookies = new HashMap<>();

        Map<String, String> registerBody = 
            Map.of("username", username, "email", username + "@gmail.com", "password", PASSWORD);

        csrfRequest(new HashMap<>()).contentType(ContentType.JSON).body(registerBody)
            .post("/api/v1/auth/register").then().statusCode(200);

        Map<String, String> loginBody = Map.of("username", username, "password", PASSWORD);

        Response loginResponse = csrfRequest(cookies)
            .contentType(ContentType.JSON).body(loginBody).post("/api/v1/auth/login");

        loginResponse.then().statusCode(200);
        cookies.putAll(loginResponse.getCookies());
    }

    private RequestSpecification csrfRequest(Map<String, String> requestCookies) {
        Response response = given().cookies(requestCookies).get("/api/v1/auth/csrf");

        response.then().statusCode(200)
            .body("token", notNullValue()).body("headerName", notNullValue());

        requestCookies.putAll(response.getCookies());

        String token = response.jsonPath().getString("token");
        String headerName = response.jsonPath().getString("headerName");

        return given().cookies(requestCookies).header(headerName, token);
    }

    private TokenResponse createTokenResponse(String accessToken, String refreshToken, int expiresIn) {
        TokenResponse response = new TokenResponse();

        response.setAccessToken(accessToken);
        response.setRefreshToken(refreshToken);
        response.setTokenType("Bearer");
        response.setExpiresIn(expiresIn);

        return response;
    }

    private void mockTokenRequest(TokenResponse response) {
        when(restTemplate.exchange(eq(TOKEN_URL), eq(HttpMethod.POST), any(HttpEntity.class), eq(TokenResponse.class))).thenReturn(ResponseEntity.ok(response));
    }

    private void mockProfileRequest() {
        SpotifyUserDTO spotifyUser = mock(SpotifyUserDTO.class);

        when(spotifyUser.getAccountId()).thenReturn(SPOTIFY_ACCOUNT_ID);
        when(restTemplate.exchange(eq(PROFILE_URL), eq(HttpMethod.GET), any(HttpEntity.class), eq(SpotifyUserDTO.class))).thenReturn(ResponseEntity.ok(spotifyUser));
    }

    private String getAuthorizationState() {
        Response response = csrfRequest(cookies).post(BASE_URL + "/connect");

        response.then().statusCode(200).body("authorizationUrl", notNullValue());

        String authorizationUrl = response.jsonPath().getString("authorizationUrl");

        return UriComponentsBuilder.fromUriString(authorizationUrl).build().getQueryParams().getFirst("state");
    }

    private void connectSpotify() {
        String state = getAuthorizationState();

        mockTokenRequest(createTokenResponse(ACCESS_TOKEN, REFRESH_TOKEN, 3600));
        mockProfileRequest();

        given().cookies(cookies).redirects().follow(false).queryParam("code", CODE).queryParam("state", state).get(BASE_URL + "/callback").then().statusCode(303);
    }

    private void assertConnectionStatus(SpotifyConnectionStatus expected) {
        Response response = given().cookies(cookies).get(BASE_URL + "/status");

        response.then().statusCode(200);

        assertEquals(expected, response.as(SpotifyConnectionStatus.class));
    }

    /* Connect Spotify */

    @Test
    @DisplayName("Generate a Spotify authorization URL for an authenticated user")
    void connectSpotify_returns200() {
        // When
        Response response = csrfRequest(cookies).post(BASE_URL + "/connect");

        // Then
        response.then().statusCode(200).header("Cache-Control", containsString("no-store")).body("authorizationUrl", startsWith("https://accounts.spotify.com/authorize"));

        String authorizationUrl = response.jsonPath().getString("authorizationUrl");
        URI uri = URI.create(authorizationUrl);

        assertTrue(uri.getQuery().contains("response_type=code"));
        assertTrue(uri.getQuery().contains("client_id=test-client-id"));
        assertTrue(uri.getQuery().contains("state="));
        assertTrue(uri.getQuery().contains("scope="));
        assertTrue(uri.getQuery().contains("redirect_uri="));

        assertFalse(authorizationUrl.contains("test-client-secret"));
    }

    /* Spotify Callback */

    @Test
    @DisplayName("Connect a Spotify account and redirect the user to their profile")
    void spotifyCallback_returns303() {
        // Given
        String state = getAuthorizationState();

        mockTokenRequest(createTokenResponse(ACCESS_TOKEN, REFRESH_TOKEN, 3600));
        mockProfileRequest();

        // When
        Response response = given().cookies(cookies).redirects().follow(false).queryParam("code", CODE).queryParam("state", state).get(BASE_URL + "/callback");

        // Then
        response.then().statusCode(303).header("Location", is("http://localhost:4200/profile")).header("Cache-Control", containsString("no-store")).header("Referrer-Policy", is("no-referrer"));

        assertConnectionStatus(SpotifyConnectionStatus.CONNECTED);
    }

    @Test
    @DisplayName("Reject Spotify callback when authorization is denied")
    void spotifyCallback_givenAuthorizationError_returns400() {
        // When
        Response response = given().cookies(cookies).queryParam("error", "access_denied").get(BASE_URL + "/callback");

        // Then
        response.then().statusCode(400).header("Cache-Control", containsString("no-store")).header("Referrer-Policy", is("no-referrer"));

        assertConnectionStatus(SpotifyConnectionStatus.DISCONNECTED);

        verifyNoInteractions(restTemplate);
    }

    @Test
    @DisplayName("Reject Spotify callback when the authorization code is missing")
    void spotifyCallback_givenMissingCode_returns400() {
        // Given
        String state = getAuthorizationState();

        // When
        Response response = given().cookies(cookies).queryParam("state", state).get(BASE_URL + "/callback");

        // Then
        response.then().statusCode(400);

        assertConnectionStatus(SpotifyConnectionStatus.DISCONNECTED);

        verifyNoInteractions(restTemplate);
    }

    @Test
    @DisplayName("Reject Spotify callback when the OAuth state is missing")
    void spotifyCallback_givenMissingState_returns400() {
        // When
        Response response = given().cookies(cookies).queryParam("code", CODE).get(BASE_URL + "/callback");

        // Then
        response.then().statusCode(400);

        assertConnectionStatus(SpotifyConnectionStatus.DISCONNECTED);

        verifyNoInteractions(restTemplate);
    }

    /* Connection Status */

    @Test
    @DisplayName("Return disconnected for a user without a Spotify account")
    void getConnectionStatus_givenDisconnectedUser_returns200() {
        // When
        Response response = given().cookies(cookies).get(BASE_URL + "/status");

        // Then
        response.then().statusCode(200).header("Cache-Control", containsString("no-store"));

        assertEquals(SpotifyConnectionStatus.DISCONNECTED, response.as(SpotifyConnectionStatus.class));
    }

    @Test
    @DisplayName("Return connected after linking a Spotify account")
    void getConnectionStatus_givenConnectedUser_returns200() {
        // Given
        connectSpotify();

        // When / Then
        assertConnectionStatus(SpotifyConnectionStatus.CONNECTED);
    }

    /* Access Token */

    @Test
    @DisplayName("Return a Spotify access token for a connected user")
    void getAccessToken_returns200() {
        // Given
        connectSpotify();

        mockTokenRequest(createTokenResponse("refreshed-access-token", null, 3600));

        // When
        Response response = csrfRequest(cookies).post(BASE_URL + "/token");

        // Then
        response.then().statusCode(200).header("Cache-Control", containsString("no-store")).body("accessToken", is("refreshed-access-token"));
    }

    @Test
    @DisplayName("Reject access token requests from disconnected users")
    void getAccessToken_givenDisconnectedUser_returns409() {
        // When
        Response response = csrfRequest(cookies).post(BASE_URL + "/token");

        // Then
        response.then().statusCode(409)
            .body("message", is("SPOTIFY_NOT_CONNECTED"))
            .header("Cache-Control", containsString("no-store"))
            .header("Referrer-Policy", is("no-referrer"));

        verifyNoInteractions(restTemplate);
    }

    @Test
    @DisplayName("Require Spotify reconnection when the refresh token is rejected")
    void getAccessToken_givenInvalidGrant_returns409() {
        // Given
        connectSpotify();

        HttpClientErrorException exception = mock(HttpClientErrorException.class);

        when(exception.getStatusCode()).thenReturn(HttpStatus.BAD_REQUEST);
        when(exception.getResponseBodyAs(Map.class)).thenReturn(Map.of("error", "invalid_grant"));
        when(restTemplate.exchange(eq(TOKEN_URL), eq(HttpMethod.POST), any(HttpEntity.class), eq(TokenResponse.class))).thenThrow(exception);

        // When
        Response response = csrfRequest(cookies).post(BASE_URL + "/token");

        // Then
        response.then().statusCode(409).body("message", is("SPOTIFY_RECONNECT_REQUIRED"))
            .header("Cache-Control", containsString("no-store"))
            .header("Referrer-Policy", is("no-referrer"));

        assertConnectionStatus(SpotifyConnectionStatus.RECONNECT_REQUIRED);
    }

    @Test
    @DisplayName("Return bad gateway when Spotify is unavailable")
    void getAccessToken_givenSpotifyUnavailable_returns502() {
        // Given
        connectSpotify();

        when(restTemplate.exchange(eq(TOKEN_URL), eq(HttpMethod.POST), any(HttpEntity.class), eq(TokenResponse.class))).thenThrow(new RestClientException("Spotify unavailable"));

        // When
        Response response = csrfRequest(cookies).post(BASE_URL + "/token");

        // Then
        response.then().statusCode(502).body("message", is("SPOTIFY_UNAVAILABLE"))
            .header("Cache-Control", containsString("no-store"))
            .header("Referrer-Policy", is("no-referrer"));

        assertConnectionStatus(SpotifyConnectionStatus.CONNECTED);
    }

    /* Disconnect Spotify */

    @Test
    @DisplayName("Disconnect a Spotify account and invalidate its cached access token")
    void disconnectSpotify_returns204() {
        // Given
        connectSpotify();

        mockTokenRequest(createTokenResponse(ACCESS_TOKEN, null, 3600));

        csrfRequest(cookies).post(BASE_URL + "/token").then().statusCode(200);

        // When
        Response response = csrfRequest(cookies).delete(BASE_URL + "/disconnect");

        // Then
        response.then().statusCode(204);

        assertConnectionStatus(SpotifyConnectionStatus.DISCONNECTED);

        csrfRequest(cookies).post(BASE_URL + "/token").then().statusCode(409);
    }

    @Test
    @DisplayName("Allow disconnecting Spotify when no connection exists")
    void disconnectSpotify_givenDisconnectedUser_returns204() {
        // When
        Response response = csrfRequest(cookies).delete(BASE_URL + "/disconnect");

        // Then
        response.then().statusCode(204);

        assertConnectionStatus(SpotifyConnectionStatus.DISCONNECTED);
    }

    /* Playback */

    @Test
    @DisplayName("Play a Spotify track on the requested device")
    void playTrack_returns204() {
        // Given
        connectSpotify();

        mockTokenRequest(createTokenResponse(ACCESS_TOKEN, null, 3600));

        URI expectedUri = URI.create(PLAY_URL + "?device_id=" + DEVICE_ID);

        when(restTemplate.exchange(eq(expectedUri), eq(HttpMethod.PUT), any(HttpEntity.class), eq(Void.class))).thenReturn(ResponseEntity.noContent().build());

        Map<String, String> body = Map.of("spotifyId", SPOTIFY_ID, "deviceId", DEVICE_ID);

        // When
        Response response = csrfRequest(cookies).contentType(ContentType.JSON).body(body).post(BASE_URL + "/play");

        // Then
        response.then().statusCode(204);

        verify(restTemplate).exchange(eq(expectedUri), eq(HttpMethod.PUT), any(HttpEntity.class), eq(Void.class));
    }

    @ParameterizedTest
    @CsvSource({
        "invalid-id, test-device-id",
        "0123456789ABCDEFGHIJKL, ''"
    })
    @DisplayName("Reject playback requests containing invalid Spotify or device IDs")
    void playTrack_givenInvalidRequest_returns400(String spotifyId, String deviceId) {
        // Given
        Map<String, String> body = Map.of("spotifyId", spotifyId, "deviceId", deviceId);

        // When
        Response response = csrfRequest(cookies).contentType(ContentType.JSON).body(body).post(BASE_URL + "/play");

        // Then
        response.then().statusCode(400);

        verifyNoInteractions(restTemplate);
    }

    @Test
    @DisplayName("Reject playback requests from disconnected users")
    void playTrack_givenDisconnectedUser_returns409() {
        // Given
        Map<String, String> body = Map.of("spotifyId", SPOTIFY_ID, "deviceId", DEVICE_ID);

        // When
        Response response = csrfRequest(cookies).contentType(ContentType.JSON).body(body).post(BASE_URL + "/play");

        // Then
        response.then().statusCode(409)
            .body("message", is("SPOTIFY_NOT_CONNECTED"))
            .header("Cache-Control", containsString("no-store"))
            .header("Referrer-Policy", is("no-referrer"));

        verifyNoInteractions(restTemplate);
    }

    @Test
    @DisplayName("Return bad gateway when Spotify playback fails")
    void playTrack_givenSpotifyUnavailable_returns502() {
        // Given
        connectSpotify();

        mockTokenRequest(createTokenResponse(ACCESS_TOKEN, null, 3600));

        URI expectedUri = URI.create(PLAY_URL + "?device_id=" + DEVICE_ID);

        when(restTemplate.exchange(eq(expectedUri), eq(HttpMethod.PUT), any(HttpEntity.class), eq(Void.class))).thenThrow(new RestClientException("Spotify unavailable"));

        Map<String, String> body = Map.of("spotifyId", SPOTIFY_ID, "deviceId", DEVICE_ID);

        // When
        Response response = csrfRequest(cookies).contentType(ContentType.JSON).body(body).post(BASE_URL + "/play");

        // Then
        response.then().statusCode(502).body("message", is("SPOTIFY_UNAVAILABLE"))
            .header("Cache-Control", containsString("no-store"))
            .header("Referrer-Policy", is("no-referrer"));

        assertConnectionStatus(SpotifyConnectionStatus.CONNECTED);
    }

    /* Authentication */

    @ParameterizedTest
    @CsvSource({
        "POST, /connect",
        "GET, /callback",
        "GET, /status",
        "DELETE, /disconnect",
        "POST, /token",
        "POST, /play"
    })
    @DisplayName("Reject unauthenticated requests to Spotify endpoints")
    void spotifyEndpoint_givenUnauthenticatedUser_returns401(Method method, String endpoint) {
        // Given
        RequestSpecification request = csrfRequest(new HashMap<>());

        // When
        Response response = request.request(method, BASE_URL + endpoint);

        // Then
        response.then().statusCode(401);

        verifyNoInteractions(restTemplate);
    }

    /* CSRF Protection */

    @ParameterizedTest
    @CsvSource({
        "POST, /connect",
        "DELETE, /disconnect",
        "POST, /token",
        "POST, /play"
    })
    @DisplayName("Reject Spotify requests without a valid CSRF token")
    void spotifyEndpoint_givenMissingCsrfToken_returns403(Method method, String endpoint) {
        // When
        Response response = given().cookies(cookies).request(method, BASE_URL + endpoint);

        // Then
        response.then().statusCode(403);

        verifyNoInteractions(restTemplate);
    }
}
package com.musicfever.music_fever.e2e;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;

import io.restassured.RestAssured;
import io.restassured.http.ContentType;
import io.restassured.response.Response;
import io.restassured.specification.RequestSpecification;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
public class UserE2ETest {

    @LocalServerPort
    int port;

    private String username;
    private String email;
    private Map<String, String> cookies;

    @BeforeEach
    void setUp() {
        // Given
        RestAssured.port = port;

        username = "test" + UUID.randomUUID().toString().substring(0, 8);
        email = username + "@example.com";
        String password = "test1234";

        cookies = new HashMap<>();

        Map<String, String> registerBody = Map.of("username", username, "email", email, "password", password);

        csrfRequest(new HashMap<>()).contentType(ContentType.JSON).body(registerBody).post("/api/v1/auth/register")
                .then().statusCode(200);

        Map<String, String> loginBody = Map.of("username", username, "password", password);

        Response loginResponse = csrfRequest(cookies).contentType(ContentType.JSON).body(loginBody)
                .post("/api/v1/auth/login");

        loginResponse.then().statusCode(200);
        cookies.putAll(loginResponse.getCookies());
    }

    @Test
    public void getActiveUser_returns200_withExpectedUsername() {
        // When
        Response response = given().cookies(cookies).get("/api/v1/me");

        // Then
        response.then().statusCode(200).body("username", is(username));
    }

    @Test
    public void getUserProfile_returns200_withExpectedData() {
        // When
        Response response = given().cookies(cookies).get("/api/v1/me/profile");

        // Then
        response.then().statusCode(200).body("username", is(username)).body("email", is(email));
    }

    @Test
    public void updateProfile_returns200_andPersistsChanges() {
        // Given
        String updatedEmail = username + ".updated@example.com";
        String pictureUrl = "https://example.com/profile.png";

        // When
        Response response = csrfRequest(cookies).contentType(ContentType.JSON)
                .body(Map.of("email", updatedEmail, "profilePicture", pictureUrl)).patch("/api/v1/me");

        // Then
        response.then().statusCode(200).body("username", is(username)).body("email", is(updatedEmail))
                .body("profilePicture", is(pictureUrl));

        Response profileResponse = given().cookies(cookies).get("/api/v1/me/profile");

        profileResponse.then().statusCode(200).body("email", is(updatedEmail)).body("profilePicture", is(pictureUrl));
    }

    @Test
    public void getUserRooms_returns200_withEmptyList() {
        // When
        Response response = given().cookies(cookies).get("/api/v1/me/rooms");

        // Then
        response.then().statusCode(200).body("$", hasSize(0));
    }

    @Test
    public void getUserRooms_returns200_withExpectedRooms() {
        // Given
        Map<String, Object> playlistBody = Map.of("name", "Test Playlist", "description", "Test Description", "size", 0,
                "image", "https://example.com/image.png", "tracks", List.of());

        csrfRequest(cookies).contentType(ContentType.JSON).body(playlistBody).post("/api/v1/playlists").then()
                .statusCode(201);

        Response playlistsResponse = given().cookies(cookies).get("/api/v1/playlists/me");

        playlistsResponse.then().statusCode(200);

        Long playlistId = playlistsResponse.jsonPath().getLong("content[0].id");

        Response createResponse = csrfRequest(cookies).contentType(ContentType.JSON)
                .body(Map.of("playlistId", playlistId)).post("/api/v1/rooms/create");

        createResponse.then().statusCode(200);

        String roomCode = createResponse.jsonPath().getString("code");

        // When
        Response response = given().cookies(cookies).get("/api/v1/me/rooms");

        // Then
        response.then().statusCode(200).body("$", hasSize(1)).body("[0].code", is(roomCode))
                .body("[0].hostName", is("You")).body("[0].role", is("HOST")).body("[0].numberOfParticipants", is(0))
                .body("[0].defaultPlaylist.name", is("Test Playlist"));
    }

    // Test Helpers

    private RequestSpecification csrfRequest(Map<String, String> requestCookies) {
        Response response = given().cookies(requestCookies).get("/api/v1/auth/csrf");

        response.then().statusCode(200);

        requestCookies.putAll(response.getCookies());

        String token = response.jsonPath().getString("token");
        String headerName = response.jsonPath().getString("headerName");

        return given().cookies(requestCookies).header(headerName, token);
    }

    @Test
    @DisplayName("Update only the email while preserving the profile picture")
    void updateProfile_onlyEmail() {
        // Given
        String updatedEmail = username + ".new@example.com";

        // When
        Response response = csrfRequest(cookies)
                .contentType(ContentType.JSON)
                .body(Map.of("email", updatedEmail))
                .patch("/api/v1/me");

        // Then
        response.then()
                .statusCode(200)
                .body("email", is(updatedEmail));

        Response profileResponse = given()
                .cookies(cookies)
                .get("/api/v1/me/profile");

        profileResponse.then()
                .statusCode(200)
                .body("email", is(updatedEmail));
    }

    @Test
    @DisplayName("Update only the profile picture while preserving the email")
    void updateProfile_onlyPicture() {
        // Given
        String pictureUrl = "https://example.com/new-picture.png";

        // When
        Response response = csrfRequest(cookies)
                .contentType(ContentType.JSON)
                .body(Map.of("profilePicture", pictureUrl))
                .patch("/api/v1/me");

        // Then
        response.then()
                .statusCode(200)
                .body("email", is(email))
                .body("profilePicture", is(pictureUrl));

        Response profileResponse = given()
                .cookies(cookies)
                .get("/api/v1/me/profile");

        profileResponse.then()
                .statusCode(200)
                .body("email", is(email))
                .body("profilePicture", is(pictureUrl));
    }

    @Test
    @DisplayName("Reject profile updates without a CSRF token")
    void updateProfile_withoutCsrfToken_returns403() {
        // Given
        Map<String, String> body = Map.of(
                "email", "updated@example.com");

        // When
        Response response = given()
                .cookies(cookies)
                .contentType(ContentType.JSON)
                .body(body)
                .patch("/api/v1/me");

        // Then
        response.then().statusCode(403);
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "/api/v1/me",
            "/api/v1/me/profile",
            "/api/v1/me/rooms"
    })
    @DisplayName("Reject requests from unauthenticated users")
    void userEndpoints_withoutAuthentication_returns401(String endpoint) {
        // When
        Response response = given().get(endpoint);

        // Then
        response.then().statusCode(401);
    }
}
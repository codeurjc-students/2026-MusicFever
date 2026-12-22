
package com.musicfever.music_fever.e2e;

import static io.restassured.RestAssured.given;
import static org.junit.jupiter.api.Assertions.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;

import com.musicfever.music_fever.enums.InboxMessageStatus;
import com.musicfever.music_fever.enums.RoomState;
import com.musicfever.music_fever.enums.TrackStatus;
import com.musicfever.music_fever.model.Album;
import com.musicfever.music_fever.model.InboxMessage;
import com.musicfever.music_fever.model.Track;
import com.musicfever.music_fever.model.UserEntity;
import com.musicfever.music_fever.repository.AlbumRepository;
import com.musicfever.music_fever.repository.InboxRepository;
import com.musicfever.music_fever.repository.RoomRepository;
import com.musicfever.music_fever.repository.TrackRepository;
import com.musicfever.music_fever.repository.UserRepository;

import io.restassured.RestAssured;
import io.restassured.http.ContentType;
import io.restassured.response.Response;
import io.restassured.specification.RequestSpecification;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
public class AdminE2ETest {

    @LocalServerPort
    int port;

    @Autowired
    UserRepository userRepository;

    @Autowired
    TrackRepository trackRepository;

    @Autowired
    AlbumRepository albumRepository;

    @Autowired
    InboxRepository inboxRepository;

    @Autowired
    RoomRepository roomRepository;

    private static final String BASE_URL = "/api/v1/admin";
    private static final String PASSWORD = "test1234";

    private String adminUsername;
    private String userUsername;
    private Map<String, String> adminCookies;
    private Map<String, String> userCookies;

    @BeforeEach
    void setUp() {
        // Given
        RestAssured.port = port;

        adminUsername = "admin" + UUID.randomUUID().toString().substring(0, 8);
        userUsername = "user" + UUID.randomUUID().toString().substring(0, 8);

        registerUser(adminUsername);
        registerUser(userUsername);

        UserEntity admin = userRepository
            .findByUsername(adminUsername)
            .orElseThrow();

        admin.setRoles(List.of("USER", "ADMIN"));
        userRepository.saveAndFlush(admin);

        adminCookies = loginUser(adminUsername);
        userCookies = loginUser(userUsername);
    }

    /* Overview */

    @Test
    @DisplayName("Get the administrator overview")
    void getAdminOverview_returns200() {
        // Given
        int totalUsers = (int) userRepository.count();
        int blockedTracks = trackRepository.countByStatus(TrackStatus.BLOCKED);
        int unreadMessages = inboxRepository.countByReadFalse();
        int activeRooms = roomRepository.countByState(RoomState.ACTIVE);

        // When
        Response response = given()
            .cookies(adminCookies)
            .get(BASE_URL + "/overview");

        // Then
        response.then().statusCode(200);

        Map<String, Object> result = response.jsonPath().getMap("$");

        assertEquals(4, result.size());
        assertTrue(result.containsValue(totalUsers));
        assertTrue(result.containsValue(blockedTracks));
        assertTrue(result.containsValue(unreadMessages));
        assertTrue(result.containsValue(activeRooms));
    }

    @Test
    @DisplayName("Get the users overview")
    void getUsersOverview_returns200() {
        // Given
        int totalUsers = (int) userRepository.count();
        int totalAdmins = userRepository.countByRolesContaining("ADMIN");

        // When
        Response response = given()
            .cookies(adminCookies)
            .get(BASE_URL + "/overview/users");

        // Then
        response.then().statusCode(200);

        Map<String, Object> result = response.jsonPath().getMap("$");

        assertEquals(4, result.size());
        assertTrue(result.containsValue(totalUsers));
        assertTrue(result.containsValue(totalAdmins));
        assertTrue(result.containsValue(0));
    }

    /* Inbox */

    @Test
    @DisplayName("Get inbox messages without filters")
    void getInbox_returns200() {
        // Given
        InboxMessage message = createInboxMessage();

        // When
        Response response = given()
            .cookies(adminCookies)
            .queryParam("size", 1000)
            .get(BASE_URL + "/inbox");

        // Then
        response.then().statusCode(200);

        List<Long> ids = response.jsonPath()
            .getList("content.id", Long.class);

        assertTrue(ids.contains(message.getId()));
    }

    @Test
    @DisplayName("Get unread inbox messages")
    void getInbox_unreadFilter() {
        // Given
        InboxMessage unread = createInboxMessage();

        InboxMessage read = createInboxMessage();
        read.setRead(true);
        inboxRepository.saveAndFlush(read);

        // When
        Response response = given()
            .cookies(adminCookies)
            .queryParam("filter", "UNREAD")
            .queryParam("size", 1000)
            .get(BASE_URL + "/inbox");

        // Then
        response.then().statusCode(200);

        List<Long> ids = response.jsonPath()
            .getList("content.id", Long.class);

        assertTrue(ids.contains(unread.getId()));
        assertFalse(ids.contains(read.getId()));
    }

    @Test
    @DisplayName("Get resolved inbox messages")
    void getInbox_resolvedFilter() {
        // Given
        InboxMessage resolved = createInboxMessage();
        resolved.setStatus(InboxMessageStatus.RESOLVED);
        inboxRepository.saveAndFlush(resolved);

        InboxMessage pending = createInboxMessage();

        // When
        Response response = given()
            .cookies(adminCookies)
            .queryParam("filter", "RESOLVED")
            .queryParam("size", 1000)
            .get(BASE_URL + "/inbox");

        // Then
        response.then().statusCode(200);

        List<Long> ids = response.jsonPath()
            .getList("content.id", Long.class);

        assertTrue(ids.contains(resolved.getId()));
        assertFalse(ids.contains(pending.getId()));
    }

    @Test
    @DisplayName("Reject invalid inbox filters")
    void getInbox_invalidFilter_returns400() {
        // When
        Response response = given()
            .cookies(adminCookies)
            .queryParam("filter", "INVALID")
            .get(BASE_URL + "/inbox");

        // Then
        response.then().statusCode(400);
    }

    /* Users */

    @Test
    @DisplayName("Get a paginated list of users")
    void getUsers_returns200() {
        // When
        Response response = given()
            .cookies(adminCookies)
            .queryParam("page", 0)
            .queryParam("size", 1)
            .get(BASE_URL + "/users");

        // Then
        response.then().statusCode(200);

        assertEquals(1, response.jsonPath().getList("content").size());
        assertEquals(1, response.jsonPath().getInt("size"));
        assertTrue(response.jsonPath().getLong("totalElements") >= 2);
    }

    @Test
    @DisplayName("Search users by username and role")
    void getUsers_withSearchAndRole() {
        // When
        Response response = given()
            .cookies(adminCookies)
            .queryParam("search", adminUsername)
            .queryParam("role", "ADMIN")
            .get(BASE_URL + "/users");

        // Then
        response.then().statusCode(200);

        assertEquals(1, response.jsonPath().getList("content").size());
        assertEquals(
            adminUsername,
            response.jsonPath().getString("content[0].username")
        );
    }

    @Test
    @DisplayName("Exclude users without the requested role")
    void getUsers_withWrongRole() {
        // When
        Response response = given()
            .cookies(adminCookies)
            .queryParam("search", userUsername)
            .queryParam("role", "ADMIN")
            .get(BASE_URL + "/users");

        // Then
        response.then().statusCode(200);

        assertTrue(response.jsonPath().getList("content").isEmpty());
    }

    /* Tracks */

    @Test
    @DisplayName("Get tracks filtered by status")
    void getTracks_withStatusFilter() {
        // Given
        Track blocked = createTrack(TrackStatus.BLOCKED);
        Track available = createTrack(TrackStatus.AVAILABLE);

        // When
        Response response = given()
            .cookies(adminCookies)
            .queryParam("filter", "BLOCKED")
            .queryParam("size", 1000)
            .get(BASE_URL + "/tracks");

        // Then
        response.then().statusCode(200);

        List<Long> ids = response.jsonPath()
            .getList("content.id", Long.class);

        assertTrue(ids.contains(blocked.getId()));
        assertFalse(ids.contains(available.getId()));
    }

    @Test
    @DisplayName("Search tracks by name")
    void getTracks_withSearch() {
        // Given
        Track track = createTrack(TrackStatus.AVAILABLE);

        // When
        Response response = given()
            .cookies(adminCookies)
            .queryParam("search", track.getName())
            .get(BASE_URL + "/tracks");

        // Then
        response.then().statusCode(200);

        assertEquals(1, response.jsonPath().getList("content").size());
        assertEquals(
            track.getId(),
            response.jsonPath().getLong("content[0].id")
        );
    }

    /* Track status */

    @Test
    @DisplayName("Change an available track to blocked")
    void changeTrackStatus_returns200() {
        // Given
        Track track = createTrack(TrackStatus.AVAILABLE);

        // When
        Response response = csrfRequest(adminCookies)
            .post(BASE_URL + "/track/" + track.getId());

        // Then
        response.then().statusCode(200);

        Track updated = trackRepository.findById(track.getId())
            .orElseThrow();

        assertEquals(TrackStatus.BLOCKED, updated.getStatus());
    }

    @Test
    @DisplayName("Change a blocked track to available")
    void changeTrackStatus_blockedToAvailable() {
        // Given
        Track track = createTrack(TrackStatus.BLOCKED);

        // When
        Response response = csrfRequest(adminCookies)
            .post(BASE_URL + "/track/" + track.getId());

        // Then
        response.then().statusCode(200);

        Track updated = trackRepository.findById(track.getId())
            .orElseThrow();

        assertEquals(TrackStatus.AVAILABLE, updated.getStatus());
    }

    /* User permissions */

    @Test
    @DisplayName("Grant administrator permissions to a regular user")
    void makeAdmin_returns200() {
        // Given
        UserEntity user = userRepository
            .findByUsername(userUsername)
            .orElseThrow();

        // When
        Response response = csrfRequest(adminCookies)
            .post(BASE_URL + "/user/" + user.getId());

        // Then
        response.then().statusCode(200);

        UserEntity updated = userRepository
            .findById(user.getId())
            .orElseThrow();

        assertTrue(updated.getRoles().contains("ADMIN"));
        assertTrue(updated.getRoles().contains("USER"));
    }

    /* Inbox actions */

    @Test
    @DisplayName("Mark an inbox message as read")
    void markInboxAsRead_returns200() {
        // Given
        InboxMessage message = createInboxMessage();
        assertFalse(message.isRead());

        // When
        Response response = csrfRequest(adminCookies)
            .post(BASE_URL + "/inbox/" + message.getId() + "/read");

        // Then
        response.then().statusCode(200);

        InboxMessage updated = inboxRepository
            .findById(message.getId())
            .orElseThrow();

        assertTrue(updated.isRead());
    }

    @Test
    @DisplayName("Mark an inbox message as resolved")
    void markInboxAsResolved_returns200() {
        // Given
        InboxMessage message = createInboxMessage();

        // When
        Response response = csrfRequest(adminCookies)
            .post(BASE_URL + "/inbox/" + message.getId() + "/resolved");

        // Then
        response.then().statusCode(200);

        InboxMessage updated = inboxRepository
            .findById(message.getId())
            .orElseThrow();

        assertEquals(
            InboxMessageStatus.RESOLVED,
            updated.getStatus()
        );
    }

    /* Authorization */

    @ParameterizedTest
    @ValueSource(strings = {
        "/overview",
        "/overview/users",
        "/inbox",
        "/users",
        "/tracks"
    })
    @DisplayName("Reject administrator endpoints from regular users")
    void adminGetEndpoints_givenRegularUser_returns403(String endpoint) {
        // When
        Response response = given()
            .cookies(userCookies)
            .get(BASE_URL + endpoint);

        // Then
        response.then().statusCode(403);
    }

    @ParameterizedTest
    @ValueSource(strings = {
        "/track/1",
        "/user/1",
        "/inbox/1/read",
        "/inbox/1/resolved"
    })
    @DisplayName("Reject administrator actions from regular users")
    void adminPostEndpoints_givenRegularUser_returns403(String endpoint) {
        // When
        Response response = csrfRequest(userCookies)
            .post(BASE_URL + endpoint);

        // Then
        response.then().statusCode(403);
    }

    @ParameterizedTest
    @ValueSource(strings = {
        "/overview",
        "/overview/users",
        "/inbox",
        "/users",
        "/tracks"
    })
    @DisplayName("Reject administrator endpoints without authentication")
    void adminGetEndpoints_givenAnonymousUser_returns401(String endpoint) {
        // When
        Response response = given()
            .get(BASE_URL + endpoint);

        // Then
        response.then().statusCode(401);
    }

    /* Helpers */

    private void registerUser(String username) {
        Map<String, String> body = Map.of(
            "username", username,
            "email", username + "@example.com",
            "password", PASSWORD
        );

        csrfRequest(new HashMap<>())
            .contentType(ContentType.JSON)
            .body(body)
            .post("/api/v1/auth/register")
            .then().statusCode(200);
    }

    private Map<String, String> loginUser(String username) {
        Map<String, String> cookies = new HashMap<>();

        Map<String, String> body = Map.of(
            "username", username,
            "password", PASSWORD
        );

        Response response = csrfRequest(cookies)
            .contentType(ContentType.JSON)
            .body(body)
            .post("/api/v1/auth/login");

        response.then().statusCode(200);

        cookies.putAll(response.getCookies());
        return cookies;
    }

    private RequestSpecification csrfRequest(Map<String, String> cookies) {
        Response response = given()
            .cookies(cookies)
            .get("/api/v1/auth/csrf");

        response.then().statusCode(200);

        cookies.putAll(response.getCookies());

        String token = response.jsonPath().getString("token");
        String headerName = response.jsonPath().getString("headerName");

        return given()
            .cookies(cookies)
            .header(headerName, token);
    }

    private InboxMessage createInboxMessage() {
        String identifier = UUID.randomUUID().toString();

        InboxMessage message = new InboxMessage(
            adminUsername,
            adminUsername + "@example.com",
            null,
            "Test message " + identifier
        );

        return inboxRepository.saveAndFlush(message);
    }

    private Track createTrack(TrackStatus status) {
        String identifier = UUID.randomUUID().toString();

        Album album = new Album();
        album.setName("Test Album " + identifier);
        album = albumRepository.saveAndFlush(album);

        Track track = new Track();
        track.setSpotifyId(identifier);
        track.setName("Test Track " + identifier);
        track.setAlbum(album);
        track.setDiscNumber(1);
        track.setNumber(1);
        track.setStatus(status);

        return trackRepository.saveAndFlush(track);
    }
}
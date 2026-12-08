package com.musicfever.music_fever.e2e;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.hibernate.Hibernate;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestConstructor;
import org.springframework.transaction.support.TransactionTemplate;

import com.musicfever.music_fever.config.PostgresTestBase;
import com.musicfever.music_fever.enums.RoomState;
import com.musicfever.music_fever.enums.RoomTrackState;
import com.musicfever.music_fever.mapper.model.TrackMapper;
import com.musicfever.music_fever.model.Playlist;
import com.musicfever.music_fever.model.Room;
import com.musicfever.music_fever.model.RoomUser;
import com.musicfever.music_fever.model.Track;
import com.musicfever.music_fever.model.UserEntity;
import com.musicfever.music_fever.repository.PlaylistRepository;
import com.musicfever.music_fever.repository.RoomRepository;
import com.musicfever.music_fever.repository.TrackRepository;
import com.musicfever.music_fever.repository.UserRepository;

import io.restassured.RestAssured;
import io.restassured.http.ContentType;
import io.restassured.response.Response;

@ActiveProfiles("test")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
@TestConstructor(autowireMode = TestConstructor.AutowireMode.ALL)
public class RoomE2ETest extends PostgresTestBase {

    // Repositories and tools
    private final RoomRepository repository;
    private final UserRepository userRepository;
    private final PlaylistRepository playlistRepository;
    private final TrackRepository trackRepository;
    private final TrackMapper trackMapper;
    private final TransactionTemplate transactionTemplate;

    @LocalServerPort
    int port;

    // Test Objects
    private static final String BASE_URL = "/api/v1/rooms";
    private static final String PASSWORD = "test1234";

    String hostName;
    String roomCode;
    Long roomId;

    Map<String, String> hostCookies;
    UserEntity hostTest;
    Playlist playlistTest;
    Track[] tracksTest;

    Response creationResponse;

    public RoomE2ETest(
            RoomRepository repository,
            UserRepository userRepository,
            PlaylistRepository playlistRepository,
            TrackRepository trackRepository,
            TrackMapper trackMapper,
            TransactionTemplate transactionTemplate) {

        this.repository = repository;
        this.userRepository = userRepository;
        this.playlistRepository = playlistRepository;
        this.trackRepository = trackRepository;
        this.trackMapper = trackMapper;
        this.transactionTemplate = transactionTemplate;
    }

    @BeforeEach
    void setup() {
        // Given
        RestAssured.port = port;

        hostName = "host" + UUID.randomUUID()
            .toString().substring(0, 8);

        hostCookies = registerAndLogin(hostName);

        hostTest = userRepository.findByUsername(hostName)
            .orElseThrow();

        tracksTest = new Track[3];

        for (int i = 0; i < tracksTest.length; i++) {
            Track track = new Track();
            track.setName("Room Track " + i);
            track.setSpotifyId(hostName + "-track-" + i);

            tracksTest[i] = trackRepository.save(track);
        }

        playlistTest = new Playlist();
        playlistTest.setName("Room Default Playlist");
        playlistTest.setDescription("Test room playlist");
        playlistTest.setCreationDate(LocalDate.now());
        playlistTest.setUser(hostTest);
        playlistTest.setTracks(
            new ArrayList<>(List.of(tracksTest))
        );

        playlistTest = playlistRepository.save(playlistTest);

        creationResponse = given()
            .cookies(hostCookies)
            .contentType(ContentType.JSON)
            .body(Map.of("playlistId", playlistTest.getId()))
            .when()
            .post(BASE_URL + "/create");

        creationResponse.then().statusCode(200);

        roomCode = creationResponse.jsonPath().getString("code");
        roomId = creationResponse.jsonPath().getLong("id");
    }

    @Test
    @DisplayName("Create a room and persist its host and default playlist")
    void createRoomTest() {
        // Then
        creationResponse.then()
            .body("code", matchesPattern("[A-Z0-9]{6}"))
            .body("hostName", is(hostName))
            .body("role", is("HOST"))
            .body("numberOfParticipants", is(0))
            .body("defaultPlaylist.name", is("Room Default Playlist"));

        Room saved = getRoom();

        assertEquals(RoomState.ACTIVE, saved.getState());
        assertEquals(hostTest.getId(), saved.getHost().getId());
        assertEquals(playlistTest.getId(), saved.getDefaultPlaylist().getId());
        assertEquals(1, saved.getParticipants().size());
        assertEquals(hostName, saved.getParticipants().getFirst().getUsername());
    }

    @Test
    @DisplayName("Join a room as a registered user")
    void joinRoomAsRegisteredTest() {
        // Given
        String username = uniqueUsername("participant");
        Map<String, String> cookies = registerAndLogin(username);

        // When
        Response response = given()
            .cookies(cookies)
            .contentType(ContentType.JSON)
            .body(Map.of("code", roomCode, "username", username))
            .when()
            .post(BASE_URL + "/join");

        // Then
        response.then().statusCode(200);

        Room saved = getRoom();

        RoomUser joined = getParticipant(saved, username);

        assertTrue(joined.isConnected());
        assertEquals(roomId, joined.getRoom().getId());

        assertEquals(
            roomId,
            userRepository.findByUsername(username)
                .orElseThrow().getActiveRoom().getId()
        );
    }

    @Test
    @DisplayName("Join a room as a guest and receive an authentication cookie")
    void joinRoomAsGuestTest() {
        // When
        Response response = joinGuest("Charlie");

        // Then
        response.then().statusCode(200);

        String token = response.getCookie("guestToken");

        assertNotNull(token);
        assertFalse(token.isBlank());

        String cookieHeader = response.getHeader("Set-Cookie");

        assertTrue(cookieHeader.contains("HttpOnly"));
        assertTrue(cookieHeader.contains("Secure"));
        assertTrue(cookieHeader.contains("SameSite=None"));

        Room saved = getRoom();

        RoomUser guest = getParticipant(saved, "_Charlie");

        assertEquals(token, guest.getGuestToken());
        assertTrue(guest.isConnected());
    }

    @Test
    @DisplayName("Get the active room code for a registered host")
    void getActiveRoom_givenRegisteredUser() {
        // When
        Response response = given()
            .cookies(hostCookies)
            .get(BASE_URL + "/active/code");

        // Then
        response.then().statusCode(200)
            .body("code", is(roomCode));
    }

    @Test
    @DisplayName("Get the active room code using a guest token")
    void getActiveRoom_givenGuest() {
        // Given
        String token = joinGuest("Charlie")
            .getCookie("guestToken");

        // When
        Response response = given()
            .cookie("guestToken", token)
            .get(BASE_URL + "/active/code");

        // Then
        response.then().statusCode(200)
            .body("code", is(roomCode));
    }

    @Test
    @DisplayName("Return no content when a user has no active room")
    void getActiveRoom_givenNoActiveRoom() {
        // Given
        String username = uniqueUsername("inactive");
        Map<String, String> cookies = registerAndLogin(username);

        // When
        Response response = given()
            .cookies(cookies)
            .get(BASE_URL + "/active/code");

        // Then
        response.then().statusCode(204);
    }

    @Test
    @DisplayName("Get room information using its code")
    void getRoomByCodeTest() {
        // When
        Response response = given()
            .cookies(hostCookies)
            .get(BASE_URL + "/{code}", roomCode.toLowerCase());

        // Then
        response.then().statusCode(200)
            .body("id", is(roomId.intValue()))
            .body("code", is(roomCode))
            .body("hostName", is(hostName))
            .body("role", is("HOST"))
            .body("numberOfParticipants", is(0));
    }

    @Test
    @DisplayName("Get room information as a guest")
    void getRoomByCode_givenGuest() {
        // Given
        String token = joinGuest("Charlie")
            .getCookie("guestToken");

        // When
        Response response = given()
            .cookie("guestToken", token)
            .get(BASE_URL + "/{code}", roomCode);

        // Then
        response.then().statusCode(200)
            .body("role", is("PARTICIPANT"))
            .body("hostName", is(hostName))
            .body("numberOfParticipants", is(1));
    }

    @Test
    @DisplayName("Leave a room as a guest and persist the disconnection")
    void leaveRoom_givenGuest() {
        // Given
        String token = joinGuest("Charlie")
            .getCookie("guestToken");

        // When
        Response response = given()
            .cookie("guestToken", token)
            .contentType(ContentType.JSON)
            .body(Map.of("code", roomCode))
            .post(BASE_URL + "/leave-room");

        // Then
        response.then().statusCode(200);

        RoomUser guest = getParticipant(getRoom(), "_Charlie");

        assertFalse(guest.isConnected());
        assertNotNull(guest.getLeftAt());
        assertEquals(RoomState.ACTIVE, getRoom().getState());
    }

    @Test
    @DisplayName("Leave a room as a registered participant")
    void leaveRoom_givenRegisteredParticipant() {
        // Given
        String username = uniqueUsername("participant");
        Map<String, String> cookies = registerAndLogin(username);
        joinRegisteredUser(username, cookies);

        // When
        Response response = given()
            .cookies(cookies)
            .contentType(ContentType.JSON)
            .body(Map.of("code", roomCode))
            .post(BASE_URL + "/leave-room");

        // Then
        response.then().statusCode(200);

        RoomUser participant = getParticipant(getRoom(), username);

        assertFalse(participant.isConnected());
        assertNotNull(participant.getLeftAt());

        assertNull(
            userRepository.findByUsername(username)
                .orElseThrow().getActiveRoom()
        );
    }

    @Test
    @DisplayName("Close a room as its host")
    void closeRoomTest() {
        // Given
        joinGuest("Charlie");

        // When
        Response response = given()
            .cookies(hostCookies)
            .contentType(ContentType.JSON)
            .body(Map.of("code", roomCode))
            .post(BASE_URL + "/close-room");

        // Then
        response.then().statusCode(200);

        Room saved = getRoom();

        assertEquals(RoomState.CLOSED, saved.getState());
        assertNotNull(saved.getClosedAt());

        assertTrue(saved.getParticipants().stream()
            .noneMatch(RoomUser::isConnected));

        assertNull(
            userRepository.findByUsername(hostName)
                .orElseThrow().getActiveRoom()
        );
    }

    @Test
    @DisplayName("Add participant and host requests in the correct priority order")
    void addTracksToRoomQueueTest() {
        // Given
        String token = joinGuest("Charlie")
            .getCookie("guestToken");

        // When
        Response participantResponse = given()
            .cookie("guestToken", token)
            .contentType(ContentType.JSON)
            .body(trackMapper.toDTO(tracksTest[0]))
            .post(BASE_URL + "/{id}/add-as-participant", roomId);

        Response hostResponse = given()
            .cookies(hostCookies)
            .contentType(ContentType.JSON)
            .body(trackMapper.toDTO(tracksTest[1]))
            .post(BASE_URL + "/{id}/add-as-host", roomId);

        // Then
        participantResponse.then().statusCode(200);
        hostResponse.then().statusCode(200);

        Response queueResponse = given()
            .cookie("guestToken", token)
            .get(BASE_URL + "/{id}/queue", roomId);

        queueResponse.then().statusCode(200)
            .body("name", contains("Room Track 1", "Room Track 0"));

        assertEquals(2, getRoom().getQueue().getQueue().size());
    }

    @Test
    @DisplayName("Play room tracks in host, participant and default playlist order")
    void getNextRoomTrackTest() {
        // Given
        String token = joinGuest("Charlie")
            .getCookie("guestToken");

        addGuestTrack(token, tracksTest[1]);
        addHostTrack(tracksTest[2]);

        // When
        Response first = nextTrack();
        Response second = nextTrack();
        Response third = nextTrack();

        // Then
        first.then().statusCode(200)
            .body("name", is("Room Track 2"));

        second.then().statusCode(200)
            .body("name", is("Room Track 1"));

        third.then().statusCode(200)
            .body("name", is("Room Track 0"));

        assertEquals(2, getRoom().getQueue().getPlaybackHistory().size());
    }

    @Test
    @DisplayName("Get the currently playing track as a guest")
    void getCurrentTrackTest() {
        // Given
        String token = joinGuest("Charlie")
            .getCookie("guestToken");

        nextTrack().then().statusCode(200);

        // When
        Response response = given()
            .cookie("guestToken", token)
            .get(BASE_URL + "/{id}/playing", roomId);

        // Then
        response.then().statusCode(200)
            .body("name", is("Room Track 0"));
    }

    @Test
    @DisplayName("Return an empty response when no track is playing")
    void getCurrentTrack_givenNoCurrentTrack() {
        // When
        Response response = given()
            .cookies(hostCookies)
            .get(BASE_URL + "/{id}/playing", roomId);

        // Then
        response.then().statusCode(200);
        assertTrue(response.getBody().asString().isBlank());
    }

    @Test
    @DisplayName("Navigate backwards and forwards through room playback history")
    void roomPlaybackNavigationTest() {
        // Given
        nextTrack().then().statusCode(200);
        nextTrack().then().statusCode(200);

        // When
        Response hasPrevious = given()
            .cookies(hostCookies)
            .get(BASE_URL + "/{id}/has-previous", roomId);

        Response previous = given()
            .cookies(hostCookies)
            .get(BASE_URL + "/{id}/previous", roomId);

        Response hasNext = given()
            .cookies(hostCookies)
            .get(BASE_URL + "/{id}/has-next", roomId);

        Response next = nextTrack();

        // Then
        hasPrevious.then().statusCode(200)
            .body(equalTo("true"));

        previous.then().statusCode(200)
            .body("name", is("Room Track 0"));

        hasNext.then().statusCode(200)
            .body(equalTo("true"));

        next.then().statusCode(200)
            .body("name", is("Room Track 1"));
    }

    @Test
    @DisplayName("Get paginated room participants")
    void getParticipantsTest() {
        // Given
        joinGuest("Charlie");

        // When
        Response response = given()
            .cookies(hostCookies)
            .queryParam("page", 0)
            .queryParam("size", 1)
            .get(BASE_URL + "/{id}/participants", roomId);

        // Then
        response.then().statusCode(200)
            .body("totalElements", is(2))
            .body("totalPages", is(2))
            .body("content", hasSize(1))
            .body("content[0].username", is(hostName))
            .body("content[0].role", is("HOST"));
    }

    @Test
    @DisplayName("Get room playback history")
    void getPlayedSongsTest() {
        // Given
        nextTrack().then().statusCode(200);
        nextTrack().then().statusCode(200);

        // When
        Response response = given()
            .cookies(hostCookies)
            .get(BASE_URL + "/{id}/played-songs", roomId);

        // Then
        response.then().statusCode(200)
            .body("$", hasSize(1))
            .body("[0].track.name", is("Room Track 0"))
            .body("[0].state", is(RoomTrackState.PLAYED.name()));
    }

    @Test
    @DisplayName("Get tracks requested by a registered participant")
    void getMyAddedSongsTest() {
        // Given
        String username = uniqueUsername("participant");
        Map<String, String> cookies = registerAndLogin(username);

        joinRegisteredUser(username, cookies);

        given()
            .cookies(cookies)
            .contentType(ContentType.JSON)
            .body(trackMapper.toDTO(tracksTest[2]))
            .post(BASE_URL + "/{id}/add-as-participant", roomId)
            .then().statusCode(200);

        addHostTrack(tracksTest[1]);

        // When
        Response response = given()
            .cookies(cookies)
            .get(BASE_URL + "/{id}/my-songs", roomId);

        // Then
        response.then().statusCode(200)
            .body("$", hasSize(1))
            .body("[0].track.name", is("Room Track 2"))
            .body("[0].user.username", is(username));
    }

    @Test
    @DisplayName("Reject participant attempts to perform host-only actions")
    void hostAuthorizationTest() {
        // Given
        String username = uniqueUsername("participant");
        Map<String, String> cookies = registerAndLogin(username);

        joinRegisteredUser(username, cookies);

        // When / Then
        given()
            .cookies(cookies)
            .contentType(ContentType.JSON)
            .body(trackMapper.toDTO(tracksTest[0]))
            .post(BASE_URL + "/{id}/add-as-host", roomId)
            .then().statusCode(403);

        given()
            .cookies(cookies)
            .get(BASE_URL + "/{id}/next", roomId)
            .then().statusCode(403);

        given()
            .cookies(cookies)
            .get(BASE_URL + "/{id}/has-previous", roomId)
            .then().statusCode(403);

        given()
            .cookies(cookies)
            .get(BASE_URL + "/{id}/participants", roomId)
            .then().statusCode(403);
    }

    // Test helpers

    private String uniqueUsername(String prefix) {
        return prefix + UUID.randomUUID()
            .toString().substring(0, 8);
    }

    private Map<String, String> registerAndLogin(String username) {
        given()
            .contentType(ContentType.JSON)
            .body(Map.of(
                "username", username,
                "email", username + "@test.com",
                "password", PASSWORD
            ))
            .post("/api/v1/auth/register")
            .then().statusCode(200);

        Response response = given()
            .contentType(ContentType.JSON)
            .body(Map.of(
                "username", username,
                "password", PASSWORD
            ))
            .post("/api/v1/auth/login");

        response.then().statusCode(200);

        return response.getCookies();
    }

    private Response joinGuest(String username) {
        Response response = given()
            .contentType(ContentType.JSON)
            .body(Map.of(
                "code", roomCode,
                "username", username
            ))
            .post(BASE_URL + "/join");

        response.then().statusCode(200);
        return response;
    }

    private void joinRegisteredUser(
            String username, Map<String, String> cookies) {

        given()
            .cookies(cookies)
            .contentType(ContentType.JSON)
            .body(Map.of(
                "code", roomCode,
                "username", username
            ))
            .post(BASE_URL + "/join")
            .then().statusCode(200);
    }

    private void addGuestTrack(String token, Track track) {
        given()
            .cookie("guestToken", token)
            .contentType(ContentType.JSON)
            .body(trackMapper.toDTO(track))
            .post(BASE_URL + "/{id}/add-as-participant", roomId)
            .then().statusCode(200);
    }

    private void addHostTrack(Track track) {
        given()
            .cookies(hostCookies)
            .contentType(ContentType.JSON)
            .body(trackMapper.toDTO(track))
            .post(BASE_URL + "/{id}/add-as-host", roomId)
            .then().statusCode(200);
    }

    private Response nextTrack() {
        return given()
            .cookies(hostCookies)
            .get(BASE_URL + "/{id}/next", roomId);
    }

    private Room getRoom() {
    return transactionTemplate.execute(status -> {
        Room room = repository.findById(roomId).orElseThrow();

        Hibernate.initialize(room.getParticipants());
        Hibernate.initialize(room.getQueue());
        Hibernate.initialize(room.getQueue().getQueue());
        Hibernate.initialize(room.getQueue().getPlaybackHistory());

        return room;
    });
}

    private RoomUser getParticipant(Room room, String username) {
        return room.getParticipants().stream()
            .filter(user -> username.equals(user.getUsername()))
            .findFirst()
            .orElseThrow();
    }
}
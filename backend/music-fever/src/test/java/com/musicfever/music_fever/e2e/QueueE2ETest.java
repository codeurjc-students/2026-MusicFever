package com.musicfever.music_fever.e2e;

import static io.restassured.RestAssured.given;
import static io.restassured.RestAssured.when;
import static org.hamcrest.Matchers.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestConstructor;

import com.musicfever.music_fever.config.PostgresTestBase;
import com.musicfever.music_fever.model.Track;
import com.musicfever.music_fever.model.UserEntity;
import com.musicfever.music_fever.model.queue.TrackQueue;
import com.musicfever.music_fever.repository.TrackQueueRepository;
import com.musicfever.music_fever.repository.TrackRepository;
import com.musicfever.music_fever.repository.UserRepository;

import io.restassured.RestAssured;
import io.restassured.http.ContentType;
import io.restassured.http.Method;
import io.restassured.response.Response;
import io.restassured.specification.RequestSpecification;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
@TestConstructor(autowireMode = TestConstructor.AutowireMode.ALL)
public class QueueE2ETest extends PostgresTestBase {

    // Repositories
    private final UserRepository userRepository;
    private final TrackRepository trackRepository;
    private final TrackQueueRepository queueRepository;

    @LocalServerPort
    int port;

    // Test Objects
    private static final String BASE_URL = "/api/v1/queues";
    private static final int TEST_OBJECTS = 3;

    String username;
    Map<String, String> cookies;
    UserEntity userTest;
    TrackQueue queueTest;
    Track[] trackTestArray;

    public QueueE2ETest(UserRepository userRepository, TrackRepository trackRepository, TrackQueueRepository queueRepository) {
        this.userRepository = userRepository;
        this.trackRepository = trackRepository;
        this.queueRepository = queueRepository;
    }

    @BeforeEach
    void setUp() {
        // Given
        RestAssured.port = port;

        username = "queue" + UUID.randomUUID().toString().substring(0, 8);
        cookies = new HashMap<>();

        Map<String, String> registerBody = Map.of("username", username, "email", username + "@gmail.com", "password", "test1234");

        csrfRequest(new HashMap<>()).contentType(ContentType.JSON).body(registerBody).post("/api/v1/auth/register").then().statusCode(200);

        Map<String, String> loginBody = Map.of("username", username, "password", "test1234");

        Response loginResponse = csrfRequest(cookies).contentType(ContentType.JSON).body(loginBody).post("/api/v1/auth/login");

        loginResponse.then().statusCode(200);
        cookies.putAll(loginResponse.getCookies());

        userTest = userRepository.findByUsername(username).orElseThrow();
        queueTest = userTest.getUserQueue();

        trackTestArray = new Track[TEST_OBJECTS];

        for (int i = 0; i < TEST_OBJECTS; i++) {
            Track track = new Track();
            track.setSpotifyId(username + "track" + i);
            track.setName("Test Track " + i);

            trackTestArray[i] = trackRepository.save(track);
        }
    }

    @AfterEach
    void cleanUp() {
        userRepository.delete(userTest);
        userRepository.flush();

        queueRepository.delete(queueTest);
        queueRepository.flush();

        trackRepository.deleteAll(List.of(trackTestArray));
    }

    /* Get User Queue */

    @Test
    @DisplayName("Get the remaining tracks in the user queue")
    public void getUserQueue_returns200_withRemainingTracks() {
        // Given
        playTrack(trackTestArray[0].getId());
        addTrack(trackTestArray[1].getId());
        addTrack(trackTestArray[2].getId());

        // When
        Response response = given().cookies(cookies).get(BASE_URL);

        // Then
        response.then().statusCode(200).body("name", contains("Test Track 1", "Test Track 2"));
    }

    @Test
    @DisplayName("Return an empty list when the user queue is empty")
    public void getUserQueue_returns200_withEmptyList() {
        // When
        Response response = given().cookies(cookies).get(BASE_URL);

        // Then
        response.then().statusCode(200).body("$", hasSize(0));
    }

    /* Play Track */

    @Test
    @DisplayName("Play the selected track and return its playback data")
    public void playTrack_returns200_withSelectedTrack() {
        // When
        Response response = csrfRequest(cookies).contentType(ContentType.JSON).body(trackTestArray[0].getId().toString()).post(BASE_URL + "/play");

        // Then
        response.then().statusCode(200).body("name", is("Test Track 0")).body("spotifyId", is(trackTestArray[0].getSpotifyId()));

        Response playingResponse = given().cookies(cookies).get(BASE_URL + "/playing");

        playingResponse.then().statusCode(200).body("name", is("Test Track 0")).body("spotifyId", is(trackTestArray[0].getSpotifyId()));
    }

    @Test
    @DisplayName("Return not found when the selected track does not exist")
    public void playTrack_returns404_whenTrackDoesNotExist() {
        // When
        Response response = csrfRequest(cookies).contentType(ContentType.JSON).body(String.valueOf(Long.MAX_VALUE)).post(BASE_URL + "/play");

        // Then
        response.then().statusCode(404);
    }

    /* Next Track */

    @Test
    @DisplayName("Advance to the next track in the queue")
    public void getNextTrack_returns200_withNextSong() {
        // Given
        playTrack(trackTestArray[0].getId());
        addTrack(trackTestArray[1].getId());

        // When
        Response response = csrfRequest(cookies).post(BASE_URL + "/next");

        // Then
        response.then().statusCode(200).body("name", is("Test Track 1")).body("spotifyId", is(trackTestArray[1].getSpotifyId()));
    }

    @Test
    @DisplayName("Return no content when the queue finishes")
    public void getNextTrack_returns204_whenQueueFinishes() {
        // Given
        playTrack(trackTestArray[0].getId());

        // When
        Response response = csrfRequest(cookies).post(BASE_URL + "/next");

        // Then
        response.then().statusCode(204);
    }

    /* Previous Track */

    @Test
    @DisplayName("Check whether the user can return to a previous track")
    public void hasPrevious_returnsCorrectValue() {
        // Given
        playTrack(trackTestArray[0].getId());
        addTrack(trackTestArray[1].getId());

        // When
        Response initialResponse = given().cookies(cookies).get(BASE_URL + "/has-previous");

        csrfRequest(cookies).post(BASE_URL + "/next").then().statusCode(200);

        Response nextResponse = given().cookies(cookies).get(BASE_URL + "/has-previous");

        // Then
        initialResponse.then().statusCode(200).body(equalTo("false"));
        nextResponse.then().statusCode(200).body(equalTo("true"));
    }

    @Test
    @DisplayName("Return to the previous track in the queue")
    public void getPreviousTrack_returns200_withPreviousSong() {
        // Given
        playTrack(trackTestArray[0].getId());
        addTrack(trackTestArray[1].getId());

        csrfRequest(cookies).post(BASE_URL + "/next").then().statusCode(200);

        // When
        Response response = csrfRequest(cookies).post(BASE_URL + "/previous");

        // Then
        response.then().statusCode(200).body("name", is("Test Track 0")).body("spotifyId", is(trackTestArray[0].getSpotifyId()));
    }

    @Test
    @DisplayName("Return no content when there is no previous track")
    public void getPreviousTrack_returns204_whenQueueIsEmpty() {
        // When
        Response response = csrfRequest(cookies).post(BASE_URL + "/previous");

        // Then
        response.then().statusCode(204);
    }

    /* Add Track */

    @Test
    @DisplayName("Add a track to the end of the user queue")
    public void addTrackToQueue_returns200_andUpdatesQueue() {
        // Given
        playTrack(trackTestArray[0].getId());

        // When
        Response response = addTrack(trackTestArray[1].getId());

        // Then
        response.then().statusCode(200);

        Response queueResponse = given().cookies(cookies).get(BASE_URL);

        queueResponse.then().statusCode(200).body("name", contains("Test Track 1"));
    }

    @Test
    @DisplayName("Return not found when adding a non-existing track")
    public void addTrackToQueue_returns404_whenTrackDoesNotExist() {
        // When
        Response response = csrfRequest(cookies).contentType(ContentType.JSON).body(String.valueOf(Long.MAX_VALUE)).post(BASE_URL + "/add");

        // Then
        response.then().statusCode(404);
    }

    @Test
    @DisplayName("Add a track to the beginning of the remaining queue")
    public void addNextTrackToQueue_returns200_withCorrectOrder() {
        // Given
        playTrack(trackTestArray[0].getId());
        addTrack(trackTestArray[1].getId());

        // When
        Response response = csrfRequest(cookies).contentType(ContentType.JSON).body(trackTestArray[2].getId().toString()).post(BASE_URL + "/add-first");

        // Then
        response.then().statusCode(200);

        Response queueResponse = given().cookies(cookies).get(BASE_URL);

        queueResponse.then().statusCode(200).body("name", contains("Test Track 2", "Test Track 1"));
    }

    @Test
    @DisplayName("Return not found when adding a non-existing track as next")
    public void addNextTrackToQueue_returns404_whenTrackDoesNotExist() {
        // When
        Response response = csrfRequest(cookies).contentType(ContentType.JSON).body(String.valueOf(Long.MAX_VALUE)).post(BASE_URL + "/add-first");

        // Then
        response.then().statusCode(404);
    }

    /* Currently Playing */

    @Test
    @DisplayName("Get the currently playing track and its Spotify ID")
    public void getTrackPlaying_returns200_withCurrentTrack() {
        // Given
        playTrack(trackTestArray[0].getId());

        // When
        Response response = given().cookies(cookies).get(BASE_URL + "/playing");

        // Then
        response.then().statusCode(200).body("name", is("Test Track 0")).body("spotifyId", is(trackTestArray[0].getSpotifyId()));
    }

    @Test
    @DisplayName("Return no content when there is no currently playing track")
    public void getTrackPlaying_returns204_whenQueueIsEmpty() {
        // When
        Response response = given().cookies(cookies).get(BASE_URL + "/playing");

        // Then
        response.then().statusCode(204);
    }

    /* Delete Queue */

    @Test
    @DisplayName("Clear the remaining queue while preserving the currently playing track")
    public void deleteQueue_returns204_andPreservesCurrentTrack() {
        // Given
        playTrack(trackTestArray[0].getId());
        addTrack(trackTestArray[1].getId());
        addTrack(trackTestArray[2].getId());

        // When
        Response response = csrfRequest(cookies).delete(BASE_URL);

        // Then
        response.then().statusCode(204);

        Response queueResponse = given().cookies(cookies).get(BASE_URL);

        queueResponse.then().statusCode(200).body("$", hasSize(0));

        Response playingResponse = given().cookies(cookies).get(BASE_URL + "/playing");

        playingResponse.then().statusCode(200).body("name", is("Test Track 0")).body("spotifyId", is(trackTestArray[0].getSpotifyId()));
    }

    /* HTTP Methods */

    @ParameterizedTest
    @ValueSource(strings = {"/next", "/previous"})
    @DisplayName("Reject GET requests to playback navigation endpoints")
    void queueNavigation_givenGetRequest_returns405(String endpoint) {
        // When
        Response response = given().cookies(cookies).get(BASE_URL + endpoint);

        // Then
        response.then().statusCode(405);
    }

    /* Authentication */

    @Test
    @DisplayName("Reject queue requests from unauthenticated users")
    public void getUserQueue_returns401_withoutAuthentication() {
        // When
        Response response = when().get(BASE_URL);

        // Then
        response.then().statusCode(401);
    }

    @ParameterizedTest
    @CsvSource({
        "GET, /playing",
        "GET, /has-previous",
        "POST, /play",
        "POST, /next",
        "POST, /previous",
        "POST, /add",
        "POST, /add-first",
        "DELETE, ''"
    })
    @DisplayName("Reject queue operations from unauthenticated users")
    void queueEndpoint_givenUnauthenticatedUser_returns401(Method method, String endpoint) {
        // Given
        RequestSpecification request = csrfRequest(new HashMap<>());

        // When
        Response response = request.request(method, BASE_URL + endpoint);

        // Then
        response.then().statusCode(401);
    }

    /* CSRF Protection */

    @ParameterizedTest
    @CsvSource({
        "POST, /play",
        "POST, /next",
        "POST, /previous",
        "POST, /add",
        "POST, /add-first",
        "DELETE, ''"
    })
    @DisplayName("Reject queue modifications without a valid CSRF token")
    void queueModification_givenMissingCsrfToken_returns403(Method method, String endpoint) {
        // When
        Response response = given().cookies(cookies).request(method, BASE_URL + endpoint);

        // Then
        response.then().statusCode(403);
    }

    /* Auxiliary Methods */

    private RequestSpecification csrfRequest(Map<String, String> requestCookies) {
        Response response = given().cookies(requestCookies).get("/api/v1/auth/csrf");

        response.then().statusCode(200);

        requestCookies.putAll(response.getCookies());

        String token = response.jsonPath().getString("token");
        String headerName = response.jsonPath().getString("headerName");

        return given().cookies(requestCookies).header(headerName, token);
    }

    private Response playTrack(Long id) {
        Response response = csrfRequest(cookies).contentType(ContentType.JSON).body(id.toString()).post(BASE_URL + "/play");

        response.then().statusCode(200);

        return response;
    }

    private Response addTrack(Long id) {
        Response response = csrfRequest(cookies).contentType(ContentType.JSON).body(id.toString()).post(BASE_URL + "/add");

        response.then().statusCode(200);

        return response;
    }
}
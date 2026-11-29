package com.musicfever.music_fever.e2e;


import static io.restassured.RestAssured.given;
import static io.restassured.RestAssured.when;
import static org.hamcrest.Matchers.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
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
import io.restassured.response.Response;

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

    public QueueE2ETest(
            UserRepository userRepository,
            TrackRepository trackRepository,
            TrackQueueRepository queueRepository) {

        this.userRepository = userRepository;
        this.trackRepository = trackRepository;
        this.queueRepository = queueRepository;
    }

    @BeforeEach
    void setUp() {
        // Given
        RestAssured.port = port;

        username = "queue" + UUID.randomUUID().toString().substring(0, 8);

        given()
            .contentType(ContentType.JSON)
            .body(Map.of(
                "username", username,
                "email", username + "@gmail.com",
                "password", "test1234"
            ))
            .when()
            .post("/api/v1/auth/register")
            .then()
            .statusCode(200);

        Response loginResponse = given()
            .contentType(ContentType.JSON)
            .body(Map.of(
                "username", username,
                "password", "test1234"
            ))
            .when()
            .post("/api/v1/auth/login");

        loginResponse.then().statusCode(200);
        cookies = loginResponse.getCookies();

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

    @Test
    public void getUserQueue_returns200_withRemainingTracks() {
        // Given
        playTrack(trackTestArray[0].getId());
        addTrack(trackTestArray[1].getId());
        addTrack(trackTestArray[2].getId());

        // When
        Response response = given()
            .cookies(cookies)
            .get(BASE_URL);

        // Then
        response.then().statusCode(200)
            .body("name", contains("Test Track 1", "Test Track 2"));
    }

    @Test
    public void getUserQueue_returns200_withEmptyList() {
        Response response = given()
            .cookies(cookies)
            .get(BASE_URL);

        response.then().statusCode(200)
            .body("$", hasSize(0));
    }

    @Test
    public void playTrack_returns200_withSelectedTrack() {
        // When
        Response response = given()
            .cookies(cookies)
            .contentType(ContentType.JSON)
            .body(trackTestArray[0].getId().toString())
            .post(BASE_URL + "/play");

        // Then
        response.then().statusCode(200)
            .body("name", is("Test Track 0"));

        Response playingResponse = given()
            .cookies(cookies)
            .get(BASE_URL + "/playing");

        playingResponse.then().statusCode(200)
            .body("name", is("Test Track 0"));
    }

    @Test
    public void playTrack_returns404_whenTrackDoesNotExist() {
        Response response = given()
            .cookies(cookies)
            .contentType(ContentType.JSON)
            .body(String.valueOf(Long.MAX_VALUE))
            .post(BASE_URL + "/play");

        response.then().statusCode(404);
    }

    @Test
    public void getNextTrack_returns200_withNextSong() {
        // Given
        playTrack(trackTestArray[0].getId());
        addTrack(trackTestArray[1].getId());

        // When
        Response response = given()
            .cookies(cookies)
            .get(BASE_URL + "/next");

        // Then
        response.then().statusCode(200)
            .body("name", is("Test Track 1"));
    }

    @Test
    public void getNextTrack_returns204_whenQueueFinishes() {
        // Given
        playTrack(trackTestArray[0].getId());

        // When
        Response response = given()
            .cookies(cookies)
            .get(BASE_URL + "/next");

        // Then
        response.then().statusCode(204);
    }

    @Test
    public void hasPrevious_returnsCorrectValue() {
        // Given
        playTrack(trackTestArray[0].getId());
        addTrack(trackTestArray[1].getId());

        // When
        Response initialResponse = given()
            .cookies(cookies)
            .get(BASE_URL + "/has-previous");

        given()
            .cookies(cookies)
            .get(BASE_URL + "/next")
            .then().statusCode(200);

        Response nextResponse = given()
            .cookies(cookies)
            .get(BASE_URL + "/has-previous");

        // Then
        initialResponse.then().statusCode(200)
            .body(equalTo("false"));

        nextResponse.then().statusCode(200)
            .body(equalTo("true"));
    }

    @Test
    public void getPreviousTrack_returns200_withPreviousSong() {
        // Given
        playTrack(trackTestArray[0].getId());
        addTrack(trackTestArray[1].getId());

        given()
            .cookies(cookies)
            .get(BASE_URL + "/next")
            .then().statusCode(200);

        // When
        Response response = given()
            .cookies(cookies)
            .get(BASE_URL + "/previous");

        // Then
        response.then().statusCode(200)
            .body("name", is("Test Track 0"));
    }

    @Test
    public void getPreviousTrack_returns204_whenQueueIsEmpty() {
        Response response = given()
            .cookies(cookies)
            .get(BASE_URL + "/previous");

        response.then().statusCode(204);
    }

    @Test
    public void addTrackToQueue_returns200_andUpdatesQueue() {
        // Given
        playTrack(trackTestArray[0].getId());

        // When
        Response response = addTrack(trackTestArray[1].getId());

        // Then
        response.then().statusCode(200);

        Response queueResponse = given()
            .cookies(cookies)
            .get(BASE_URL);

        queueResponse.then().statusCode(200)
            .body("name", contains("Test Track 1"));
    }

    @Test
    public void addTrackToQueue_returns404_whenTrackDoesNotExist() {
        Response response = given()
            .cookies(cookies)
            .contentType(ContentType.JSON)
            .body(String.valueOf(Long.MAX_VALUE))
            .post(BASE_URL + "/add");

        response.then().statusCode(404);
    }

    @Test
    public void addNextTrackToQueue_returns200_withCorrectOrder() {
        // Given
        playTrack(trackTestArray[0].getId());
        addTrack(trackTestArray[1].getId());

        // When
        Response response = given()
            .cookies(cookies)
            .contentType(ContentType.JSON)
            .body(trackTestArray[2].getId().toString())
            .post(BASE_URL + "/add-first");

        // Then
        response.then().statusCode(200);

        Response queueResponse = given()
            .cookies(cookies)
            .get(BASE_URL);

        queueResponse.then().statusCode(200)
            .body("name", contains("Test Track 2", "Test Track 1"));
    }

    @Test
    public void addNextTrackToQueue_returns404_whenTrackDoesNotExist() {
        Response response = given()
            .cookies(cookies)
            .contentType(ContentType.JSON)
            .body(String.valueOf(Long.MAX_VALUE))
            .post(BASE_URL + "/add-first");

        response.then().statusCode(404);
    }

    @Test
    public void getTrackPlaying_returns200_withCurrentTrack() {
        // Given
        playTrack(trackTestArray[0].getId());

        // When
        Response response = given()
            .cookies(cookies)
            .get(BASE_URL + "/playing");

        // Then
        response.then().statusCode(200)
            .body("name", is("Test Track 0"));
    }

    @Test
    public void getTrackPlaying_returns204_whenQueueIsEmpty() {
        Response response = given()
            .cookies(cookies)
            .get(BASE_URL + "/playing");

        response.then().statusCode(204);
    }

    @Test
    public void deleteQueue_returns204_andPreservesCurrentTrack() {
        // Given
        playTrack(trackTestArray[0].getId());
        addTrack(trackTestArray[1].getId());
        addTrack(trackTestArray[2].getId());

        // When
        Response response = given()
            .cookies(cookies)
            .delete(BASE_URL);

        // Then
        response.then().statusCode(204);

        Response queueResponse = given()
            .cookies(cookies)
            .get(BASE_URL);

        queueResponse.then().statusCode(200)
            .body("$", hasSize(0));

        Response playingResponse = given()
            .cookies(cookies)
            .get(BASE_URL + "/playing");

        playingResponse.then().statusCode(200)
            .body("name", is("Test Track 0"));
    }

    @Test
    public void getUserQueue_returns401_withoutAuthentication() {
        Response response = when().get(BASE_URL);

        response.then().statusCode(401);
    }

    private Response playTrack(Long id) {
        return given()
            .cookies(cookies)
            .contentType(ContentType.JSON)
            .body(id.toString())
            .post(BASE_URL + "/play");
    }

    private Response addTrack(Long id) {
        return given()
            .cookies(cookies)
            .contentType(ContentType.JSON)
            .body(id.toString())
            .post(BASE_URL + "/add");
    }
}
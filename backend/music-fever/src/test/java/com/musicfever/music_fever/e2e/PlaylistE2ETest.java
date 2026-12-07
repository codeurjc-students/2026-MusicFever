package com.musicfever.music_fever.e2e;


import static io.restassured.RestAssured.given;
import static io.restassured.RestAssured.when;
import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;

import java.time.LocalDate;
import java.util.ArrayList;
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
import com.musicfever.music_fever.dto.playlist.PlaylistDTO;
import com.musicfever.music_fever.dto.track.TrackDTO;
import com.musicfever.music_fever.mapper.model.TrackMapper;
import com.musicfever.music_fever.model.Image;
import com.musicfever.music_fever.model.Playlist;
import com.musicfever.music_fever.model.Track;
import com.musicfever.music_fever.model.UserEntity;
import com.musicfever.music_fever.model.queue.TrackQueue;
import com.musicfever.music_fever.repository.PlaylistRepository;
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
public class PlaylistE2ETest extends PostgresTestBase {

    // Repositories and tools
    private final PlaylistRepository repository;
    private final UserRepository userRepository;
    private final TrackRepository trackRepository;
    private final TrackQueueRepository queueRepository;
    private final TrackMapper trackMapper;

    @LocalServerPort
    int port;

    // Test Objects
    private static final String BASE_URL = "/api/v1/playlists";
    private static final String PASSWORD = "test1234";

    String username;
    Map<String, String> cookies;
    UserEntity userTest;
    UserEntity adminTest;
    TrackQueue adminQueue;
    Track[] tracksTest;
    Playlist playlistTest;
    Playlist emptyPlaylistTest;
    Playlist globalPlaylistTest;

    public PlaylistE2ETest(
            PlaylistRepository repository,
            UserRepository userRepository,
            TrackRepository trackRepository,
            TrackQueueRepository queueRepository,
            TrackMapper trackMapper) {

        this.repository = repository;
        this.userRepository = userRepository;
        this.trackRepository = trackRepository;
        this.queueRepository = queueRepository;
        this.trackMapper = trackMapper;
    }

    @BeforeEach
    void setUp() {
        // Given
        RestAssured.port = port;

        username = "playlist" + UUID.randomUUID().toString().substring(0, 8);
        String email = username + "@gmail.com";

        given()
            .contentType(ContentType.JSON)
            .body(Map.of(
                "username", username,
                "email", email,
                "password", PASSWORD
            ))
            .when()
            .post("/api/v1/auth/register")
            .then()
            .statusCode(200);

        Response loginResponse = given()
            .contentType(ContentType.JSON)
            .body(Map.of("username", username, "password", PASSWORD))
            .when()
            .post("/api/v1/auth/login");

        loginResponse.then().statusCode(200);
        cookies = loginResponse.getCookies();

        userTest = userRepository.findByUsername(username).orElseThrow();

        adminQueue = queueRepository.save(new TrackQueue());

        adminTest = new UserEntity(
            username + "admin",
            PASSWORD,
            username + "admin@gmail.com"
        );
        adminTest.setRoles(List.of("ADMIN"));
        adminTest.setUserQueue(adminQueue);
        adminTest = userRepository.save(adminTest);

        tracksTest = new Track[3];

        for (int i = 0; i < tracksTest.length; i++) {
            Track track = new Track();
            track.setSpotifyId(username + "track" + i);
            track.setName("Test Track " + i);
            tracksTest[i] = trackRepository.save(track);
        }

        playlistTest = createPlaylist(
            "Test Playlist",
            userTest,
            new ArrayList<>(List.of(tracksTest[0], tracksTest[1]))
        );

        emptyPlaylistTest = createPlaylist(
            "Empty Playlist",
            userTest,
            new ArrayList<>()
        );

        globalPlaylistTest = createPlaylist(
            "Global Playlist",
            adminTest,
            new ArrayList<>()
        );
    }

    @AfterEach
    void cleanUp() {
        List<Playlist> userPlaylists = repository
            .findByUser_UsernameOrderByCreationDateDesc(
                username, org.springframework.data.domain.Pageable.unpaged()
            ).getContent();

        List<Playlist> adminPlaylists = repository
            .findByUser_UsernameOrderByCreationDateDesc(
                adminTest.getUsername(),
                org.springframework.data.domain.Pageable.unpaged()
            ).getContent();

        repository.deleteAll(userPlaylists);
        repository.deleteAll(adminPlaylists);
        repository.flush();

        trackRepository.deleteAll(List.of(tracksTest));
        trackRepository.flush();

        userRepository.delete(userTest);
        userRepository.delete(adminTest);
        userRepository.flush();

        queueRepository.delete(userTest.getUserQueue());
        queueRepository.delete(adminQueue);
    }

    @Test
    public void getUserPlaylists_returns200_withExpectedPlaylists() {
        Response response = given()
            .cookies(cookies)
            .get(BASE_URL + "/me");

        response.then().statusCode(200)
            .body("totalElements", is(2))
            .body("content.name", hasItems(
                "Test Playlist", "Empty Playlist"
            ));
    }

    @Test
    public void getGlobalPlaylists_returns200_withAdminPlaylists() {
        Response response = given()
            .cookies(cookies)
            .get(BASE_URL + "/global");

        response.then().statusCode(200)
            .body("content.name", hasItem("Global Playlist"));
    }

    @Test
    public void getPlaylist_returns200_withExpectedData() {
        Response response = given()
            .cookies(cookies)
            .get(BASE_URL + "/{id}", playlistTest.getId());

        response.then().statusCode(200)
            .body("name", is("Test Playlist"))
            .body("description", is("Test Description"))
            .body("size", is(2))
            .body("tracks.name", contains("Test Track 0", "Test Track 1"));
    }

    @Test
    public void addPlaylist_returns201_andPersistsPlaylist() {
        // Given
        PlaylistDTO dto = createDTO(
            "New Playlist",
            "New Description",
            List.of(tracksTest[2])
        );

        // When
        Response response = given()
            .cookies(cookies)
            .contentType(ContentType.JSON)
            .body(dto)
            .when()
            .post(BASE_URL);

        // Then
        response.then().statusCode(201);

        Response getResponse = given()
            .cookies(cookies)
            .get(BASE_URL + "/me");

        getResponse.then().statusCode(200)
            .body("totalElements", is(3))
            .body("content.name", hasItem("New Playlist"));

        List<Playlist> saved = repository
            .findByUser_UsernameOrderByCreationDateDesc(
                username, org.springframework.data.domain.Pageable.unpaged()
            ).getContent();

        Playlist newPlaylist = saved.stream()
            .filter(playlist -> playlist.getName().equals("New Playlist"))
            .findFirst()
            .orElseThrow();

        assertEquals("New Description", newPlaylist.getDescription());
        assertEquals(1, newPlaylist.getSize());
    }

    @Test
    public void modifyPlaylist_returns200_withUpdatedData() {
        // Given
        PlaylistDTO dto = createDTO(
            "Updated Playlist",
            "Updated Description",
            List.of(tracksTest[2])
        );

        // When
        Response response = given()
            .cookies(cookies)
            .contentType(ContentType.JSON)
            .body(dto)
            .when()
            .put(BASE_URL + "/{id}", playlistTest.getId());

        // Then
        response.then().statusCode(200);

        Response getResponse = given()
            .cookies(cookies)
            .get(BASE_URL + "/{id}", playlistTest.getId());

        getResponse.then().statusCode(200)
            .body("name", is("Updated Playlist"))
            .body("description", is("Updated Description"))
            .body("size", is(1))
            .body("tracks.name", contains("Test Track 2"));
    }

    @Test
    public void deletePlaylist_returns200_andRemovesPlaylist() {
        // When
        Response response = given()
            .cookies(cookies)
            .delete(BASE_URL + "/{id}", playlistTest.getId());

        // Then
        response.then().statusCode(200);

        assertTrue(repository.findById(playlistTest.getId()).isEmpty());
    }

    @Test
    public void addSongToPlaylist_returns200_withUpdatedTracklist() {
        // When
        Response response = given()
            .cookies(cookies)
            .post(
                BASE_URL + "/{id}/add/{trackId}",
                playlistTest.getId(),
                tracksTest[2].getId()
            );

        // Then
        response.then().statusCode(200);

        Response getResponse = given()
            .cookies(cookies)
            .get(BASE_URL + "/{id}", playlistTest.getId());

        getResponse.then().statusCode(200)
            .body("size", is(3))
            .body("tracks.name", hasItems(
                "Test Track 0", "Test Track 1", "Test Track 2"
            ));
    }

    @Test
    public void playPlaylist_returns200_andUpdatesUserQueue() {
        // When
        Response response = given()
            .cookies(cookies)
            .post(BASE_URL + "/{id}/play", playlistTest.getId());

        // Then
        response.then().statusCode(200)
            .body("name", is("Test Track 0"));

        Response queueResponse = given()
            .cookies(cookies)
            .get("/api/v1/queues");

        queueResponse.then().statusCode(200)
            .body("name", contains("Test Track 1"));
    }

    @Test
    public void playPlaylist_returnsEmptyResponse_whenPlaylistIsEmpty() {
        Response response = given()
            .cookies(cookies)
            .post(BASE_URL + "/{id}/play", emptyPlaylistTest.getId());

        response.then().statusCode(200);
        assertTrue(response.getBody().asString().isBlank());
    }

    @Test
    public void getPlaylist_returns409_whenPlaylistDoesNotExist() {
        Response response = given()
            .cookies(cookies)
            .get(BASE_URL + "/{id}", Long.MAX_VALUE);

        response.then().statusCode(404);
    }

    @Test
    public void getPlaylist_returns409_whenPlaylistBelongsToAnotherUser() {
        Response response = given()
            .cookies(cookies)
            .get(BASE_URL + "/{id}", globalPlaylistTest.getId());

        response.then().statusCode(404);
    }

    @Test
    public void getUserPlaylists_returns401_withoutAuthentication() {
        Response response = when().get(BASE_URL + "/me");

        response.then().statusCode(401);
    }

    private Playlist createPlaylist(
            String name, UserEntity user, List<Track> tracks) {

        Playlist playlist = new Playlist();
        playlist.setName(name);
        playlist.setDescription("Test Description");
        playlist.setCreationDate(LocalDate.now());

        Image image = new Image();
        image.setUrl("https://example.com/image.png");

        playlist.setImage(image);
        playlist.setTracks(tracks);
        playlist.setUser(user);

        return repository.save(playlist);
    }

    private PlaylistDTO createDTO(
            String name, String description, List<Track> tracks) {

        Image image = new Image();
        image.setUrl("https://example.com/updated.png");

        List<TrackDTO> trackDTOs = tracks.stream()
            .map(trackMapper::toDTO)
            .toList();

        return new PlaylistDTO(
            null,
            name,
            description,
            null,
            tracks.size(),
            image,
            trackDTOs
        );
    }
}
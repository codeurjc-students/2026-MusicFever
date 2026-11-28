package com.musicfever.music_fever.integration.repository;


import static org.junit.jupiter.api.Assertions.*;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.EntityManager;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestConstructor;
import org.springframework.transaction.annotation.Transactional;

import com.musicfever.music_fever.config.PostgresTestBase;
import com.musicfever.music_fever.dto.playlist.PlaylistDTO;
import com.musicfever.music_fever.dto.track.TrackDTO;
import com.musicfever.music_fever.dto.track.TrackDisplayDTO;
import com.musicfever.music_fever.exception.PlaylistNotFoundException;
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
import com.musicfever.music_fever.service.PlaylistService;

@ActiveProfiles("test")
@SpringBootTest
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
@TestConstructor(autowireMode = TestConstructor.AutowireMode.ALL)
@Transactional
public class PlaylistIntegrationTest extends PostgresTestBase {

    // Services and repositories
    private final PlaylistService service;
    private final PlaylistRepository repository;
    private final UserRepository userRepository;
    private final TrackRepository trackRepository;
    private final TrackQueueRepository queueRepository;
    private final TrackMapper trackMapper;
    private final EntityManager entityManager;

    // Test Objects
    private static final int TEST_OBJECTS = 3;

    UserEntity userTest;
    UserEntity adminTest;
    Playlist[] playlistTestArray;
    Track[] trackTestArray;
    Pageable pageable = PageRequest.of(0, 10);

    public PlaylistIntegrationTest(
            PlaylistService service,
            PlaylistRepository repository,
            UserRepository userRepository,
            TrackRepository trackRepository,
            TrackQueueRepository queueRepository,
            TrackMapper trackMapper,
            EntityManager entityManager) {

        this.service = service;
        this.repository = repository;
        this.userRepository = userRepository;
        this.trackRepository = trackRepository;
        this.queueRepository = queueRepository;
        this.trackMapper = trackMapper;
        this.entityManager = entityManager;
    }

    @BeforeEach
    void setup(){
        // Given
        TrackQueue userQueue = queueRepository.save(new TrackQueue());
        TrackQueue adminQueue = queueRepository.save(new TrackQueue());

        userTest = new UserEntity(
            "TestUser", "pass1", "testuser@gmail.com"
        );
        userTest.setUserQueue(userQueue);
        userTest = userRepository.save(userTest);

        adminTest = new UserEntity(
            "TestAdmin", "pass2", "testadmin@gmail.com"
        );
        adminTest.setRoles(List.of("ADMIN"));
        adminTest.setUserQueue(adminQueue);
        adminTest = userRepository.save(adminTest);

        trackTestArray = new Track[TEST_OBJECTS];

        for (int i = 0; i < TEST_OBJECTS; i++){
            Track track = new Track();
            track.setSpotifyId("Spotify Track " + i);
            track.setName("Test Track " + i);

            trackTestArray[i] = trackRepository.save(track);
        }

        playlistTestArray = new Playlist[TEST_OBJECTS];

        for (int i = 0; i < TEST_OBJECTS; i++){
            Playlist playlist = new Playlist();
            playlist.setName("Test Playlist " + i);
            playlist.setDescription("Test Description " + i);
            playlist.setCreationDate(LocalDate.now().minusDays(i));
            playlist.setUser(userTest);
            playlist.setTracks(new ArrayList<>(List.of(trackTestArray[0])));

            Image image = new Image();
            image.setUrl("Test Image " + i);
            playlist.setImage(image);

            playlistTestArray[i] = repository.save(playlist);
        }

        Playlist globalPlaylist = new Playlist();
        globalPlaylist.setName("Global Playlist");
        globalPlaylist.setCreationDate(LocalDate.now());
        globalPlaylist.setUser(adminTest);
        globalPlaylist.setTracks(new ArrayList<>());
        repository.save(globalPlaylist);

        entityManager.flush();
        entityManager.clear();
    }

    @Test
    @DisplayName("Get user playlists ordered by creation date")
    void getUserPlaylistsTest(){
        // When
        Page<PlaylistDTO> results =
            this.service.getUserPlaylists(userTest, pageable);

        // Then
        assertEquals(TEST_OBJECTS, results.getTotalElements());

        for (int i = 0; i < TEST_OBJECTS; i++){
            assertEquals(
                playlistTestArray[i].getName(),
                results.getContent().get(i).name()
            );
        }
    }

    @Test
    @DisplayName("Get global playlists belonging to administrators")
    void getGlobalPlaylistsTest(){
        // When
        Page<PlaylistDTO> results =
            this.service.getGlobalPlaylists(pageable);

        // Then
        assertEquals(1, results.getTotalElements());
        assertEquals("Global Playlist", results.getContent().get(0).name());
    }

    @Test
    @DisplayName("Create and persist a playlist with its tracks")
    void addPlaylist_givenAPlaylistDTO(){
        // Given
        Image image = new Image();
        image.setUrl("New Image");

        TrackDTO trackDTO = trackMapper.toDTO(trackTestArray[1]);

        PlaylistDTO dto = new PlaylistDTO(
            null,
            "New Playlist",
            "New Description",
            null,
            1,
            image,
            List.of(trackDTO)
        );

        // When
        this.service.addPlaylist(userTest, dto);

        entityManager.flush();
        entityManager.clear();

        Page<Playlist> results =
            repository.findByUser_UsernameOrderByCreationDateDesc(
                userTest.getUsername(), pageable
            );

        Playlist saved = results.getContent().stream()
            .filter(playlist -> playlist.getName().equals("New Playlist"))
            .findFirst()
            .orElseThrow();

        // Then
        assertEquals("New Playlist", saved.getName());
        assertEquals("New Description", saved.getDescription());
        assertEquals(LocalDate.now(), saved.getCreationDate());
        assertEquals("New Image", saved.getImage().getUrl());
        assertEquals(userTest.getId(), saved.getUser().getId());
        assertEquals(1, saved.getSize());
        assertEquals(trackTestArray[1].getId(), saved.getTracks().get(0).getId());
    }

    @ParameterizedTest
    @ValueSource(booleans = {true, false})
    @DisplayName("Modify and persist a playlist with or without changing its image")
    void modifyPlaylist_givenAPlaylistDTO(boolean changeImage){
        // Given
        Playlist playlist = playlistTestArray[0];
        String imageUrl = changeImage
            ? "Updated Image"
            : playlist.getImage().getUrl();

        Image image = new Image();
        image.setUrl(imageUrl);

        PlaylistDTO dto = new PlaylistDTO(
            playlist.getId(),
            "Updated Playlist",
            "Updated Description",
            playlist.getCreationDate(),
            1,
            image,
            List.of(trackMapper.toDTO(trackTestArray[1]))
        );

        // When
        this.service.modifyPlaylist(userTest, playlist.getId(), dto);

        entityManager.flush();
        entityManager.clear();

        Playlist saved = repository.findById(playlist.getId()).orElseThrow();

        // Then
        assertEquals("Updated Playlist", saved.getName());
        assertEquals("Updated Description", saved.getDescription());
        assertEquals(imageUrl, saved.getImage().getUrl());
        assertEquals(1, saved.getSize());
        assertEquals(trackTestArray[1].getId(), saved.getTracks().get(0).getId());
    }

    @Test
    @DisplayName("Delete an existing playlist from the repository")
    void deletePlaylist_givenAnExistingPlaylist(){
        // Given
        Long id = playlistTestArray[0].getId();

        // When
        this.service.deletePlaylist(userTest, id);

        entityManager.flush();
        entityManager.clear();

        // Then
        assertTrue(repository.findById(id).isEmpty());
        assertEquals(TEST_OBJECTS - 1,
            repository.findByUser_UsernameOrderByCreationDateDesc(
                userTest.getUsername(), pageable
            ).getTotalElements());
    }

    @Test
    @DisplayName("Get a playlist belonging to the active user")
    void getPlaylist_givenAnExistingPlaylist(){
        // When
        PlaylistDTO result =
            this.service.getPlaylist(userTest, playlistTestArray[0].getId());

        // Then
        assertEquals(playlistTestArray[0].getId(), result.id());
        assertEquals(playlistTestArray[0].getName(), result.name());
        assertEquals(playlistTestArray[0].getDescription(), result.description());
        assertEquals(1, result.size());
        assertEquals(trackTestArray[0].getId(), result.tracks().get(0).id());
    }

    @Test
    @DisplayName("Play a playlist and persist its tracks in the user queue")
    void playPlaylist_givenANonEmptyPlaylist(){
        // Given
        UserEntity activeUser =
            userRepository.findById(userTest.getId()).orElseThrow();

        // When
        TrackDisplayDTO result = this.service.playPlaylist(
            activeUser, playlistTestArray[0].getId()
        );

        entityManager.flush();
        entityManager.clear();

        UserEntity saved =
            userRepository.findById(userTest.getId()).orElseThrow();

        // Then
        assertNotNull(result);
        assertEquals(trackTestArray[0].getName(), result.name());
        assertEquals(trackTestArray[0].getId(), saved.getUserQueue().front());
        assertTrue(saved.getUserQueue().getQueue().isEmpty());
    }

    @Test
    @DisplayName("Return null when playing an empty playlist")
    void playPlaylist_givenAnEmptyPlaylist(){
        // Given
        Playlist playlist = repository.findById(
            playlistTestArray[0].getId()
        ).orElseThrow();

        playlist.setTracks(new ArrayList<>());
        repository.save(playlist);

        UserEntity activeUser =
            userRepository.findById(userTest.getId()).orElseThrow();

        // When
        TrackDisplayDTO result =
            this.service.playPlaylist(activeUser, playlist.getId());

        // Then
        assertNull(result);
        assertTrue(activeUser.getUserQueue().isEmpty());
    }

    @Test
    @DisplayName("Add a track to an existing playlist and persist the changes")
    void addSongToPlaylist_givenAnExistingTrack(){
        // Given
        Long playlistId = playlistTestArray[0].getId();
        Long trackId = trackTestArray[1].getId();

        // When
        this.service.addSongToPlaylist(userTest, playlistId, trackId);

        entityManager.flush();
        entityManager.clear();

        Playlist saved = repository.findById(playlistId).orElseThrow();

        // Then
        assertEquals(2, saved.getSize());
        assertEquals(2, saved.getTracks().size());
        assertEquals(trackTestArray[0].getId(), saved.getTracks().get(0).getId());
        assertEquals(trackId, saved.getTracks().get(1).getId());
    }

    @ParameterizedTest
    @ValueSource(strings = {
        "modify", "delete", "get", "play", "addTrack"
    })
    @DisplayName("Throw an exception when the requested playlist does not exist")
    void playlistNotFoundTest(String operation){
        // Given
        Long id = Long.MAX_VALUE;

        Image image = new Image();
        image.setUrl("Test Image");

        PlaylistDTO dto = new PlaylistDTO(
            id, "Test Playlist", "Test Description",
            LocalDate.now(), 0, image, List.of()
        );

        // When / Then
        assertThrows(PlaylistNotFoundException.class, () -> {
            switch (operation){
                case "modify" ->
                    this.service.modifyPlaylist(userTest, id, dto);
                case "delete" ->
                    this.service.deletePlaylist(userTest, id);
                case "get" ->
                    this.service.getPlaylist(userTest, id);
                case "play" ->
                    this.service.playPlaylist(userTest, id);
                case "addTrack" ->
                    this.service.addSongToPlaylist(
                        userTest, id, trackTestArray[0].getId()
                    );
            }
        });
    }
}
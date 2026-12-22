package com.musicfever.music_fever.integration.repository;


import static org.junit.jupiter.api.Assertions.*;

import java.util.List;

import jakarta.persistence.EntityManager;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestConstructor;
import org.springframework.transaction.annotation.Transactional;

import com.musicfever.music_fever.config.PostgresTestBase;
import com.musicfever.music_fever.dto.track.TrackDTO;
import com.musicfever.music_fever.dto.track.TrackDisplayDTO;
import com.musicfever.music_fever.model.Track;
import com.musicfever.music_fever.model.UserEntity;
import com.musicfever.music_fever.model.queue.TrackQueue;
import com.musicfever.music_fever.repository.TrackQueueRepository;
import com.musicfever.music_fever.repository.TrackRepository;
import com.musicfever.music_fever.repository.UserRepository;
import com.musicfever.music_fever.service.QueueService;

@ActiveProfiles("test")
@SpringBootTest
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
@TestConstructor(autowireMode = TestConstructor.AutowireMode.ALL)
@Transactional
public class QueueIntegrationTest extends PostgresTestBase {

    // Services and repositories
    private final QueueService service;
    private final UserRepository userRepository;
    private final TrackRepository trackRepository;
    private final TrackQueueRepository queueRepository;
    private final EntityManager entityManager;

    // Test Objects
    private static final int TEST_OBJECTS = 3;

    UserEntity userTest;
    Track[] trackTestArray;

    public QueueIntegrationTest(
            QueueService service,
            UserRepository userRepository,
            TrackRepository trackRepository,
            TrackQueueRepository queueRepository,
            EntityManager entityManager) {

        this.service = service;
        this.userRepository = userRepository;
        this.trackRepository = trackRepository;
        this.queueRepository = queueRepository;
        this.entityManager = entityManager;
    }

    @BeforeEach
    void setup(){
        userRepository.deleteAll();
        userRepository.flush();

        trackRepository.deleteAll();
        trackRepository.flush();

        queueRepository.deleteAll();
        queueRepository.flush();

        // Given
        TrackQueue queue = queueRepository.save(new TrackQueue());

        userTest = new UserEntity(
            "TestUser", "pass1", "testuser@gmail.com"
        );
        userTest.setUserQueue(queue);
        userTest = userRepository.save(userTest);

        trackTestArray = new Track[TEST_OBJECTS];

        for (int i = 0; i < TEST_OBJECTS; i++){
            Track track = new Track();
            track.setSpotifyId("Spotify Track " + i);
            track.setName("Test Track " + i);

            trackTestArray[i] = trackRepository.save(track);
        }

        entityManager.flush();
        entityManager.clear();
    }

    @Test
    @DisplayName("Get the active user's remaining tracks from the database")
    void getActiveUserQueueTest(){
        // Given
        UserEntity user = getUser();

        for (int i = 0; i < TEST_OBJECTS; i++){
            user.getUserQueue().enqueue(trackTestArray[i].getId());
        }

        flushAndClear();

        // When
        List<TrackDTO> results =
            this.service.getActiveUserQueue(getUser());

        // Then
        assertEquals(TEST_OBJECTS - 1, results.size());

        for (int i = 1; i < TEST_OBJECTS; i++){
            assertEquals(
                trackTestArray[i].getName(),
                results.get(i - 1).name()
            );
        }
    }

    @Test
    @DisplayName("Get the next song and persist the current queue position")
    void getNextSongForUserTest(){
        // Given
        UserEntity user = getUser();

        user.getUserQueue().enqueue(trackTestArray[0].getId());
        user.getUserQueue().enqueue(trackTestArray[1].getId());

        flushAndClear();

        // When
        TrackDisplayDTO result =
            this.service.getNextSongForUser(getUser());

        flushAndClear();

        // Then
        assertEquals(trackTestArray[1].getName(), result.name());
        assertEquals(
            trackTestArray[1].getId(),
            getUser().getUserQueue().front()
        );
    }

    @Test
    @DisplayName("Return null when advancing beyond the last song")
    void getNextSongForUser_givenFinishedQueue(){
        // Given
        UserEntity user = getUser();
        user.getUserQueue().enqueue(trackTestArray[0].getId());

        // When
        TrackDisplayDTO result =
            this.service.getNextSongForUser(user);

        // Then
        assertNull(result);
        assertNull(user.getUserQueue().front());
    }

    @Test
    @DisplayName("Check whether the user has a previous song")
    void hasPreviousTest(){
        // Given
        UserEntity user = getUser();

        user.getUserQueue().enqueue(trackTestArray[0].getId());
        user.getUserQueue().enqueue(trackTestArray[1].getId());

        // When
        boolean initialResult = this.service.hasPrevious(user);

        this.service.getNextSongForUser(user);

        boolean nextResult = this.service.hasPrevious(user);

        // Then
        assertFalse(initialResult);
        assertTrue(nextResult);
    }

    @Test
    @DisplayName("Get the previous song and persist the queue position")
    void getPreviousSongForUserTest(){
        // Given
        UserEntity user = getUser();

        user.getUserQueue().enqueue(trackTestArray[0].getId());
        user.getUserQueue().enqueue(trackTestArray[1].getId());
        user.getUserQueue().next();

        flushAndClear();

        // When
        TrackDisplayDTO result =
            this.service.getPreviousSongForUser(getUser());

        flushAndClear();

        // Then
        assertEquals(trackTestArray[0].getName(), result.name());
        assertEquals(
            trackTestArray[0].getId(),
            getUser().getUserQueue().front()
        );
    }

    @Test
    @DisplayName("Return null when requesting the previous song from an empty queue")
    void getPreviousSongForUser_givenEmptyQueue(){
        // When
        TrackDisplayDTO result =
            this.service.getPreviousSongForUser(getUser());

        // Then
        assertNull(result);
    }

    @Test
    @DisplayName("Add an existing track to the user queue and persist it")
    void addTrackToUserQueueTest(){
        // Given
        UserEntity user = getUser();

        user.getUserQueue().enqueue(trackTestArray[0].getId());

        // When
        boolean result = this.service.addTrackToUserQueue(
            user, trackTestArray[1].getId()
        );

        flushAndClear();

        // Then
        assertTrue(result);

        TrackQueue storedQueue = getUser().getUserQueue();

        assertEquals(trackTestArray[0].getId(), storedQueue.front());
        assertEquals(
            List.of(trackTestArray[1].getId()),
            storedQueue.getQueue()
        );
    }

    @Test
    @DisplayName("Reject a track that does not exist in the database")
    void addTrackToUserQueue_givenMissingTrack(){
        // Given
        UserEntity user = getUser();
        Long unknownId = Long.MAX_VALUE;

        // When
        boolean result =
            this.service.addTrackToUserQueue(user, unknownId);

        // Then
        assertFalse(result);
        assertTrue(user.getUserQueue().isEmpty());
    }

    @Test
    @DisplayName("Insert a track immediately after the current song")
    void addNextTrackToQueueTest(){
        // Given
        UserEntity user = getUser();

        user.getUserQueue().enqueue(trackTestArray[0].getId());
        user.getUserQueue().enqueue(trackTestArray[1].getId());

        // When
        boolean result = this.service.addNextTrackToQueue(
            user, trackTestArray[2].getId()
        );

        flushAndClear();

        // Then
        assertTrue(result);

        TrackQueue storedQueue = getUser().getUserQueue();

        assertEquals(
            List.of(
                trackTestArray[2].getId(),
                trackTestArray[1].getId()
            ),
            storedQueue.getQueue()
        );
    }

    @Test
    @DisplayName("Get the currently playing track")
    void getTrackPlayingTest(){
        // Given
        UserEntity user = getUser();
        user.getUserQueue().enqueue(trackTestArray[0].getId());

        // When
        TrackDisplayDTO result =
            this.service.getTrackPlaying(user);

        // Then
        assertNotNull(result);
        assertEquals(trackTestArray[0].getName(), result.name());
    }

    @Test
    @DisplayName("Return null when no track is playing")
    void getTrackPlaying_givenEmptyQueue(){
        // When
        TrackDisplayDTO result =
            this.service.getTrackPlaying(getUser());

        // Then
        assertNull(result);
    }

    @Test
    @DisplayName("Clear pending tracks while preserving the current song")
    void emptyUserQueueTest(){
        // Given
        UserEntity user = getUser();

        for (int i = 0; i < TEST_OBJECTS; i++){
            user.getUserQueue().enqueue(trackTestArray[i].getId());
        }

        user.getUserQueue().next();

        // When
        this.service.emptyUserQueue(user);

        flushAndClear();

        // Then
        TrackQueue storedQueue = getUser().getUserQueue();

        assertEquals(trackTestArray[1].getId(), storedQueue.front());
        assertTrue(storedQueue.getQueue().isEmpty());
        assertFalse(storedQueue.isEmpty());
    }

    @Test
    @DisplayName("Play a selected track and replace the existing queue")
    void playTrackTest(){
        // Given
        UserEntity user = getUser();

        user.getUserQueue().enqueue(trackTestArray[0].getId());
        user.getUserQueue().enqueue(trackTestArray[1].getId());

        // When
        TrackDisplayDTO result =
            this.service.playTrack(user, trackTestArray[2].getId());

        flushAndClear();

        // Then
        assertEquals(trackTestArray[2].getName(), result.name());

        TrackQueue storedQueue = getUser().getUserQueue();

        assertEquals(trackTestArray[2].getId(), storedQueue.front());
        assertTrue(storedQueue.getQueue().isEmpty());
    }

    @Test
    @DisplayName("Keep the queue unchanged when the selected track does not exist")
    void playTrack_givenMissingTrack(){
        // Given
        UserEntity user = getUser();

        user.getUserQueue().enqueue(trackTestArray[0].getId());
        user.getUserQueue().enqueue(trackTestArray[1].getId());

        // When
        TrackDisplayDTO result =
            this.service.playTrack(user, Long.MAX_VALUE);

        // Then
        assertNull(result);
        assertEquals(
            trackTestArray[0].getId(),
            user.getUserQueue().front()
        );
        assertEquals(
            List.of(trackTestArray[1].getId()),
            user.getUserQueue().getQueue()
        );
    }

    private UserEntity getUser(){
        return userRepository.findById(userTest.getId()).orElseThrow();
    }

    private void flushAndClear(){
        entityManager.flush();
        entityManager.clear();
    }
}
package com.musicfever.music_fever.unit.model;


import static org.junit.jupiter.api.Assertions.*;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import com.musicfever.music_fever.model.Track;
import com.musicfever.music_fever.model.queue.TrackQueue;

public class TrackQueueTest {

    // Test Objects
    private static final int TEST_OBJECTS = 3;
    TrackQueue queue;
    Track[] tracksTest;

    @BeforeEach
    void setup(){
        // Given
        queue = new TrackQueue();

        tracksTest = new Track[TEST_OBJECTS];

        for (int i = 0; i < TEST_OBJECTS; i++){
            tracksTest[i] = new Track();
            tracksTest[i].setId((long) i);
            tracksTest[i].setName("Test Track " + i);
        }
    }

    @Test
    @DisplayName("Create an empty queue with no current track")
    void createEmptyQueueTest(){
        // Then
        assertTrue(queue.isEmpty());
        assertNull(queue.front());
        assertTrue(queue.getQueue().isEmpty());
        assertFalse(queue.hasNext());
        assertFalse(queue.hasPrevious());
    }

    @Test
    @DisplayName("Enqueue tracks preserving their insertion order")
    void enqueueTracksTest(){
        // When
        for (int i = 0; i < TEST_OBJECTS; i++){
            queue.enqueue(tracksTest[i].getId());
        }

        // Then
        assertFalse(queue.isEmpty());
        assertEquals(0L, queue.front());
        assertEquals(List.of(1L, 2L), queue.getQueue());
    }

    @Test
    @DisplayName("Enqueue a track entity or ignore a null track")
    void enqueueTrackEntityTest(){
        // When
        queue.enqueue(tracksTest[0]);
        queue.enqueue((Track) null);
        queue.enqueue(tracksTest[1]);

        // Then
        assertEquals(0L, queue.front());
        assertEquals(List.of(1L), queue.getQueue());
    }

    @Test
    @DisplayName("Move forward through the queue in FIFO order")
    void nextTrackTest(){
        // Given
        loadQueue();

        // When / Then
        assertEquals(0L, queue.front());
        assertEquals(1L, queue.next());
        assertEquals(2L, queue.next());

        assertNull(queue.next());
        assertNull(queue.front());
        assertFalse(queue.hasNext());
        assertTrue(queue.isEmpty() == false);
    }

    @Test
    @DisplayName("Move backwards through the queue")
    void previousTrackTest(){
        // Given
        loadQueue();
        queue.next();
        queue.next();

        // When / Then
        assertEquals(1L, queue.previous());
        assertEquals(0L, queue.previous());
        assertEquals(0L, queue.previous());

        assertFalse(queue.hasPrevious());
    }

    @Test
    @DisplayName("Return null when navigating an empty queue")
    void navigateEmptyQueueTest(){
        // When
        Long next = queue.next();
        Long previous = queue.previous();

        // Then
        assertNull(next);
        assertNull(previous);
        assertNull(queue.front());
    }

    @Test
    @DisplayName("Navigate backwards after reaching the end of the queue")
    void previousTrack_givenFinishedQueue(){
        // Given
        loadQueue();
        queue.next();
        queue.next();
        queue.next();

        // When
        Long result = queue.previous();

        // Then
        assertEquals(2L, result);
        assertEquals(2L, queue.front());
        assertTrue(queue.hasPrevious());
    }

    @Test
    @DisplayName("Insert a track immediately after the current track")
    void addFirst_givenAnActiveQueue(){
        // Given
        loadQueue();

        // When
        queue.addFirst(3L);

        // Then
        assertEquals(0L, queue.front());
        assertEquals(List.of(3L, 1L, 2L), queue.getQueue());
        assertEquals(3L, queue.next());
    }

    @Test
    @DisplayName("Insert the first track into an empty queue")
    void addFirst_givenAnEmptyQueue(){
        // When
        queue.addFirst(1L);

        // Then
        assertEquals(1L, queue.front());
        assertTrue(queue.getQueue().isEmpty());
        assertFalse(queue.isEmpty());
    }

    @Test
    @DisplayName("Restart playback when adding a track after the queue finishes")
    void enqueue_givenFinishedQueue(){
        // Given
        loadQueue();
        queue.next();
        queue.next();
        queue.next();

        // When
        queue.enqueue(3L);

        // Then
        assertEquals(3L, queue.front());
        assertTrue(queue.getQueue().isEmpty());
        assertTrue(queue.hasNext());
    }

    @Test
    @DisplayName("Insert a track as the current track when adding next after the queue finishes")
    void addFirst_givenFinishedQueue(){
        // Given
        loadQueue();
        queue.next();
        queue.next();
        queue.next();

        // When
        queue.addFirst(3L);

        // Then
        assertEquals(3L, queue.front());
        assertTrue(queue.getQueue().isEmpty());
    }

    @ParameterizedTest
    @ValueSource(ints = {0, 1, 2, 3})
    @DisplayName("Return only the remaining tracks after advancing through the queue")
    void getQueue_givenDifferentPositions(int advances){
        // Given
        loadQueue();

        // When
        for (int i = 0; i < advances; i++){
            queue.next();
        }

        List<Long> result = queue.getQueue();

        // Then
        List<Long> expected = List.of(0L, 1L, 2L)
            .subList(Math.min(advances + 1, TEST_OBJECTS), TEST_OBJECTS);

        assertEquals(expected, result);
    }

    @Test
    @DisplayName("Clear the queue and reset its current position")
    void emptyQueueTest(){
        // Given
        loadQueue();
        queue.next();

        // When
        queue.empty();

        // Then
        assertTrue(queue.isEmpty());
        assertNull(queue.front());
        assertFalse(queue.hasNext());
        assertFalse(queue.hasPrevious());
        assertTrue(queue.getQueue().isEmpty());

        queue.enqueue(4L);
        assertEquals(4L, queue.front());
    }

    @Test
    @DisplayName("Return a copy of the remaining queue without modifying its contents")
    void getQueue_returnsIndependentList(){
        // Given
        loadQueue();

        // When
        List<Long> result = queue.getQueue();
        result.clear();

        // Then
        assertEquals(0L, queue.front());
        assertEquals(List.of(1L, 2L), queue.getQueue());
    }

    private void loadQueue(){
        for (int i = 0; i < TEST_OBJECTS; i++){
            queue.enqueue(tracksTest[i].getId());
        }
    }
}
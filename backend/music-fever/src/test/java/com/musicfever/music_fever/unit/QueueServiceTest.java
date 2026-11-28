package com.musicfever.music_fever.unit;


import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.test.context.ActiveProfiles;

import com.musicfever.music_fever.dto.track.TrackDTO;
import com.musicfever.music_fever.dto.track.TrackDisplayDTO;
import com.musicfever.music_fever.model.UserEntity;
import com.musicfever.music_fever.model.queue.TrackQueue;
import com.musicfever.music_fever.service.QueueService;
import com.musicfever.music_fever.service.TrackService;

@ActiveProfiles("unit")
public class QueueServiceTest {

    // Mocks and tools
    QueueService service;
    TrackService trackService;

    // Test Objects
    private static final int TEST_OBJECTS = 3;
    UserEntity userTest;
    TrackQueue queueTest;
    TrackDTO[] tracksTest;
    TrackDisplayDTO trackDisplayTest;

    @BeforeEach
    void setup(){
        // Given
        trackService = mock(TrackService.class);
        service = new QueueService(trackService);

        queueTest = new TrackQueue();
        userTest = mock(UserEntity.class);

        when(userTest.getUserQueue()).thenReturn(queueTest);

        tracksTest = new TrackDTO[TEST_OBJECTS];

        for (int i = 0; i < TEST_OBJECTS; i++){
            tracksTest[i] = new TrackDTO(
                (long) i,
                "Test Track " + i,
                null, null, null, null
            );
        }

        trackDisplayTest = mock(TrackDisplayDTO.class);
    }

    @Test
    @DisplayName("Get the active user's remaining tracks")
    void getActiveUserQueueTest(){
        // Given
        for (int i = 0; i < TEST_OBJECTS; i++){
            queueTest.enqueue((long) i);
        }

        List<Long> trackIDs = List.of(1L, 2L);
        List<TrackDTO> expected = List.of(tracksTest[1], tracksTest[2]);

        // When
        when(trackService.getTrackDTOsByIds(trackIDs))
            .thenReturn(expected);

        List<TrackDTO> result = this.service.getActiveUserQueue(userTest);

        // Then
        assertEquals(expected, result);
        verify(trackService, times(1)).getTrackDTOsByIds(trackIDs);
    }

    @Test
    @DisplayName("Get the next song or return null when the queue ends")
    void getNextSongForUserTest(){
        // Given
        queueTest.enqueue(0L);
        queueTest.enqueue(1L);

        // When
        when(trackService.getTrackDTOById(1L))
            .thenReturn(trackDisplayTest);

        TrackDisplayDTO result = this.service.getNextSongForUser(userTest);
        TrackDisplayDTO emptyResult = this.service.getNextSongForUser(userTest);

        // Then
        assertEquals(trackDisplayTest, result);
        assertNull(emptyResult);
        assertNull(queueTest.front());

        verify(trackService, times(1)).getTrackDTOById(1L);
    }

    @Test
    @DisplayName("Check whether the user queue has a previous song")
    void hasPreviousTest(){
        // Given
        queueTest.enqueue(0L);
        queueTest.enqueue(1L);

        // When
        boolean initialResult = this.service.hasPrevious(userTest);

        queueTest.next();
        boolean nextResult = this.service.hasPrevious(userTest);

        queueTest.previous();
        boolean previousResult = this.service.hasPrevious(userTest);

        // Then
        assertFalse(initialResult);
        assertTrue(nextResult);
        assertFalse(previousResult);
    }

    @Test
    @DisplayName("Get the previous song or return the current song at the beginning")
    void getPreviousSongForUserTest(){
        // Given
        queueTest.enqueue(0L);
        queueTest.enqueue(1L);
        queueTest.next();

        // When
        when(trackService.getTrackDTOById(0L))
            .thenReturn(trackDisplayTest);

        TrackDisplayDTO result = this.service.getPreviousSongForUser(userTest);
        TrackDisplayDTO firstResult = this.service.getPreviousSongForUser(userTest);

        // Then
        assertEquals(trackDisplayTest, result);
        assertEquals(trackDisplayTest, firstResult);
        assertEquals(0L, queueTest.front());

        verify(trackService, times(2)).getTrackDTOById(0L);
    }

    @Test
    @DisplayName("Return null when requesting the previous song from an empty queue")
    void getPreviousSongForUser_givenAnEmptyQueue(){
        // When
        TrackDisplayDTO result = this.service.getPreviousSongForUser(userTest);

        // Then
        assertNull(result);
        verifyNoInteractions(trackService);
    }

    @ParameterizedTest
    @ValueSource(booleans = {true, false})
    @DisplayName("Add a track to the end of the queue only if it exists")
    void addTrackToUserQueueTest(boolean exists){
        // Given
        queueTest.enqueue(0L);

        // When
        when(trackService.existsTrackById(1L)).thenReturn(exists);

        boolean result = this.service.addTrackToUserQueue(userTest, 1L);

        // Then
        assertEquals(exists, result);
        assertEquals(0L, queueTest.front());

        if (exists){
            assertEquals(List.of(1L), queueTest.getQueue());
        } else {
            assertTrue(queueTest.getQueue().isEmpty());
        }

        verify(trackService, times(1)).existsTrackById(1L);
    }

    @ParameterizedTest
    @ValueSource(booleans = {true, false})
    @DisplayName("Add a track immediately after the current song only if it exists")
    void addNextTrackToQueueTest(boolean exists){
        // Given
        queueTest.enqueue(0L);
        queueTest.enqueue(1L);

        // When
        when(trackService.existsTrackById(2L)).thenReturn(exists);

        boolean result = this.service.addNextTrackToQueue(userTest, 2L);

        // Then
        assertEquals(exists, result);
        assertEquals(0L, queueTest.front());

        if (exists){
            assertEquals(List.of(2L, 1L), queueTest.getQueue());
        } else {
            assertEquals(List.of(1L), queueTest.getQueue());
        }

        verify(trackService, times(1)).existsTrackById(2L);
    }

    @Test
    @DisplayName("Get the currently playing track or return null if the queue is empty")
    void getTrackPlayingTest(){
        // When
        TrackDisplayDTO emptyResult = this.service.getTrackPlaying(userTest);

        queueTest.enqueue(0L);

        when(trackService.getTrackDTOById(0L))
            .thenReturn(trackDisplayTest);

        TrackDisplayDTO result = this.service.getTrackPlaying(userTest);

        // Then
        assertNull(emptyResult);
        assertEquals(trackDisplayTest, result);

        verify(trackService, times(1)).getTrackDTOById(0L);
    }

    @Test
    @DisplayName("Empty the user queue while keeping the currently playing track")
    void emptyUserQueueTest(){
        // Given
        queueTest.enqueue(0L);
        queueTest.enqueue(1L);
        queueTest.enqueue(2L);

        queueTest.next();

        // When
        this.service.emptyUserQueue(userTest);

        // Then
        assertEquals(1L, queueTest.front());
        assertTrue(queueTest.getQueue().isEmpty());
        assertFalse(queueTest.isEmpty());
        verifyNoInteractions(trackService);
    }

    @Test
    @DisplayName("Keep the queue empty when clearing an empty queue")
    void emptyUserQueue_givenAnEmptyQueue(){
        // When
        this.service.emptyUserQueue(userTest);

        // Then
        assertTrue(queueTest.isEmpty());
        assertNull(queueTest.front());
        verifyNoInteractions(trackService);
    }

    @ParameterizedTest
    @ValueSource(booleans = {true, false})
    @DisplayName("Play a track and replace the queue only if the track exists")
    void playTrackTest(boolean exists){
        // Given
        queueTest.enqueue(0L);
        queueTest.enqueue(1L);

        // When
        when(trackService.existsTrackById(2L)).thenReturn(exists);

        if (exists){
            when(trackService.getTrackDTOById(2L))
                .thenReturn(trackDisplayTest);
        }

        TrackDisplayDTO result = this.service.playTrack(userTest, 2L);

        // Then
        if (exists){
            assertEquals(trackDisplayTest, result);
            assertEquals(2L, queueTest.front());
            assertTrue(queueTest.getQueue().isEmpty());

            verify(trackService, times(1)).getTrackDTOById(2L);
        } else {
            assertNull(result);
            assertEquals(0L, queueTest.front());
            assertEquals(List.of(1L), queueTest.getQueue());

            verify(trackService, never()).getTrackDTOById(anyLong());
        }

        verify(trackService, times(1)).existsTrackById(2L);
    }
}
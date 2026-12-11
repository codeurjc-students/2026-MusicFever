package com.musicfever.music_fever.unit.model;

import static org.junit.jupiter.api.Assertions.*;

import java.util.ArrayList;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import com.musicfever.music_fever.enums.RoomTrackState;
import com.musicfever.music_fever.model.Playlist;
import com.musicfever.music_fever.model.RoomTrack;
import com.musicfever.music_fever.model.RoomUser;
import com.musicfever.music_fever.model.Track;
import com.musicfever.music_fever.model.queue.RoomQueue;

public class RoomQueueTest {

    // Test Objects
    private static final int TEST_OBJECTS = 3;

    RoomQueue queue;
    Playlist playlistTest;
    Track[] tracksTest;
    RoomUser aliceTest;
    RoomUser bobTest;

    @BeforeEach
    void setup() {
        // Given
        tracksTest = new Track[TEST_OBJECTS];

        for (int i = 0; i < TEST_OBJECTS; i++) {
            tracksTest[i] = new Track();
            tracksTest[i].setName("Test Track " + i);
        }

        playlistTest = new Playlist();
        playlistTest.setTracks(new ArrayList<>(List.of(tracksTest)));

        queue = new RoomQueue(playlistTest);

        aliceTest = new RoomUser();
        aliceTest.setUsername("Alice");

        bobTest = new RoomUser();
        bobTest.setUsername("Bob");
    }

    @Test
    @DisplayName("Create a room queue with a default playlist")
    void createRoomQueueTest() {
        // Then
        assertNull(queue.getCurrentTrack());
        assertTrue(queue.getQueue().isEmpty());
        assertTrue(queue.getPlaybackHistory().isEmpty());

        assertFalse(queue.hasPrevious());
        assertTrue(queue.hasNext());
        assertNull(queue.peekPrevious());

        assertEquals(tracksTest[0], queue.peek().getTrack());
    }

    @Test
    @DisplayName("Add participant tracks to the fair priority queue")
    void addAsParticipantTest() {
        // Given
        RoomTrack aliceTrack = new RoomTrack(tracksTest[0]);
        RoomTrack bobTrack = new RoomTrack(tracksTest[1]);

        // When
        queue.addAsParticipant(aliceTrack, aliceTest);
        queue.addAsParticipant(bobTrack, bobTest);

        // Then
        assertEquals(
                List.of(aliceTrack, bobTrack),
                queue.getQueue());

        assertNotNull(aliceTrack.getAddedAt());
        assertNotNull(bobTrack.getAddedAt());

        assertEquals(aliceTrack, queue.peek());
    }

    @Test
    @DisplayName("Prioritize participant tracks according to fair priority")
    void fairPriorityOrderTest() {
        // Given
        RoomTrack aliceFirst = new RoomTrack(tracksTest[0]);
        RoomTrack aliceSecond = new RoomTrack(tracksTest[1]);
        RoomTrack bobFirst = new RoomTrack(tracksTest[2]);

        // When
        queue.addAsParticipant(aliceFirst, aliceTest);
        queue.addAsParticipant(aliceSecond, aliceTest);
        queue.addAsParticipant(bobFirst, bobTest);

        // Then
        assertEquals(
                List.of(aliceFirst, bobFirst, aliceSecond),
                queue.getQueue());

        assertSame(aliceFirst, queue.next());
        assertSame(bobFirst, queue.next());
        assertSame(aliceSecond, queue.next());
    }

    @Test
    @DisplayName("Prioritize host tracks over participant tracks")
    void hostPriorityTest() {
        // Given
        RoomTrack participantTrack = new RoomTrack(tracksTest[0]);
        RoomTrack hostTrack = new RoomTrack(tracksTest[1]);

        queue.addAsParticipant(participantTrack, aliceTest);

        // When
        queue.addAsHost(hostTrack);

        // Then
        assertEquals(
                List.of(hostTrack, participantTrack),
                queue.getQueue());

        assertNotNull(hostTrack.getAddedAt());
        assertSame(hostTrack, queue.peek());
        assertSame(hostTrack, queue.next());
        assertSame(participantTrack, queue.next());
    }

    @Test
    @DisplayName("Preserve FIFO order within the host tracklist")
    void hostFIFOTest() {
        // Given
        RoomTrack first = new RoomTrack(tracksTest[0]);
        RoomTrack second = new RoomTrack(tracksTest[1]);
        RoomTrack third = new RoomTrack(tracksTest[2]);

        // When
        queue.addAsHost(first);
        queue.addAsHost(second);
        queue.addAsHost(third);

        // Then
        assertSame(first, queue.next());
        assertSame(second, queue.next());
        assertSame(third, queue.next());

        assertTrue(queue.getQueue().isEmpty());
    }

    @Test
    @DisplayName("Play default playlist tracks when no requests are pending")
    void defaultPlaylistTest() {
        // When
        RoomTrack first = queue.next();
        RoomTrack second = queue.next();
        RoomTrack third = queue.next();

        // Then
        assertEquals(tracksTest[0], first.getTrack());
        assertEquals(tracksTest[1], second.getTrack());
        assertEquals(tracksTest[2], third.getTrack());

        assertNull(first.getUser());
        assertNull(second.getUser());
        assertNull(third.getUser());

        assertEquals(RoomTrackState.PLAYED, first.getState());
        assertEquals(RoomTrackState.PLAYED, second.getState());
        assertEquals(RoomTrackState.NOT_PLAYED, third.getState());
    }

    @Test
    @DisplayName("Repeat the default playlist when its last track is reached")
    void defaultPlaylistLoopTest() {
        // Given
        for (int i = 0; i < TEST_OBJECTS; i++) {
            queue.next();
        }

        // When
        RoomTrack result = queue.next();

        // Then
        assertEquals(tracksTest[0], result.getTrack());
    }

    @Test
    @DisplayName("Prefer host and participant requests over the default playlist")
    void playbackPriorityTest() {
        // Given
        RoomTrack participant = new RoomTrack(tracksTest[1]);
        RoomTrack host = new RoomTrack(tracksTest[2]);

        queue.addAsParticipant(participant, aliceTest);
        queue.addAsHost(host);

        // When
        RoomTrack first = queue.next();
        RoomTrack second = queue.next();
        RoomTrack third = queue.next();

        // Then
        assertSame(host, first);
        assertSame(participant, second);
        assertEquals(tracksTest[0], third.getTrack());
    }

    @Test
    @DisplayName("Peek at the next track without removing it")
    void peekTest() {
        // Given
        RoomTrack first = new RoomTrack(tracksTest[0]);
        RoomTrack second = new RoomTrack(tracksTest[1]);

        queue.addAsHost(first);
        queue.addAsHost(second);

        // When
        RoomTrack result = queue.peek();

        // Then
        assertSame(first, result);
        assertSame(first, queue.peek());
        assertEquals(2, queue.getQueue().size());

        assertSame(first, queue.next());
        assertSame(second, queue.peek());
    }

    @Test
    @DisplayName("Update playback timestamps and mark completed tracks as played")
    void playbackStateTest() {
        // Given
        RoomTrack first = new RoomTrack(tracksTest[0]);
        RoomTrack second = new RoomTrack(tracksTest[1]);

        queue.addAsHost(first);
        queue.addAsHost(second);

        // When
        RoomTrack current = queue.next();

        // Then
        assertSame(first, current);
        assertEquals(RoomTrackState.NOT_PLAYED, first.getState());
        assertNotNull(first.getPlayedAt());

        // When
        queue.next();

        // Then
        assertEquals(RoomTrackState.PLAYED, first.getState());
        assertSame(second, queue.getCurrentTrack());
        assertEquals(RoomTrackState.NOT_PLAYED, second.getState());
        assertNotNull(second.getPlayedAt());
    }

    @Test
    @DisplayName("Store previous tracks in playback history")
    void playbackHistoryTest() {
        // Given
        RoomTrack first = new RoomTrack(tracksTest[0]);
        RoomTrack second = new RoomTrack(tracksTest[1]);
        RoomTrack third = new RoomTrack(tracksTest[2]);

        queue.addAsHost(first);
        queue.addAsHost(second);
        queue.addAsHost(third);

        // When
        queue.next();
        queue.next();
        queue.next();

        // Then
        assertEquals(
                List.of(first, second),
                queue.getPlaybackHistory());

        assertEquals(RoomTrackState.PLAYED, first.getState());
        assertEquals(RoomTrackState.PLAYED, second.getState());
        assertEquals(RoomTrackState.NOT_PLAYED, third.getState());

        assertSame(third, queue.getCurrentTrack());
        assertTrue(queue.hasPrevious());
    }

    @Test
    @DisplayName("Navigate backwards through playback history")
    void previousTest() {
        // Given
        RoomTrack first = new RoomTrack(tracksTest[0]);
        RoomTrack second = new RoomTrack(tracksTest[1]);
        RoomTrack third = new RoomTrack(tracksTest[2]);

        queue.addAsHost(first);
        queue.addAsHost(second);
        queue.addAsHost(third);

        queue.next();
        queue.next();
        queue.next();

        // When / Then
        assertSame(second, queue.peekPrevious());
        assertSame(second, queue.previous());

        assertSame(first, queue.peekPrevious());
        assertSame(first, queue.previous());

        assertNull(queue.peekPrevious());
        assertNull(queue.previous());
        assertFalse(queue.hasPrevious());
    }

    @Test
    @DisplayName("Navigate forwards through previously played tracks")
    void nextFromHistoryTest() {
        // Given
        RoomTrack first = new RoomTrack(tracksTest[0]);
        RoomTrack second = new RoomTrack(tracksTest[1]);
        RoomTrack third = new RoomTrack(tracksTest[2]);

        queue.addAsHost(first);
        queue.addAsHost(second);
        queue.addAsHost(third);

        queue.next();
        queue.next();
        queue.next();

        queue.previous();
        queue.previous();

        // When
        RoomTrack peeked = queue.peek();
        RoomTrack next = queue.next();

        // Then
        assertSame(second, peeked);
        assertSame(second, next);
        assertEquals(RoomTrackState.PLAYED, first.getState());
        assertNotNull(second.getPlayedAt());
        assertSame(third, queue.peek());
    }

    @Test
    @DisplayName("Return null when requesting the previous track without history")
    void previousWithoutHistoryTest() {
        // When
        RoomTrack result = queue.previous();

        // Then
        assertNull(result);
        assertNull(queue.peekPrevious());
        assertFalse(queue.hasPrevious());
        assertTrue(queue.getPlaybackHistory().isEmpty());
    }

    @Test
    @DisplayName("Return an independent list of pending tracks")
    void getQueueReturnsIndependentListTest() {
        // Given
        RoomTrack host = new RoomTrack(tracksTest[0]);
        RoomTrack participant = new RoomTrack(tracksTest[1]);

        queue.addAsHost(host);
        queue.addAsParticipant(participant, aliceTest);

        // When
        List<RoomTrack> result = queue.getQueue();
        result.clear();

        // Then
        assertEquals(
                List.of(host, participant),
                queue.getQueue());
    }

    @Test
    @DisplayName("Return null when requesting the previous track at the beginning")
    void previousAtBeginningTest() {
        // Given
        RoomTrack first = new RoomTrack(tracksTest[0]);
        queue.addAsHost(first);
        queue.next();

        // When
        RoomTrack result = queue.previous();

        // Then
        assertNull(result);
        assertSame(first, queue.getCurrentTrack());
        assertFalse(queue.hasPrevious());
    }

    @Test
    @DisplayName("Return null when advancing an empty room queue")
    void nextWithoutAvailableTrackTest() {
        // Given
        Playlist emptyPlaylist = new Playlist();
        emptyPlaylist.setTracks(new ArrayList<>());

        RoomQueue emptyQueue = new RoomQueue(emptyPlaylist);

        // When
        RoomTrack result = emptyQueue.next();

        // Then
        assertNull(result);
        assertNull(emptyQueue.getCurrentTrack());
        assertNull(emptyQueue.peek());
        assertFalse(emptyQueue.hasNext());
        assertFalse(emptyQueue.hasPrevious());
        assertTrue(emptyQueue.getPlaybackHistory().isEmpty());
    }

    @Test
    @DisplayName("Mark the last track as played when playback finishes")
    void lastTrackPlayedTest() {
        // Given
        Playlist emptyPlaylist = new Playlist();
        emptyPlaylist.setTracks(new ArrayList<>());

        RoomQueue emptyQueue = new RoomQueue(emptyPlaylist);

        RoomTrack track = new RoomTrack(tracksTest[0]);
        emptyQueue.addAsHost(track);

        // When
        RoomTrack first = emptyQueue.next();
        RoomTrack result = emptyQueue.next();

        // Then
        assertSame(track, first);
        assertNull(result);
        assertNull(emptyQueue.getCurrentTrack());

        assertEquals(RoomTrackState.PLAYED, track.getState());
        assertNotNull(track.getPlayedAt());

        assertEquals(List.of(track), emptyQueue.getPlaybackHistory());
        assertTrue(emptyQueue.hasPrevious());
        assertFalse(emptyQueue.hasNext());
    }
}
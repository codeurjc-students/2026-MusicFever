package com.musicfever.music_fever.unit.model;

import static org.junit.jupiter.api.Assertions.*;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import com.musicfever.music_fever.model.queue.FairPriorityQueue;

public class FairPriorityQueueTest {

    // Test Objects
    FairPriorityQueue<String, String> queue;

    @BeforeEach
    void setup() {
        // Given
        queue = new FairPriorityQueue<>();
    }

    @Test
    @DisplayName("Create an empty fair priority queue")
    void createEmptyQueueTest() {
        // Then
        assertTrue(queue.isEmpty());
        assertEquals(0, queue.size());
        assertNull(queue.peek());
        assertNull(queue.dequeue());
        assertTrue(queue.getQueue().isEmpty());
        assertTrue(queue.getOwnerCount().isEmpty());
        assertTrue(queue.getPriorities().isEmpty());
    }

    @Test
    @DisplayName("Add tracks and update their owners' priorities")
    void addTracksTest() {
        // When
        queue.add("Track 0", "Alice");
        queue.add("Track 1", "Bob");
        queue.add("Track 2", "Alice");

        // Then
        assertEquals(3, queue.size());
        assertFalse(queue.isEmpty());
        assertEquals(Map.of("Alice", 2, "Bob", 1), queue.getOwnerCount());
        assertEquals(List.of("Track 0", "Track 1", "Track 2"), queue.getQueue());
        assertEquals(List.of(0, 0, 1), queue.getPriorities());
    }

    @Test
    @DisplayName("Prioritize tracks from users with fewer requests")
    void fairPriorityOrderTest() {
        // Given
        queue.add("Alice 1", "Alice");
        queue.add("Alice 2", "Alice");
        queue.add("Alice 3", "Alice");
        queue.add("Bob 1", "Bob");
        queue.add("Charlie 1", "Charlie");
        queue.add("Bob 2", "Bob");

        // When
        List<String> result = new ArrayList<>();

        while (!queue.isEmpty()) {
            result.add(queue.dequeue());
        }

        // Then
        assertEquals(List.of("Alice 1", "Bob 1", "Charlie 1", "Alice 2", "Bob 2", "Alice 3"), result);
        assertTrue(queue.isEmpty());
        assertEquals(0, queue.size());
    }

    @Test
    @DisplayName("Preserve FIFO order for tracks with the same priority")
    void fifoWithinPriorityTest() {
        // Given
        queue.add("Track 0", "Alice");
        queue.add("Track 1", "Bob");
        queue.add("Track 2", "Charlie");

        // When / Then
        assertEquals("Track 0", queue.dequeue());
        assertEquals("Track 1", queue.dequeue());
        assertEquals("Track 2", queue.dequeue());
        assertNull(queue.dequeue());
    }

    @Test
    @DisplayName("Return the first track without removing it")
    void peekTest() {
        // Given
        queue.add("Track 0", "Alice");
        queue.add("Track 1", "Bob");

        // When
        String first = queue.peek();
        String second = queue.peek();

        // Then
        assertEquals("Track 0", first);
        assertEquals(first, second);
        assertEquals(2, queue.size());
        assertEquals("Track 0", queue.dequeue());
    }

    @Test
    @DisplayName("Remove tracks and update the queue size")
    void dequeueTest() {
        // Given
        queue.add("Track 0", "Alice");
        queue.add("Track 1", "Bob");

        // When
        String first = queue.dequeue();

        // Then
        assertEquals("Track 0", first);
        assertEquals(1, queue.size());
        assertFalse(queue.isEmpty());
        assertEquals("Track 1", queue.peek());

        // When
        String second = queue.dequeue();

        // Then
        assertEquals("Track 1", second);
        assertEquals(0, queue.size());
        assertTrue(queue.isEmpty());
        assertNull(queue.dequeue());
        assertNull(queue.peek());
    }

    @Test
    @DisplayName("Maintain owner priorities after removing tracks")
    void ownerPriorityAfterDequeueTest() {
        // Given
        queue.add("Alice 1", "Alice");
        queue.add("Alice 2", "Alice");

        queue.dequeue();
        queue.dequeue();

        // When
        queue.add("Alice 3", "Alice");
        queue.add("Bob 1", "Bob");

        // Then
        assertEquals(Map.of("Alice", 3, "Bob", 1), queue.getOwnerCount());
        assertEquals(List.of("Bob 1", "Alice 3"), queue.getQueue());
        assertEquals("Bob 1", queue.dequeue());
        assertEquals("Alice 3", queue.dequeue());
    }

    @Test
    @DisplayName("Skip empty priority levels when retrieving tracks")
    void skipEmptyPriorityLevelsTest() {
        // Given
        queue.add("Alice 1", "Alice");
        queue.add("Alice 2", "Alice");
        queue.add("Alice 3", "Alice");

        queue.dequeue();

        // When
        String next = queue.peek();
        String removed = queue.dequeue();

        // Then
        assertEquals("Alice 2", next);
        assertEquals("Alice 2", removed);
        assertEquals("Alice 3", queue.peek());
        assertEquals(1, queue.size());
    }

    @Test
    @DisplayName("Return tracks and their corresponding priority levels")
    void getTracksAndPrioritiesTest() {
        // Given
        queue.add("Alice 1", "Alice");
        queue.add("Alice 2", "Alice");
        queue.add("Bob 1", "Bob");
        queue.add("Alice 3", "Alice");

        // When
        List<String> tracks = queue.getTracks();
        List<Integer> priorities = queue.getPriorities();

        // Then
        assertEquals(List.of("Alice 1", "Bob 1", "Alice 2", "Alice 3"), tracks);
        assertEquals(List.of(0, 0, 1, 2), priorities);
        assertEquals(queue.getQueue(), tracks);
    }

    @Test
    @DisplayName("Reconstruct a queue preserving tracks, priorities and owner counts")
    void reconstructQueueTest() {
        // Given
        queue.add("Alice 1", "Alice");
        queue.add("Alice 2", "Alice");
        queue.add("Bob 1", "Bob");
        queue.add("Alice 3", "Alice");

        queue.dequeue();

        // When
        FairPriorityQueue<String, String> restored = new FairPriorityQueue<>(
                queue.getOwnerCount(),
                queue.getTracks(),
                queue.getPriorities());

        // Then
        assertEquals(queue.size(), restored.size());
        assertEquals(queue.getOwnerCount(), restored.getOwnerCount());
        assertEquals(queue.getQueue(), restored.getQueue());
        assertEquals(queue.getPriorities(), restored.getPriorities());

        assertEquals("Bob 1", restored.dequeue());
        assertEquals("Alice 2", restored.dequeue());
        assertEquals("Alice 3", restored.dequeue());
        assertTrue(restored.isEmpty());
    }

    @Test
    @DisplayName("Reconstruct a queue with non-consecutive priority levels")
    void reconstructQueueWithPriorityGapsTest() {
        // Given
        Map<String, Integer> ownerCount = Map.of("Alice", 4, "Bob", 2);
        List<String> tracks = List.of("Bob 2", "Alice 4");

        List<Integer> priorities = List.of(1, 3);

        // When
        FairPriorityQueue<String, String> restored = new FairPriorityQueue<>(ownerCount, tracks, priorities);

        // Then
        assertEquals(2, restored.size());
        assertEquals(tracks, restored.getQueue());
        assertEquals(priorities, restored.getPriorities());
        assertEquals("Bob 2", restored.dequeue());
        assertEquals("Alice 4", restored.dequeue());
    }

    @Test
    @DisplayName("Return independent copies of the queue's internal data")
    void gettersReturnIndependentCopiesTest() {
        // Given
        queue.add("Track 0", "Alice");
        queue.add("Track 1", "Alice");

        // When
        List<String> tracks = queue.getTracks();
        List<String> queuedTracks = queue.getQueue();
        List<Integer> priorities = queue.getPriorities();
        Map<String, Integer> ownerCount = queue.getOwnerCount();

        tracks.clear();
        queuedTracks.clear();
        priorities.clear();
        ownerCount.clear();

        // Then
        assertEquals(2, queue.size());
        assertEquals(List.of("Track 0", "Track 1"), queue.getQueue());
        assertEquals(List.of(0, 1), queue.getPriorities());
        assertEquals(Map.of("Alice", 2), queue.getOwnerCount());
    }

    @Test
    @DisplayName("Reconstruct a queue without sharing its input collections")
    void constructorCopiesInputCollectionsTest() {
        // Given
        Map<String, Integer> ownerCount = new HashMap<>();
        ownerCount.put("Alice", 1);

        List<String> tracks = new ArrayList<>(List.of("Track 0"));
        List<Integer> priorities = new ArrayList<>(List.of(0));

        // When
        FairPriorityQueue<String, String> restored = new FairPriorityQueue<>(ownerCount, tracks, priorities);

        ownerCount.clear();
        tracks.clear();
        priorities.clear();

        // Then
        assertEquals(Map.of("Alice", 1), restored.getOwnerCount());
        assertEquals(List.of("Track 0"), restored.getQueue());
        assertEquals(List.of(0), restored.getPriorities());
        assertEquals(1, restored.size());
    }
}